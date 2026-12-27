import XCTest
@testable import Xiaowu

final class GameDataTests: XCTestCase {
    private let mainKey = "zhaoyizhao-save-v3"

    private func isolatedStore() throws -> GameData {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        try FileManager.default.createDirectory(at: root, withIntermediateDirectories: false)
        addTeardownBlock { try FileManager.default.removeItem(at: root) }
        return GameData(directory: root.appendingPathComponent("Game", isDirectory: true))
    }

    private func request(_ key: String, _ value: String? = nil) throws -> String {
        var fields = ["key": key]
        fields["value"] = value
        return String(decoding: try JSONEncoder().encode(fields), as: UTF8.self)
    }

    func testSeparateProgressAndPreferencesSurviveReopening() throws {
        let store = try isolatedStore()
        let saves = [
            mainKey: #"{"clears":200,"collection":["apple"],"skin":"candy"}"#,
            "zhaoyizhao-adventure-v1": #"{"bond":3,"done":[0],"paws":[0]}"#,
            "zhaoyizhao-stamp-sweet": "1",
            "zhaoyizhao-music": "0"
        ]
        for (key, value) in saves {
            XCTAssertEqual(try store.respond(to: request(key)), "")
            XCTAssertEqual(try store.respond(to: request(key, value)), "ok")
            XCTAssertEqual(try store.respond(to: request(key)), value)
        }
        let reopened = GameData(directory: store.directory)
        for (key, value) in saves {
            XCTAssertEqual(try reopened.respond(to: request(key)), value)
        }
        XCTAssertEqual(try reopened.respond(to: request(mainKey, #"{"clears":201}"#)), "ok")
        XCTAssertEqual(try store.respond(to: request(mainKey)), #"{"clears":201}"#)
    }

    func testRejectedWritesPreserveExistingProgress() throws {
        let store = try isolatedStore()
        let original = #"{"clears":12}"#
        _ = try store.respond(to: request(mainKey, original))
        let oversized = String(repeating: "屋", count: 699_051)
        let rejected = try [
            request(mainKey, oversized),
            request("zhaoyizhao-../" + mainKey, "x"),
            request("zhaoyizhao-a/../" + mainKey, "x"),
            request("other-save", "x"),
            request("zhaoyizhao-" + String(repeating: "a", count: 70), "x"),
            #"{"key":"zhaoyizhao-save-v3","value":false}"#,
            "{"
        ]
        for payload in rejected {
            XCTAssertThrowsError(try store.respond(to: payload))
        }
        XCTAssertEqual(try store.respond(to: request(mainKey)), original)
        XCTAssertEqual(try FileManager.default.contentsOfDirectory(atPath: store.directory.path), [mainKey])
    }

    func testStorageFailuresDoNotMasqueradeAsMissingSaves() throws {
        let store = try isolatedStore()
        try FileManager.default.createDirectory(at: store.directory, withIntermediateDirectories: false)
        let location = store.directory.appendingPathComponent(mainKey)
        let invalid = Data([0x80, 0xFF, 0xC0])
        try invalid.write(to: location)
        let read = try request(mainKey)
        XCTAssertThrowsError(try store.respond(to: read))
        XCTAssertEqual(try Data(contentsOf: location), invalid)
        let blocked = GameData(directory: location)
        let write = try request(mainKey, "replacement")
        XCTAssertThrowsError(try blocked.respond(to: write))
        XCTAssertEqual(try Data(contentsOf: location), invalid)
    }

    func testSupportedInvitationsPreserveAllFields() throws {
        let queries = [
            "mode=hunt&code=225ADZV",
            "mode=checklist&seed=0&clears=200&t=3.2&house=sweet",
            "mode=mismatch&seed=7&clears=1&t=27.2",
            "mode=relay&seat=b&seed=0&clears=8&aTime=28.8&house=sweet",
            "mode=relay-report&seed=0&clears=8&aTime=28.8&bTime=21.0&house=sweet",
            "daily=2026-12-15&clears=72&t=15.3&house=beach"
        ]
        for query in queries {
            let url = try XCTUnwrap(URL(string: "xiaowuxunwuji://play?" + query))
            let invitation = try XCTUnwrap(Invitation(url))
            XCTAssertEqual(invitation.url, url)
            let fields = query.split(separator: "&").map { $0.split(separator: "=") }
            XCTAssertEqual(invitation.query.count, fields.count)
            for pair in fields {
                XCTAssertEqual(invitation.query[String(pair[0])], String(pair[1]))
            }
        }
    }

    func testUntrustedInvitationEnvelopesAreRejected() throws {
        let base = "xiaowuxunwuji://play?"
        let hunt = "mode=hunt&code=225ADZV"
        let invalid = [
            "https://play?" + hunt,
            "xiaowuxunwuji://other?" + hunt,
            "xiaowuxunwuji://play/path?" + hunt,
            "xiaowuxunwuji://user@play?" + hunt,
            "xiaowuxunwuji://play:8000?" + hunt,
            "xiaowuxunwuji://play",
            base + hunt + "#extra",
            base + hunt + "&mode=checklist",
            base + hunt + "&%63ode=other",
            base + hunt + "&scene=adventure",
            base + "mode=hunt&code=",
            base + "mode=hunt&code",
            base + "mode=hunt&code=" + String(repeating: "x", count: 33),
            base + "mode=unsupported&seed=1",
            base + "play=daily",
            base + "seed=1"
        ]
        for text in invalid {
            let url = try XCTUnwrap(URL(string: text))
            XCTAssertNil(Invitation(url), text)
        }
    }
}
