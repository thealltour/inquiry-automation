import SwiftUI

struct AppSectionPlaceholderView: View {
    let title: String
    let message: String
    let footnote: String?

    init(title: String, message: String, footnote: String? = nil) {
        self.title = title
        self.message = message
        self.footnote = footnote
    }

    var body: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.medium) {
            Text(title)
                .font(AppTheme.Typography.sectionTitle)

            Text(message)
                .font(AppTheme.Typography.body)
                .foregroundStyle(AppTheme.Colors.mutedText)

            if let footnote {
                Text(footnote)
                    .font(AppTheme.Typography.caption)
                    .foregroundStyle(AppTheme.Colors.mutedText)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(AppTheme.Spacing.large)
        .background(AppTheme.Colors.surface)
        .clipShape(RoundedRectangle(cornerRadius: AppTheme.Radius.medium))
        .overlay {
            RoundedRectangle(cornerRadius: AppTheme.Radius.medium)
                .stroke(AppTheme.Colors.border, lineWidth: 1)
        }
    }
}
