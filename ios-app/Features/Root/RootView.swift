import SwiftUI

struct RootView: View {
    let container: AppContainer

    @StateObject private var router: AppRouter
    @State private var hasCompletedLaunchFlow = false

    init(container: AppContainer) {
        self.container = container
        _router = StateObject(wrappedValue: container.router)
    }

    var body: some View {
        NavigationStack(path: $router.path) {
            rootDestination(for: router.root)
                .navigationDestination(for: AppRoute.self) { route in
                    pushedDestination(for: route)
                }
        }
    }

    @ViewBuilder
    private func rootDestination(for route: AppRoute) -> some View {
        switch route {
        case .splash:
            SplashView(appName: container.environment.appName)
                .task {
                    await completeLaunchFlowIfNeeded()
                }

        case .home:
            homeView

        case .settings:
            settingsView

        case .inquiries:
            inquiryListView

        case let .inquiryDetail(id):
            inquiryDetailView(inquiryId: id)
        }
    }

    @ViewBuilder
    private func pushedDestination(for route: AppRoute) -> some View {
        switch route {
        case .splash:
            SplashView(appName: container.environment.appName)

        case .home:
            homeView

        case .settings:
            settingsView

        case .inquiries:
            inquiryListView

        case let .inquiryDetail(id):
            inquiryDetailView(inquiryId: id)
        }
    }

    private var homeView: some View {
        HomePlaceholderView(
            inquiryListViewModel: InquiryListViewModel(
                fetchInquiriesUseCase: container.useCases.fetchInquiries
            ),
            onOpenSettings: {
                router.push(.settings)
            },
            onSelectInquiry: { inquiry in
                router.push(.inquiryDetail(id: inquiry.id))
            }
        )
    }

    private var inquiryListView: some View {
        InquiryListView(
            viewModel: InquiryListViewModel(
                fetchInquiriesUseCase: container.useCases.fetchInquiries
            ),
            onSelectInquiry: { inquiry in
                router.push(.inquiryDetail(id: inquiry.id))
            }
        )
    }

    private func inquiryDetailView(inquiryId: String) -> some View {
        InquiryDetailView(
            viewModel: InquiryDetailViewModel(
                fetchInquiryDetailUseCase: container.useCases.fetchInquiryDetail,
                inquiryId: inquiryId
            ),
            onTapOpenDrafts: {
                // TODO: PR-8에서 DraftHistory / DraftEditor 라우팅 연결
            },
            onTapOpenJobStatus: {
                // TODO: PR-9에서 JobStatus 라우팅 연결
            }
        )
    }

    private var settingsView: some View {
        SettingsView(
            viewModel: SettingsViewModel(
                settingsStore: container.settingsStore,
                onSave: {
                    router.setRoot(.home)
                }
            )
        )
    }

    @MainActor
    private func completeLaunchFlowIfNeeded() async {
        guard !hasCompletedLaunchFlow else {
            return
        }

        hasCompletedLaunchFlow = true

        // TODO: PR-6 이후 bootstrap API 체크를 추가할 수 있음
        try? await Task.sleep(nanoseconds: 700_000_000)

        if container.settingsStore.apiBaseURL.isEmpty || container.settingsStore.operatorId.isEmpty {
            router.setRoot(.settings)
        } else {
            router.setRoot(.home)
        }
    }
}
