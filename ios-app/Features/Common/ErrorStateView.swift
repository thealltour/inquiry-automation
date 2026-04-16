import SwiftUI

struct ErrorStateView: View {
    let message: String
    let onRetry: () -> Void

    var body: some View {
        VStack(spacing: AppTheme.Spacing.medium) {
            Text("문제가 발생했습니다")
                .font(AppTheme.Typography.sectionTitle)

            Text(message)
                .font(AppTheme.Typography.body)
                .foregroundStyle(AppTheme.Colors.mutedText)
                .multilineTextAlignment(.center)

            Button("다시 시도", action: onRetry)
                .buttonStyle(.borderedProminent)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .padding(AppTheme.Spacing.large)
    }
}
