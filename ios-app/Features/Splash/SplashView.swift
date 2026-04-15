import SwiftUI

struct SplashView: View {
    let appName: String

    var body: some View {
        VStack(spacing: AppTheme.Spacing.medium) {
            ProgressView()
                .controlSize(.large)

            Text(appName)
                .font(AppTheme.Typography.screenTitle)

            Text("초기 앱 골격을 준비하는 중입니다.")
                .font(AppTheme.Typography.body)
                .foregroundStyle(AppTheme.Colors.mutedText)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .padding(AppTheme.Spacing.large)
    }
}
