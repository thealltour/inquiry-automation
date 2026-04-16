import Foundation

enum DisplayDateFormatter {
    private static let formatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "ko_KR")
        formatter.dateFormat = "yyyy-MM-dd HH:mm"
        return formatter
    }()

    static func string(from date: Date?) -> String {
        guard let date else {
            return "-"
        }

        return formatter.string(from: date)
    }
}
