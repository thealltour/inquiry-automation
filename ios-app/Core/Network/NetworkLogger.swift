import Foundation

enum NetworkLogger {
    static func logRequest(_ request: URLRequest) {
#if DEBUG
        let method = request.httpMethod ?? "UNKNOWN"
        let url = request.url?.absoluteString ?? "<missing-url>"
        print("[Network] -> \(method) \(url)")
#endif
    }

    static func logResponse(
        request: URLRequest,
        data: Data,
        response: HTTPURLResponse
    ) {
#if DEBUG
        let method = request.httpMethod ?? "UNKNOWN"
        let url = request.url?.absoluteString ?? "<missing-url>"
        let bodyPreview = String(data: data.prefix(300), encoding: .utf8) ?? "<non-utf8>"
        print("[Network] <- \(response.statusCode) \(method) \(url)")
        print("[Network] body: \(bodyPreview)")
#endif
    }

    static func logFailure(request: URLRequest?, error: Error) {
#if DEBUG
        let method = request?.httpMethod ?? "UNKNOWN"
        let url = request?.url?.absoluteString ?? "<missing-url>"
        print("[Network] xx \(method) \(url) :: \(error)")
#endif
    }
}
