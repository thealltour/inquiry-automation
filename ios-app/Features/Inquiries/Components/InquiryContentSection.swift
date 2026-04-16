import SwiftUI

struct InquiryContentSection: View {
    let content: String?

    var body: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.medium) {
            Text("문의 내용")
                .font(AppTheme.Typography.sectionTitle)

            Text(resolvedContent)
                .font(AppTheme.Typography.body)
                .foregroundStyle(hasContent ? Color.primary : AppTheme.Colors.mutedText)
                .frame(maxWidth: .infinity, alignment: .leading)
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

    private var hasContent: Bool {
        guard let content else {
            return false
        }

        return !content.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    private var resolvedContent: String {
        hasContent ? (content ?? "") : "문의 내용이 없습니다."
    }
}
