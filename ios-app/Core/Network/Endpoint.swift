import Foundation

struct Endpoint {
    let path: String
    let method: HTTPMethod
    let queryItems: [URLQueryItem]
    let headers: [String: String]
    let body: Data?

    init(
        path: String,
        method: HTTPMethod = .get,
        queryItems: [URLQueryItem] = [],
        headers: [String: String] = [:],
        body: Data? = nil
    ) {
        self.path = path
        self.method = method
        self.queryItems = queryItems
        self.headers = headers
        self.body = body
    }
}

extension Endpoint {
    static let health = Endpoint(path: "/health")

    static func inquiries(
        page: Int? = nil,
        pageSize: Int? = nil,
        status: String? = nil,
        siteType: String? = nil
    ) -> Endpoint {
        var items: [URLQueryItem] = []
        if let page {
            items.append(URLQueryItem(name: "page", value: String(page)))
        }
        if let pageSize {
            items.append(URLQueryItem(name: "pageSize", value: String(pageSize)))
        }
        if let status, !status.isEmpty {
            items.append(URLQueryItem(name: "status", value: status))
        }
        if let siteType, !siteType.isEmpty {
            items.append(URLQueryItem(name: "siteType", value: siteType))
        }

        return Endpoint(
            path: "/inquiries",
            queryItems: items
        )
    }

    static func inquiry(id: String) -> Endpoint {
        Endpoint(path: "/inquiries/\(id.urlPathEscaped)")
    }

    static func inquiryDrafts(id: String) -> Endpoint {
        Endpoint(path: "/inquiries/\(id.urlPathEscaped)/drafts")
    }

    static func createDraft(id: String, body: Data) -> Endpoint {
        Endpoint(
            path: "/inquiries/\(id.urlPathEscaped)/drafts",
            method: .post,
            body: body
        )
    }

    static func sendInquiry(id: String, body: Data) -> Endpoint {
        Endpoint(
            path: "/inquiries/\(id.urlPathEscaped)/send",
            method: .post,
            body: body
        )
    }

    static func job(id: String) -> Endpoint {
        Endpoint(path: "/jobs/\(id.urlPathEscaped)")
    }

    static func registerPushDevice(body: Data) -> Endpoint {
        Endpoint(
            path: "/push/devices",
            method: .post,
            body: body
        )
    }
}

private extension String {
    var urlPathEscaped: String {
        addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? self
    }
}
