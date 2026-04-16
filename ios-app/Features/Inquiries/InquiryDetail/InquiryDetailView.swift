import SwiftUI

struct InquiryDetailView: View {
    @StateObject private var viewModel: InquiryDetailViewModel
    let onTapOpenDrafts: () -> Void
    let onTapOpenJobStatus: () -> Void

    init(
        viewModel: InquiryDetailViewModel,
        onTapOpenDrafts: @escaping () -> Void,
        onTapOpenJobStatus: @escaping () -> Void
    ) {
        _viewModel = StateObject(wrappedValue: viewModel)
        self.onTapOpenDrafts = onTapOpenDrafts
        self.onTapOpenJobStatus = onTapOpenJobStatus
    }

    var body: some View {
        content
            .navigationTitle("문의 상세")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("새로고침") {
                        Task {
                            await viewModel.reload()
                        }
                    }
                }
            }
            .task {
                await viewModel.loadIfNeeded()
            }
    }

    @ViewBuilder
    private var content: some View {
        if viewModel.isLoading && viewModel.detail == nil {
            LoadingView(message: "문의 상세를 불러오는 중입니다...")
        } else if let errorMessage = viewModel.errorMessage, viewModel.detail == nil {
            ErrorStateView(message: errorMessage) {
                Task {
                    await viewModel.reload()
                }
            }
        } else if let detail = viewModel.detail {
            ScrollView {
                VStack(alignment: .leading, spacing: AppTheme.Spacing.large) {
                    InquiryMetaSection(inquiry: detail.inquiry)
                    InquiryContentSection(content: detail.inquiry.content)
                    LatestDraftCard(
                        draft: detail.latestDraft,
                        onTapOpenDrafts: onTapOpenDrafts
                    )
                    LatestJobCard(
                        job: detail.latestJob,
                        onTapOpenJobStatus: onTapOpenJobStatus
                    )
                    InquiryActionSection(
                        onTapOpenDrafts: onTapOpenDrafts,
                        onTapOpenJobStatus: onTapOpenJobStatus
                    )
                }
                .padding(AppTheme.Spacing.large)
            }
        } else {
            EmptyStateView(
                title: "문의 상세가 없습니다",
                message: "표시할 상세 정보가 없습니다."
            )
        }
    }
}
