import SwiftUI

@main
struct AutomationApp: App {
    private let container: AppContainer

    init() {
        container = AppContainer.bootstrap()
    }

    var body: some Scene {
        WindowGroup {
            RootView(container: container)
        }
    }
}
