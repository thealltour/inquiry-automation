import SwiftUI

struct LatestDraftCard: View {
    let draft: ReplyDraft?
    let onTapOpenDrafts: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.medium) {
            Text("최신 초안")
                .font(AppTheme.Typography.sectionTitle)

            if let draft {
                Text(draft.replyText)
                    .font(AppTheme.Typography.body)
                    .lineLimit(4)

                VStack(alignment: .leading, spacing: AppTheme.Spacing.small) {
                    draftMetaRow(label: "작성자", value: draft.createdBy ?? "없음")
                    draftMetaRow(label: "수정 시각", value: DisplayDateFormatter.string(from: draft.updatedAt))
                }
            } else {
                Text("저장된 최신 초안이 없습니다.")
                    .font(AppTheme.Typography.body)
                    .foregroundStyle(AppTheme.Colors.mutedText)
            }

            Button(draft == nil ? "초안 작성" : "초안 보기/작성", action: onTapOpenDrafts)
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

    private func draftMetaRow(label: String, value: String) -> some View {
        HStack(spacing: AppTheme.Spacing.small) {
            Text(label)
                .font(AppTheme.Typography.caption)
                .foregroundStyle(AppTheme.Colors.mutedText)

            Text(value)
                .font(AppTheme.Typography.caption)
        }
    }
}
