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
            SettingsPlaceholderView()

        case .inquiries:
            InquiriesPlaceholderView()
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
            SettingsPlaceholderView()

        case .inquiries:
            InquiriesPlaceholderView()
        }
    }

    private var homeView: some View {
        HomePlaceholderView(
            appName: container.environment.appName,
            onOpenSettings: {
                router.push(.settings)
            },
            onOpenInquiries: {
                router.push(.inquiries)
            }
        )
    }

    @MainActor
    private func completeLaunchFlowIfNeeded() async {
        guard !hasCompletedLaunchFlow else {
            return
        }

        hasCompletedLaunchFlow = true

        // TODO: PR-3에서 /health 또는 bootstrap API 체크를 연결
        try? await Task.sleep(nanoseconds: 700_000_000)
        router.setRoot(.home)
    }
}
