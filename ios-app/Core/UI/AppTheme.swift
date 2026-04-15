import SwiftUI

enum AppTheme {
    enum Colors {
        static let accent = Color.blue
        static let surface = Color(.secondarySystemBackground)
        static let border = Color.secondary.opacity(0.2)
        static let mutedText = Color.secondary
    }

    enum Spacing {
        static let xSmall: CGFloat = 4
        static let small: CGFloat = 8
        static let medium: CGFloat = 16
        static let large: CGFloat = 24
        static let xLarge: CGFloat = 32
    }

    enum Radius {
        static let medium: CGFloat = 14
    }

    enum Typography {
        static let screenTitle = Font.title2.weight(.semibold)
        static let sectionTitle = Font.headline
        static let body = Font.body
        static let caption = Font.footnote
    }
}
