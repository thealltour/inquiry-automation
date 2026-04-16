import Foundation

final class AppContainer {
    let environment: AppEnvironment
    let router: AppRouter

    let settingsStore: AppSettingsStore
    let apiClient: APIClient
    let services: ServicesRegistry
    let repositories: RepositoryRegistry
    let useCases: UseCaseRegistry

    init(
        environment: AppEnvironment,
        router: AppRouter = AppRouter(),
        settingsStore: AppSettingsStore? = nil,
        apiClient: APIClient? = nil,
        services: ServicesRegistry? = nil,
        repositories: RepositoryRegistry? = nil,
        useCases: UseCaseRegistry? = nil
    ) {
        let resolvedSettingsStore = settingsStore ?? UserDefaultsAppSettingsStore()
        let resolvedBaseURL = AppContainer.resolveBaseURL(
            settingsStore: resolvedSettingsStore,
            environment: environment
        )
        let resolvedAPIClient = apiClient ?? URLSessionAPIClient(baseURL: resolvedBaseURL)
        let resolvedServices = services ?? .live(apiClient: resolvedAPIClient)
        let resolvedRepositories = repositories ?? .live(services: resolvedServices)
        let resolvedUseCases = useCases ?? .live(repositories: resolvedRepositories)

        self.environment = environment
        self.router = router
        self.settingsStore = resolvedSettingsStore
        self.apiClient = resolvedAPIClient
        self.services = resolvedServices
        self.repositories = resolvedRepositories
        self.useCases = resolvedUseCases
    }

    static func bootstrap() -> AppContainer {
        let environment = AppEnvironment.bootstrap

        return AppContainer(
            environment: environment
        )
    }

    private static func resolveBaseURL(
        settingsStore: AppSettingsStore,
        environment: AppEnvironment
    ) -> URL {
        let configuredBaseURL = settingsStore.apiBaseURL.trimmingCharacters(in: .whitespacesAndNewlines)

        if let url = URL(string: configuredBaseURL), !configuredBaseURL.isEmpty {
            return url
        }

        return environment.baseURL
    }
}

extension AppContainer {
    struct ServicesRegistry {
        let inquiryAPIService: InquiryAPIService
        let draftAPIService: DraftAPIService
        let jobAPIService: JobAPIService
        let pushAPIService: PushAPIService
        let healthAPIService: HealthAPIService

        static func live(apiClient: APIClient) -> ServicesRegistry {
            ServicesRegistry(
                inquiryAPIService: DefaultInquiryAPIService(apiClient: apiClient),
                draftAPIService: DefaultDraftAPIService(apiClient: apiClient),
                jobAPIService: DefaultJobAPIService(apiClient: apiClient),
                pushAPIService: DefaultPushAPIService(apiClient: apiClient),
                healthAPIService: DefaultHealthAPIService(apiClient: apiClient)
            )
        }
    }

    struct RepositoryRegistry {
        let inquiryRepository: InquiryRepository
        let draftRepository: DraftRepository
        let jobRepository: JobRepository
        let pushRepository: PushRepository
        let systemRepository: SystemRepository

        static func live(services: ServicesRegistry) -> RepositoryRegistry {
            RepositoryRegistry(
                inquiryRepository: InquiryRepositoryImpl(
                    inquiryAPIService: services.inquiryAPIService
                ),
                draftRepository: DraftRepositoryImpl(
                    draftAPIService: services.draftAPIService
                ),
                jobRepository: JobRepositoryImpl(
                    jobAPIService: services.jobAPIService
                ),
                pushRepository: PushRepositoryImpl(
                    pushAPIService: services.pushAPIService
                ),
                systemRepository: SystemRepositoryImpl(
                    healthAPIService: services.healthAPIService
                )
            )
        }
    }

    struct UseCaseRegistry {
        let fetchInquiries: FetchInquiriesUseCase
        let fetchInquiryDetail: FetchInquiryDetailUseCase
        let fetchDrafts: FetchDraftsUseCase
        let saveDraft: SaveDraftUseCase
        let createSendJob: CreateSendJobUseCase
        let fetchJobStatus: FetchJobStatusUseCase
        let registerPushDevice: RegisterPushDeviceUseCase
        let checkSystemHealth: CheckSystemHealthUseCase

        static func live(repositories: RepositoryRegistry) -> UseCaseRegistry {
            UseCaseRegistry(
                fetchInquiries: FetchInquiriesUseCase(
                    repository: repositories.inquiryRepository
                ),
                fetchInquiryDetail: FetchInquiryDetailUseCase(
                    repository: repositories.inquiryRepository
                ),
                fetchDrafts: FetchDraftsUseCase(
                    repository: repositories.draftRepository
                ),
                saveDraft: SaveDraftUseCase(
                    repository: repositories.draftRepository
                ),
                createSendJob: CreateSendJobUseCase(
                    repository: repositories.jobRepository
                ),
                fetchJobStatus: FetchJobStatusUseCase(
                    repository: repositories.jobRepository
                ),
                registerPushDevice: RegisterPushDeviceUseCase(
                    repository: repositories.pushRepository
                ),
                checkSystemHealth: CheckSystemHealthUseCase(
                    repository: repositories.systemRepository
                )
            )
        }
    }
}
