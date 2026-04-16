import SwiftUI

struct InquiryRowView: View {
    let inquiry: Inquiry

    var body: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.small) {
            HStack(alignment: .top, spacing: AppTheme.Spacing.small) {
                Text(inquiry.customerName ?? "이름 없음")
                    .font(AppTheme.Typography.sectionTitle)

                Spacer()

                InquiryStatusBadge(status: inquiry.status)
            }

            Text(inquiry.subject ?? "제목 없음")
                .font(AppTheme.Typography.body)
                .lineLimit(2)

            HStack(spacing: AppTheme.Spacing.small) {
                Text(inquiry.siteType)
                Text("·")
                Text(DisplayDateFormatter.string(from: inquiry.receivedAt ?? inquiry.createdAt))
            }
            .font(AppTheme.Typography.caption)
            .foregroundStyle(AppTheme.Colors.mutedText)
        }
        .padding(.vertical, AppTheme.Spacing.xSmall)
    }
}
