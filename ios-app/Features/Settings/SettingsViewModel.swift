import Foundation

@MainActor
final class SettingsViewModel: ObservableObject {
    @Published var apiBaseURL: String
    @Published var operatorId: String
    @Published var validationMessage: String?

    private let settingsStore: AppSettingsStore
    private let onSave: () -> Void

    init(
        settingsStore: AppSettingsStore,
        onSave: @escaping () -> Void
    ) {
        self.settingsStore = settingsStore
        self.onSave = onSave
        apiBaseURL = settingsStore.apiBaseURL
        operatorId = settingsStore.operatorId
    }

    func save() {
        let trimmedBaseURL = apiBaseURL.trimmingCharacters(in: .whitespacesAndNewlines)
        let trimmedOperatorId = operatorId.trimmingCharacters(in: .whitespacesAndNewlines)

        guard !trimmedBaseURL.isEmpty else {
            validationMessage = "API Base URL을 입력해주세요."
            return
        }

        guard !trimmedOperatorId.isEmpty else {
            validationMessage = "Operator ID를 입력해주세요."
            return
        }

        validationMessage = nil
        settingsStore.apiBaseURL = trimmedBaseURL
        settingsStore.operatorId = trimmedOperatorId
        apiBaseURL = trimmedBaseURL
        operatorId = trimmedOperatorId
        onSave()
    }
}
