import SwiftUI

struct InquiryMetaSection: View {
    let inquiry: InquiryDetail.InquiryCore

    var body: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.medium) {
            HStack {
                Text("문의 정보")
                    .font(AppTheme.Typography.sectionTitle)

                Spacer()

                InquiryStatusBadge(status: inquiry.status)
            }

            VStack(alignment: .leading, spacing: AppTheme.Spacing.small) {
                infoRow(label: "고객명", value: inquiry.customerName ?? "없음")
                infoRow(label: "제목", value: inquiry.subject ?? "제목 없음")
                infoRow(label: "사이트", value: inquiry.siteType)
                infoRow(label: "외부 문의 ID", value: inquiry.externalInquiryId)
                infoRow(label: "수신 시각", value: DisplayDateFormatter.string(from: inquiry.receivedAt))
                infoRow(label: "감지 시각", value: DisplayDateFormatter.string(from: inquiry.detectedAt))
                infoRow(label: "생성 시각", value: DisplayDateFormatter.string(from: inquiry.createdAt))
                infoRow(label: "수정 시각", value: DisplayDateFormatter.string(from: inquiry.updatedAt))
            }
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

    private func infoRow(label: String, value: String) -> some View {
        HStack(alignment: .top, spacing: AppTheme.Spacing.medium) {
            Text(label)
                .font(AppTheme.Typography.caption)
                .foregroundStyle(AppTheme.Colors.mutedText)
                .frame(width: 88, alignment: .leading)

            Text(value)
                .font(AppTheme.Typography.body)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}
