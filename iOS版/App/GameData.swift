import Foundation

struct GameData {
    let directory: URL

    struct Request: Decodable {
        let key: String
        let value: String?
    }

    func respond(to request: String) throws -> String {
        let item = try JSONDecoder().decode(Request.self, from: Data(request.utf8))
        guard item.key.utf8.count <= 80, item.key.hasPrefix("zhaoyizhao-"),
              item.key.utf8.allSatisfy({ (97...122).contains($0) || (48...57).contains($0) || $0 == 45 }) else {
            throw CocoaError(.fileReadInvalidFileName)
        }
        let url = directory.appendingPathComponent(item.key)
        if let value = item.value {
            guard value.utf8.count <= 2_097_152 else { throw CocoaError(.fileWriteOutOfSpace) }
            try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
            try Data(value.utf8).write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            return "ok"
        }
        do {
            return try String(contentsOf: url, encoding: .utf8)
        } catch CocoaError.fileReadNoSuchFile {
            return ""
        }
    }
}

struct Invitation {
    let url: URL
    let query: [String: String]

    init?(_ url: URL) {
        guard url.absoluteString.utf8.count <= 512,
              let parts = URLComponents(url: url, resolvingAgainstBaseURL: false),
              parts.scheme == "xiaowuxunwuji", parts.host == "play", parts.path.isEmpty,
              parts.user == nil, parts.password == nil, parts.port == nil, parts.fragment == nil,
              let items = parts.queryItems else { return nil }
        let keys: Set<String> = ["mode", "code", "seat", "seed", "clears", "aTime", "bTime", "house", "daily", "t"]
        var fields = [String: String]()
        for item in items {
            guard keys.contains(item.name), fields[item.name] == nil, let value = item.value,
                  !value.isEmpty, value.utf8.count <= 32 else { return nil }
            fields[item.name] = value
        }
        guard fields["daily"] != nil || ["hunt", "checklist", "mismatch", "relay", "relay-report"].contains(fields["mode"] ?? "") else { return nil }
        self.url = url
        query = fields
    }
}
