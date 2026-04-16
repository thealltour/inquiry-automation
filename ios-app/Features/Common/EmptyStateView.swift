import SwiftUI

struct EmptyStateView: View {
    let title: String
    let message: String

    init(
        title: String = "데이터가 없습니다",
        message: String = "표시할 항목이 없습니다."
    ) {
        self.title = title
        self.message = message
    }

    var body: some View {
        VStack(spacing: AppTheme.Spacing.medium) {
            Image(systemName: "tray")
                .font(.system(size: 28))
                .foregroundStyle(AppTheme.Colors.mutedText)

            Text(title)
                .font(AppTheme.Typography.sectionTitle)

            Text(message)
                .font(AppTheme.Typography.body)
                .foregroundStyle(AppTheme.Colors.mutedText)
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .padding(AppTheme.Spacing.large)
    }
}
