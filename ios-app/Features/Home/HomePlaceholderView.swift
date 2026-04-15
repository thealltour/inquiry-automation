import SwiftUI

struct HomePlaceholderView: View {
    let appName: String
    let onOpenSettings: () -> Void
    let onOpenInquiries: () -> Void

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AppTheme.Spacing.large) {
                AppSectionPlaceholderView(
                    title: "문의 목록 화면이 들어올 자리",
                    message: "이번 PR에서는 루트 앱 구조와 라우팅 뼈대만 준비합니다.",
                    footnote: "TODO: PR-6에서 InquiryListView를 연결합니다."
                )

                VStack(alignment: .leading, spacing: AppTheme.Spacing.medium) {
                    Text("다음 연결 예정")
                        .font(AppTheme.Typography.sectionTitle)

                    Button("문의 목록 자리 보기", action: onOpenInquiries)
                        .buttonStyle(.borderedProminent)

                    Button("설정 자리 보기", action: onOpenSettings)
                        .buttonStyle(.bordered)
                }
            }
            .padding(AppTheme.Spacing.large)
        }
        .navigationTitle(appName)
    }
}
