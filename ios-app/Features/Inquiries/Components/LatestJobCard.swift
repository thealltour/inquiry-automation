import SwiftUI

struct LatestJobCard: View {
    let job: ReplyJob?
    let onTapOpenJobStatus: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.medium) {
            Text("최신 전송 상태")
                .font(AppTheme.Typography.sectionTitle)

            if let job {
                HStack {
                    Text(jobStatusTitle)
                        .font(AppTheme.Typography.body.weight(.semibold))
                        .foregroundStyle(jobStatusColor)

                    Spacer()

                    Text("재시도 \(job.retryCount)회")
                        .font(AppTheme.Typography.caption)
                        .foregroundStyle(AppTheme.Colors.mutedText)
                }

                VStack(alignment: .leading, spacing: AppTheme.Spacing.small) {
                    jobMetaRow(label: "에이전트", value: job.targetAgentId)
                    jobMetaRow(label: "대기 시각", value: DisplayDateFormatter.string(from: job.queuedAt))
                    jobMetaRow(label: "시작 시각", value: DisplayDateFormatter.string(from: job.startedAt))
                    jobMetaRow(label: "완료 시각", value: DisplayDateFormatter.string(from: job.finishedAt))
                }

                if let errorMessage = job.errorMessage, !errorMessage.isEmpty {
                    Text(errorMessage)
                        .font(AppTheme.Typography.caption)
                        .foregroundStyle(.red)
                }
            } else {
                Text("전송 이력이 없습니다.")
                    .font(AppTheme.Typography.body)
                    .foregroundStyle(AppTheme.Colors.mutedText)
            }

            Button(job == nil ? "전송 상태 보기" : "전송 상태 보기", action: onTapOpenJobStatus)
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

    private var jobStatusTitle: String {
        guard let job else {
            return "없음"
        }

        switch job.status {
        case .queued:
            return "대기"
        case .running:
            return "실행 중"
        case .sending:
            return "전송 중"
        case .succeeded, .success, .completed:
            return "완료"
        case .failed:
            return "실패"
        case .cancelled:
            return "취소됨"
        case .unknown:
            return "알 수 없음"
        }
    }

    private var jobStatusColor: Color {
        guard let job else {
            return .secondary
        }

        switch job.status {
        case .failed:
            return .red
        case .succeeded, .success, .completed:
            return .green
        case .running, .sending:
            return .orange
        case .queued:
            return .blue
        default:
            return .secondary
        }
    }

    private func jobMetaRow(label: String, value: String) -> some View {
        HStack(spacing: AppTheme.Spacing.small) {
            Text(label)
                .font(AppTheme.Typography.caption)
                .foregroundStyle(AppTheme.Colors.mutedText)

            Text(value)
                .font(AppTheme.Typography.caption)
        }
    }
}
