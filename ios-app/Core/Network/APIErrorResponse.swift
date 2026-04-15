import Foundation

struct APIErrorResponse: Decodable {
    let ok: Bool?
    let error: String?
    let message: String?
}
