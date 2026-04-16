import SwiftUI

struct HomePlaceholderView: View {
    let inquiryListViewModel: InquiryListViewModel
    let onOpenSettings: () -> Void
    let onSelectInquiry: (Inquiry) -> Void

    var body: some View {
        InquiryListView(
            viewModel: inquiryListViewModel,
            onSelectInquiry: onSelectInquiry
        )
        .toolbar {
            ToolbarItem(placement: .topBarLeading) {
                Button("설정", action: onOpenSettings)
            }
        }
    }
}
