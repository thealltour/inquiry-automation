import Foundation

protocol AppSettingsStore: AnyObject {
    var apiBaseURL: String { get set }
    var operatorId: String { get set }
    var pushToken: String? { get set }
    var lastRegisteredPushToken: String? { get set }
}
