import Foundation

struct FetchJobStatusUseCase {
    let repository: JobRepository

    func execute(id: String) async throws -> ReplyJob {
        try await repository.fetchJob(id: id)
    }
}
