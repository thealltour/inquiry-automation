import Foundation

struct AppEnvironment {
    let appName: String
    let baseURL: URL
    let isDebug: Bool

    static let bootstrap: AppEnvironment = .init(
        appName: "Automation",
        baseURL: URL(string: "http://localhost:3001")!,
        isDebug: {
#if DEBUG
            true
#else
            false
#endif
        }()
    )
}
