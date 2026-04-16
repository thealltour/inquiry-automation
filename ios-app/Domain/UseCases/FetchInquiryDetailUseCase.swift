import Foundation

struct FetchInquiryDetailUseCase {
    let repository: InquiryRepository

    func execute(id: String) async throws -> InquiryDetail {
        try await repository.fetchInquiryDetail(id: id)
    }
}
