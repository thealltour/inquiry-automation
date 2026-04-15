import SwiftUI

struct SettingsPlaceholderView: View {
    var body: some View {
        AppSectionPlaceholderView(
            title: "Settings Feature Placeholder",
            message: "설정 저장 로직과 실제 입력 폼은 이후 PR에서 연결됩니다.",
            footnote: "TODO: PR-5에서 SettingsView와 settings store를 연결합니다."
        )
        .padding(AppTheme.Spacing.large)
        .navigationTitle("Settings")
    }
}
