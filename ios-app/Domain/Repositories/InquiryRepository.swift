import Foundation

protocol InquiryRepository {
    func fetchInquiries(
        page: Int?,
        pageSize: Int?,
        status: String?,
        siteType: String?
    ) async throws -> [Inquiry]

    func fetchInquiryDetail(id: String) async throws -> InquiryDetail
}
