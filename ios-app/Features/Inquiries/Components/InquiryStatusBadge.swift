import SwiftUI

struct InquiryStatusBadge: View {
    let status: InquiryStatus

    var body: some View {
        Text(title)
            .font(AppTheme.Typography.caption)
            .padding(.horizontal, AppTheme.Spacing.small)
            .padding(.vertical, AppTheme.Spacing.xSmall)
            .background(color.opacity(0.14))
            .foregroundStyle(color)
            .clipShape(Capsule())
    }

    private var title: String {
        switch status {
        case .detected:
            return "감지됨"
        case .notified:
            return "알림"
        case .opened:
            return "열람"
        case .draftSaved:
            return "초안 저장"
        case .queued:
            return "대기"
        case .sending:
            return "전송 중"
        case .sent:
            return "전송 완료"
        case .failed:
            return "실패"
        case .pending:
            return "대기"
        case .processing:
            return "처리 중"
        case .completed:
            return "완료"
        case .unknown:
            return "알 수 없음"
        }
    }

    private var color: Color {
        switch status {
        case .failed:
            return .red
        case .sent, .completed:
            return .green
        case .sending, .processing:
            return .orange
        case .queued, .pending, .draftSaved:
            return .blue
        default:
            return .secondary
        }
    }
}
