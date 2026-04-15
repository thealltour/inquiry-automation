import SwiftUI

struct InquiriesPlaceholderView: View {
    var body: some View {
        AppSectionPlaceholderView(
            title: "Inquiries Feature Placeholder",
            message: "문의 목록 및 상세 흐름은 이후 PR에서 실제 화면과 ViewModel로 대체됩니다.",
            footnote: "TODO: PR-6에서 inquiry list / detail 라우팅을 연결합니다."
        )
        .padding(AppTheme.Spacing.large)
        .navigationTitle("Inquiries")
    }
}
