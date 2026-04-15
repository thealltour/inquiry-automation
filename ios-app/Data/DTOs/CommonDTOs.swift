import Foundation

struct PaginatedResponseDTO<T: Decodable>: Decodable {
    let items: [T]
    let total: Int
    let page: Int
    let pageSize: Int
}

struct OkDTO: Decodable {
    let ok: Bool
}

typealias APIErrorResponseDTO = APIErrorResponse
