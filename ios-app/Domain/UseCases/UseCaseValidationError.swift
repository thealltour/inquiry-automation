import Foundation

enum UseCaseValidationError: Error {
    case emptyReplyText
    case emptyActor
    case emptyDeviceToken
}
