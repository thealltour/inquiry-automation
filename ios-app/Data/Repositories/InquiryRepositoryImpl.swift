import Foundation

struct InquiryRepositoryImpl: InquiryRepository {
    let inquiryAPIService: InquiryAPIService

    func fetchInquiries(
        page: Int?,
        pageSize: Int?,
        status: String?,
        siteType: String?
    ) async throws -> [Inquiry] {
        let dto = try await inquiryAPIService.fetchInquiries(
            page: page,
            pageSize: pageSize,
            status: status,
            siteType: siteType
        )

        // TODO: pagination metadata가 필요해지면 Domain 모델로 승격
        return dto.items.map(InquiryMapper.map)
    }

    func fetchInquiryDetail(id: String) async throws -> InquiryDetail {
        let dto = try await inquiryAPIService.fetchInquiryDetail(id: id)
        return InquiryMapper.map(dto)
    }
}
