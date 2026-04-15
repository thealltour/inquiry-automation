import Foundation

struct RegisterPushDeviceRequestDTO: Encodable {
    let deviceToken: String
    let platform: String
}
