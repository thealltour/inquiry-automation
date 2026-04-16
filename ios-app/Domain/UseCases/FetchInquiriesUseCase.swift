import Foundation

struct FetchInquiriesUseCase {
    let repository: InquiryRepository

    func execute(
        page: Int? = nil,
        pageSize: Int? = nil,
        status: String? = nil,
        siteType: String? = nil
    ) async throws -> [Inquiry] {
        try await repository.fetchInquiries(
            page: page,
            pageSize: pageSize,
            status: status,
            siteType: siteType
        )
    }
}
