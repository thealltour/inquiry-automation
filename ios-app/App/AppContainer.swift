import Foundation

final class AppContainer {
    let environment: AppEnvironment
    let router: AppRouter

    let settingsStore: SettingsStorePlaceholder
    let apiClient: APIClient
    let repositories: RepositoryRegistryPlaceholder
    let useCases: UseCaseRegistryPlaceholder

    init(
        environment: AppEnvironment,
        router: AppRouter = AppRouter(),
        settingsStore: SettingsStorePlaceholder? = nil,
        apiClient: APIClient? = nil,
        repositories: RepositoryRegistryPlaceholder = .init(),
        useCases: UseCaseRegistryPlaceholder = .init()
    ) {
        self.environment = environment
        self.router = router
        self.settingsStore = settingsStore ?? .init()
        self.apiClient = apiClient ?? URLSessionAPIClient(baseURL: environment.baseURL)
        self.repositories = repositories
        self.useCases = useCases
    }

    static func bootstrap() -> AppContainer {
        let environment = AppEnvironment.bootstrap

        return AppContainer(
            environment: environment
        )
    }
}

extension AppContainer {
    struct SettingsStorePlaceholder {
        // TODO: PR-5에서 사용자/앱 설정 저장소 연결 후 baseURL 변경과 연동
    }

    struct RepositoryRegistryPlaceholder {
        // TODO: PR-3~PR-4에서 도메인별 repository 조립
    }

    struct UseCaseRegistryPlaceholder {
        // TODO: PR-4 이후 feature use case 조립
    }
}
