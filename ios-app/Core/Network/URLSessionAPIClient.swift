import Foundation

final class URLSessionAPIClient: APIClient {
    private let session: URLSession
    private let requestBuilder: RequestBuilder
    private let decoder: JSONDecoder

    init(
        baseURL: URL,
        session: URLSession = .shared,
        decoder: JSONDecoder = JSONCoding.makeDecoder()
    ) {
        self.session = session
        self.requestBuilder = RequestBuilder(baseURL: baseURL)
        self.decoder = decoder
    }

    func request<T: Decodable>(_ endpoint: Endpoint, as type: T.Type) async throws -> T {
        let (data, response, request) = try await execute(endpoint: endpoint)

        guard !data.isEmpty else {
            throw APIError.decodingError(
                underlying: DecodingFailure.emptyResponseBody
            )
        }

        do {
            return try decoder.decode(type, from: data)
        } catch {
            NetworkLogger.logFailure(request: request, error: error)
            throw APIError.decodingError(underlying: error)
        }
    }

    func requestVoid(_ endpoint: Endpoint) async throws {
        _ = try await execute(endpoint: endpoint)
    }

    @discardableResult
    private func execute(endpoint: Endpoint) async throws -> (Data, HTTPURLResponse, URLRequest) {
        let request: URLRequest
        do {
            request = try requestBuilder.makeRequest(from: endpoint)
        } catch let error as APIError {
            throw error
        } catch {
            throw APIError.requestEncodingFailed(underlying: error)
        }

        NetworkLogger.logRequest(request)

        do {
            let (data, rawResponse) = try await session.data(for: request)

            guard let response = rawResponse as? HTTPURLResponse else {
                throw APIError.invalidResponse
            }

            NetworkLogger.logResponse(request: request, data: data, response: response)

            guard (200...299).contains(response.statusCode) else {
                throw mapServerError(from: data, statusCode: response.statusCode)
            }

            return (data, response, request)
        } catch let error as APIError {
            NetworkLogger.logFailure(request: request, error: error)
            throw error
        } catch {
            NetworkLogger.logFailure(request: request, error: error)
            throw APIError.transportError(underlying: error)
        }
    }

    private func mapServerError(from data: Data, statusCode: Int) -> APIError {
        let errorPayload = try? decoder.decode(APIErrorResponse.self, from: data)
        return APIError.fromStatusCode(
            statusCode,
            error: errorPayload?.error,
            message: errorPayload?.message
        )
    }
}

private enum DecodingFailure: Error {
    case emptyResponseBody
}
