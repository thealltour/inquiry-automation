import Foundation

enum APIError: Error {
    case invalidURL
    case requestEncodingFailed(underlying: Error? = nil)
    case transportError(underlying: Error)
    case invalidResponse
    case unauthorized(error: String?, message: String?)
    case forbidden(error: String?, message: String?)
    case notFound(error: String?, message: String?)
    case serverError(statusCode: Int, error: String?, message: String?)
    case decodingError(underlying: Error)

    var userMessage: String {
        switch self {
        case .invalidURL:
            return "서버 주소가 올바르지 않습니다."
        case .requestEncodingFailed:
            return "요청 데이터를 준비하지 못했습니다."
        case .transportError:
            return "네트워크 연결에 실패했습니다."
        case let .unauthorized(_, message):
            return message ?? "인증이 필요합니다."
        case let .forbidden(_, message):
            return message ?? "이 작업을 수행할 권한이 없습니다."
        case let .notFound(_, message):
            return message ?? "요청한 리소스를 찾지 못했습니다."
        case let .serverError(_, _, message):
            return message ?? "서버 요청 처리 중 오류가 발생했습니다."
        case .invalidResponse:
            return "서버 응답 형식이 올바르지 않습니다."
        case .decodingError:
            return "서버 응답을 해석하지 못했습니다."
        }
    }

    static func fromStatusCode(
        _ statusCode: Int,
        error: String?,
        message: String?
    ) -> APIError {
        switch statusCode {
        case 401:
            return .unauthorized(error: error, message: message)
        case 403:
            return .forbidden(error: error, message: message)
        case 404:
            return .notFound(error: error, message: message)
        default:
            return .serverError(statusCode: statusCode, error: error, message: message)
        }
    }
}
