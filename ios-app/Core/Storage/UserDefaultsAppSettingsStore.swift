import Foundation

final class UserDefaultsAppSettingsStore: AppSettingsStore {
    private enum Keys {
        static let apiBaseURL = "app.apiBaseURL"
        static let operatorId = "app.operatorId"
        static let pushToken = "app.pushToken"
        static let lastRegisteredPushToken = "app.lastRegisteredPushToken"
    }

    private let userDefaults: UserDefaults

    init(userDefaults: UserDefaults = .standard) {
        self.userDefaults = userDefaults
    }

    var apiBaseURL: String {
        get {
            normalizedString(forKey: Keys.apiBaseURL)
        }
        set {
            userDefaults.set(
                newValue.trimmingCharacters(in: .whitespacesAndNewlines),
                forKey: Keys.apiBaseURL
            )
        }
    }

    var operatorId: String {
        get {
            normalizedString(forKey: Keys.operatorId)
        }
        set {
            userDefaults.set(
                newValue.trimmingCharacters(in: .whitespacesAndNewlines),
                forKey: Keys.operatorId
            )
        }
    }

    var pushToken: String? {
        get {
            normalizedOptionalString(forKey: Keys.pushToken)
        }
        set {
            setOptionalString(newValue, forKey: Keys.pushToken)
        }
    }

    var lastRegisteredPushToken: String? {
        get {
            normalizedOptionalString(forKey: Keys.lastRegisteredPushToken)
        }
        set {
            setOptionalString(newValue, forKey: Keys.lastRegisteredPushToken)
        }
    }

    private func normalizedString(forKey key: String) -> String {
        userDefaults.string(forKey: key)?
            .trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
    }

    private func normalizedOptionalString(forKey key: String) -> String? {
        let value = userDefaults.string(forKey: key)?
            .trimmingCharacters(in: .whitespacesAndNewlines)

        guard let value, !value.isEmpty else {
            return nil
        }

        return value
    }

    private func setOptionalString(_ value: String?, forKey key: String) {
        let trimmedValue = value?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""

        if trimmedValue.isEmpty {
            userDefaults.removeObject(forKey: key)
        } else {
            userDefaults.set(trimmedValue, forKey: key)
        }
    }
}
