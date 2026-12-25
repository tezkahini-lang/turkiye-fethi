import Foundation
import WebKit

/// Native URLSession cloud proxy for Alliance / Cloud Save / Rankings on iOS WKWebView.
/// Strictly restricts outbound requests to the official Türkiye Fethi cloud API host.
final class CloudBridge: NSObject, WKScriptMessageHandler {
    private weak var webView: WKWebView?
    private static let allowedHost = "turkiye-fethi-akin-21.delightfulpeacock64.chatgpt.site"

    init(webView: WKWebView) {
        self.webView = webView
        super.init()
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let dict = message.body as? [String: Any],
              let id = dict["id"] as? Int,
              let bodyStr = dict["body"] as? String,
              let urlStr = dict["url"] as? String,
              let url = URL(string: urlStr),
              url.scheme == "https",
              url.host == CloudBridge.allowedHost else { return }

        var req = URLRequest(url: url, timeoutInterval: 18)
        req.httpMethod = "POST"
        req.httpBody = Data(bodyStr.utf8)
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue("22", forHTTPHeaderField: "X-Akin")

        URLSession.shared.dataTask(with: req) { [weak self] data, response, _ in
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            var answer = "{\"_status\":\(status),\"error\":\"Bağlantı kurulamadı.\"}"
            if let data = data,
               var obj = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] {
                obj["_status"] = status
                if let merged = try? JSONSerialization.data(withJSONObject: obj),
                   let str = String(data: merged, encoding: .utf8) {
                    answer = str
                }
            }
            guard let escaped = try? JSONSerialization.data(withJSONObject: [answer]),
                  let arrJson = String(data: escaped, encoding: .utf8) else { return }
            let jsArg = String(arrJson.dropFirst().dropLast())
            DispatchQueue.main.async {
                self?.webView?.evaluateJavaScript("window.akinAnswer?.(\(id),\(jsArg))", completionHandler: nil)
            }
        }.resume()
    }
}
