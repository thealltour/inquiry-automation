import Foundation

protocol InquiryAPIService {
    func fetchInquiries(
        page: Int?,
        pageSize: Int?,
        status: String?,
        siteType: String?
    ) async throws -> ListInquiriesResponseDTO

    func fetchInquiryDetail(id: String) async throws -> GetInquiryDetailResponseDTO
}

struct DefaultInquiryAPIService: InquiryAPIService {
    let apiClient: APIClient

    func fetchInquiries(
        page: Int?,
        pageSize: Int?,
        status: String?,
        siteType: String?
    ) async throws -> ListInquiriesResponseDTO {
        try await apiClient.request(
            Endpoint.inquiries(
                page: page,
                pageSize: pageSize,
                status: status,
                siteType: siteType
            ),
            as: ListInquiriesResponseDTO.self
        )
    }

    func fetchInquiryDetail(id: String) async throws -> GetInquiryDetailResponseDTO {
        try await apiClient.request(
            Endpoint.inquiry(id: id),
            as: GetInquiryDetailResponseDTO.self
        )
    }
}
