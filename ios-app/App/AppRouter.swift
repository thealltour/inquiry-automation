import Combine
import Foundation

enum AppRoute: Hashable {
    case splash
    case home
    case settings
    case inquiries
    case inquiryDetail(id: String)
}

final class AppRouter: ObservableObject {
    @Published var root: AppRoute
    @Published var path: [AppRoute]

    init(root: AppRoute = .splash, path: [AppRoute] = []) {
        self.root = root
        self.path = path
    }

    func setRoot(_ route: AppRoute) {
        root = route
        path.removeAll()
    }

    func push(_ route: AppRoute) {
        path.append(route)
    }

    func pop() {
        _ = path.popLast()
    }

    func popToRoot() {
        path.removeAll()
    }
}
