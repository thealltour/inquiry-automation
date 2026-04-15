import Foundation

enum JSONCoding {
    static func makeDecoder() -> JSONDecoder {
        JSONDecoder()
    }

    static func makeEncoder() -> JSONEncoder {
        JSONEncoder()
    }

    static func encode<T: Encodable>(
        _ value: T,
        encoder: JSONEncoder = makeEncoder()
    ) throws -> Data {
        do {
            return try encoder.encode(value)
        } catch {
            throw APIError.requestEncodingFailed(underlying: error)
        }
    }
}
