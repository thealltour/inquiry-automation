import Foundation

@MainActor
final class InquiryListViewModel: ObservableObject {
    @Published private(set) var items: [Inquiry] = []
    @Published private(set) var isLoading = false
    @Published private(set) var isRefreshing = false
    @Published var errorMessage: String?
    @Published private(set) var hasLoadedOnce = false

    private let fetchInquiriesUseCase: FetchInquiriesUseCase

    init(fetchInquiriesUseCase: FetchInquiriesUseCase) {
        self.fetchInquiriesUseCase = fetchInquiriesUseCase
    }

    func loadIfNeeded() async {
        guard !hasLoadedOnce, !isLoading else {
            return
        }

        await load(mode: .initial)
    }

    func reload() async {
        guard !isLoading else {
            return
        }

        await load(mode: .reload)
    }

    func refresh() async {
        guard !isRefreshing else {
            return
        }

        await load(mode: .refresh)
    }

    private func fetch() async throws -> [Inquiry] {
        try await fetchInquiriesUseCase.execute(
            page: nil,
            pageSize: nil,
            status: nil,
            siteType: nil
        )
    }

    private func load(mode: LoadingMode) async {
        switch mode {
        case .initial, .reload:
            isLoading = true
        case .refresh:
            isRefreshing = true
        }

        defer {
            isLoading = false
            isRefreshing = false
            hasLoadedOnce = true
        }

        do {
            items = try await fetch()
            errorMessage = nil
        } catch let error as APIError {
            errorMessage = error.userMessage
        } catch {
            errorMessage = "문의 목록을 불러오지 못했습니다. 잠시 후 다시 시도해주세요."
        }
    }
}

private extension InquiryListViewModel {
    enum LoadingMode {
        case initial
        case reload
        case refresh
    }
}
