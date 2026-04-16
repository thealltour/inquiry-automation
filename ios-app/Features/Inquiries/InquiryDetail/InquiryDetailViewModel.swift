import Foundation

@MainActor
final class InquiryDetailViewModel: ObservableObject {
    @Published private(set) var detail: InquiryDetail?
    @Published private(set) var isLoading = false
    @Published var errorMessage: String?
    @Published private(set) var hasLoadedOnce = false

    private let fetchInquiryDetailUseCase: FetchInquiryDetailUseCase
    private let inquiryId: String

    init(
        fetchInquiryDetailUseCase: FetchInquiryDetailUseCase,
        inquiryId: String
    ) {
        self.fetchInquiryDetailUseCase = fetchInquiryDetailUseCase
        self.inquiryId = inquiryId
    }

    func loadIfNeeded() async {
        guard !hasLoadedOnce, !isLoading else {
            return
        }

        await load()
    }

    func reload() async {
        guard !isLoading else {
            return
        }

        await load()
    }

    private func fetch() async throws -> InquiryDetail {
        try await fetchInquiryDetailUseCase.execute(id: inquiryId)
    }

    private func load() async {
        isLoading = true

        defer {
            isLoading = false
            hasLoadedOnce = true
        }

        do {
            detail = try await fetch()
            errorMessage = nil
        } catch let error as APIError {
            errorMessage = error.userMessage
        } catch {
            errorMessage = "문의 상세를 불러오지 못했습니다. 잠시 후 다시 시도해주세요."
        }
    }
}
