import Foundation

struct JobRepositoryImpl: JobRepository {
    let jobAPIService: JobAPIService

    func createSendJob(
        inquiryId: String,
        replyText: String,
        requestedBy: String
    ) async throws -> ReplyJob {
        let request = CreateReplyJobRequestDTO(
            replyText: replyText,
            requestedBy: requestedBy
        )

        let dto = try await jobAPIService.createSendJob(
            inquiryId: inquiryId,
            request: request
        )

        return JobMapper.map(dto.job)
    }

    func fetchJob(id: String) async throws -> ReplyJob {
        let dto = try await jobAPIService.fetchJob(id: id)
        return JobMapper.map(dto.job)
    }
}
