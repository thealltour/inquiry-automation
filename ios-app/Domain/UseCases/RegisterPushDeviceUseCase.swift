import Foundation

struct RegisterPushDeviceUseCase {
    let repository: PushRepository

    func execute(token: String) async throws -> Bool {
        let trimmedToken = token.trimmingCharacters(in: .whitespacesAndNewlines)

        guard !trimmedToken.isEmpty else {
            throw UseCaseValidationError.emptyDeviceToken
        }

        return try await repository.registerIOSDevice(token: trimmedToken)
    }
}
