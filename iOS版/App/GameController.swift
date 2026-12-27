import UIKit
import WebKit
import LinkPresentation

final class GameController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private let index = Bundle.main.bundleURL.appendingPathComponent("Game/index.html")
    private let store = GameData(directory: URL.applicationSupportDirectory.appendingPathComponent("Game", isDirectory: true))
    private var game: WKWebView!
    private var pending: Invitation?
    private var ready = false
    private var started = false
    private var lastRecovery = Date.distantPast

    override var prefersStatusBarHidden: Bool { true }

    override func loadView() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(GameMessages(self), name: "house")
        game = WKWebView(frame: .zero, configuration: config)
        game.navigationDelegate = self
        game.uiDelegate = self
        game.isOpaque = false
        game.backgroundColor = UIColor(red: 0.79, green: 0.92, blue: 0.88, alpha: 1)
        game.scrollView.contentInsetAdjustmentBehavior = .never
        game.scrollView.isScrollEnabled = false
        game.scrollView.bounces = false
        view = game
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if !started { loadGame() }
    }

    private func loadGame() {
        started = true
        ready = false
        let insets = view.safeAreaInsets
        let info: [String: Any] = [
            "top": insets.top, "bottom": insets.bottom,
            "version": Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? ""
        ]
        guard let data = try? JSONSerialization.data(withJSONObject: info) else { return offerRetry() }
        let source = "window.houseInfo = " + String(decoding: data, as: UTF8.self)
        let scripts = game.configuration.userContentController
        scripts.removeAllUserScripts()
        scripts.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        game.loadFileURL(index, allowingReadAccessTo: index.deletingLastPathComponent())
    }

    func receive(_ url: URL) {
        guard let invitation = Invitation(url) else { return }
        pending = invitation
        if ready { deliver() }
    }

    private func deliver() {
        guard let link = pending else { return }
        pending = nil
        game.callAsyncJavaScript("window.houseIOS.open(query)", arguments: ["query": link.query], in: nil, in: .page)
    }

    private func trusted(_ frame: WKFrameInfo) -> Bool {
        frame.isMainFrame && frame.request.url?.standardizedFileURL == index.standardizedFileURL
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.targetFrame?.isMainFrame == true && action.request.url?.standardizedFileURL == index.standardizedFileURL ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        webView.evaluateJavaScript("typeof window.houseIOS?.open === 'function'") { [weak self] result, _ in
            guard let self else { return }
            guard result as? Bool == true else { return self.offerRetry() }
            self.ready = true
            self.deliver()
        }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        let now = Date()
        guard now.timeIntervalSince(lastRecovery) >= 10 else { return offerRetry() }
        lastRecovery = now
        loadGame()
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        offerRetry()
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        offerRetry()
    }

    private func offerRetry() {
        ready = false
        if presentedViewController is UIActivityViewController {
            started = false
            return
        }
        guard presentedViewController == nil else { return }
        let alert = UIAlertController(title: "小屋没能打开", message: "请重新加载游戏。已保存的进度会保留。", preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "重新加载", style: .default) { [weak self] _ in self?.loadGame() })
        present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        guard trusted(frame), prompt == "house.store", let request = defaultText else { return completionHandler(nil) }
        completionHandler(try? store.respond(to: request))
    }

    private final class GameMessages: NSObject, WKScriptMessageHandler {
        weak var owner: GameController?

        init(_ owner: GameController) { self.owner = owner }

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let owner, owner.trusted(message.frameInfo), let payload = message.body as? [String: String] else { return }
            switch payload["action"] {
            case "vibrate":
                switch payload["kind"] {
                case "success": UINotificationFeedbackGenerator().notificationOccurred(.success)
                case "error": UINotificationFeedbackGenerator().notificationOccurred(.error)
                case "heavy": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
                case "medium": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
                default: UIImpactFeedbackGenerator(style: .light).impactOccurred()
                }
            case "share": owner.share(payload)
            default: break
            }
        }
    }

    private final class ShareText: NSObject, UIActivityItemSource {
        let title: String
        let image: UIImage?

        init(title: String, image: UIImage?) {
            self.title = title
            self.image = image
        }

        func activityViewControllerPlaceholderItem(_ activityViewController: UIActivityViewController) -> Any { title }

        func activityViewController(_ activityViewController: UIActivityViewController, itemForActivityType activityType: UIActivity.ActivityType?) -> Any? { title }

        func activityViewControllerLinkMetadata(_ activityViewController: UIActivityViewController) -> LPLinkMetadata? {
            let metadata = LPLinkMetadata()
            metadata.title = title
            if let image { metadata.iconProvider = NSItemProvider(object: image) }
            return metadata
        }
    }

    private func share(_ payload: [String: String]) {
        guard presentedViewController == nil, var title = payload["title"] else { return }
        var items = [Any]()
        if let query = payload["query"], !query.isEmpty {
            guard let url = URL(string: "xiaowuxunwuji://play?" + query), let invitation = Invitation(url) else { return }
            if let code = invitation.query["code"] { title += "\n小屋寻物记 · 藏物码 " + code }
            items.append(invitation.url)
        }
        var cover: UIImage?
        if let file = payload["imageUrl"] {
            let prefix = "data:image/jpeg;base64,"
            if file.hasPrefix(prefix), file.utf8.count < 2_000_000,
               let data = Data(base64Encoded: String(file.dropFirst(prefix.count))), let image = UIImage(data: data) {
                cover = image
            } else if ["default", "relay", "daily", "report", "timeline"].contains(where: { file == "images/share/" + $0 + ".jpg" }),
                      let image = UIImage(contentsOfFile: index.deletingLastPathComponent().appendingPathComponent(file).path) {
                cover = image
            }
        }
        items.insert(ShareText(title: title, image: cover), at: 0)
        if let cover { items.append(cover) }
        let panel = UIActivityViewController(activityItems: items, applicationActivities: nil)
        panel.completionWithItemsHandler = { [weak self] _, _, _, _ in
            guard let self, !self.started else { return }
            self.loadGame()
        }
        panel.popoverPresentationController?.sourceView = view
        panel.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - view.safeAreaInsets.bottom, width: 1, height: 1)
        present(panel, animated: true)
    }
}
