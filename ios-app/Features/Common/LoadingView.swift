import SwiftUI

struct LoadingView: View {
    let message: String

    init(message: String = "불러오는 중입니다...") {
        self.message = message
    }

    var body: some View {
        VStack(spacing: AppTheme.Spacing.medium) {
            ProgressView()
                .controlSize(.large)

            Text(message)
                .font(AppTheme.Typography.body)
                .foregroundStyle(AppTheme.Colors.mutedText)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .padding(AppTheme.Spacing.large)
    }
}
