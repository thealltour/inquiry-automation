import SwiftUI

struct InquiryListView: View {
    @StateObject private var viewModel: InquiryListViewModel
    let onSelectInquiry: (Inquiry) -> Void

    init(
        viewModel: InquiryListViewModel,
        onSelectInquiry: @escaping (Inquiry) -> Void
    ) {
        _viewModel = StateObject(wrappedValue: viewModel)
        self.onSelectInquiry = onSelectInquiry
    }

    var body: some View {
        content
            .navigationTitle("문의 목록")
            .toolbar {
                if !viewModel.items.isEmpty {
                    ToolbarItem(placement: .topBarTrailing) {
                        Button("새로고침") {
                            Task {
                                await viewModel.reload()
                            }
                        }
                    }
                }
            }
            .task {
                await viewModel.loadIfNeeded()
            }
            .refreshable {
                await viewModel.refresh()
            }
    }

    @ViewBuilder
    private var content: some View {
        if viewModel.isLoading && viewModel.items.isEmpty {
            LoadingView(message: "문의 목록을 불러오는 중입니다...")
        } else if let errorMessage = viewModel.errorMessage, viewModel.items.isEmpty {
            ErrorStateView(message: errorMessage) {
                Task {
                    await viewModel.reload()
                }
            }
        } else if viewModel.items.isEmpty {
            EmptyStateView(
                title: "문의가 없습니다",
                message: "표시할 문의가 아직 없습니다."
            )
        } else {
            List(viewModel.items, id: \.id) { inquiry in
                Button {
                    onSelectInquiry(inquiry)
                } label: {
                    InquiryRowView(inquiry: inquiry)
                }
                .buttonStyle(.plain)
            }
            .listStyle(.plain)
        }
    }
}
