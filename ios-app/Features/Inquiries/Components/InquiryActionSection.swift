import SwiftUI

struct InquiryActionSection: View {
    let onTapOpenDrafts: () -> Void
    let onTapOpenJobStatus: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.medium) {
            Text("다음 작업")
                .font(AppTheme.Typography.sectionTitle)

            Button("초안 보기/작성", action: onTapOpenDrafts)
                .buttonStyle(.borderedProminent)

            Button("전송 상태 보기", action: onTapOpenJobStatus)
                .buttonStyle(.bordered)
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
