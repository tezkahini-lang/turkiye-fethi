import Foundation
import AuthenticationServices
import Security
import UIKit
import WebKit

/// Full Sign in with Apple bridge for Türkiye Fethi · Akın (iOS).
/// Supports: signIn, check, signOut, deleteAccount (Apple Guideline 5.1.1(v)).
/// Persists userId, display name, email, and a 48-hex cloud recovery key in iOS Keychain.
final class AppleAuthBridge: NSObject, WKScriptMessageHandler, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    private weak var webView: WKWebView?
    private weak var presenter: UIViewController?
    private let service = "tr.fetih.akin.apple-auth"

    init(webView: WKWebView, presenter: UIViewController) {
        self.webView = webView
        self.presenter = presenter
        super.init()
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any],
              let action = body["action"] as? String else { return }
        switch action {
        case "signIn":
            startSignIn()
        case "check":
            checkCredentialState()
        case "signOut":
            deleteKeychain(account: "session")
            sendEvent(["status": "signedOut"])
        case "deleteAccount":
            deleteKeychain(account: "session")
            deleteKeychain(account: "recoveryKey")
            sendEvent(["status": "deleted"])
        default:
            break
        }
    }

    private func startSignIn() {
        let provider = ASAuthorizationAppleIDProvider()
        let request = provider.createRequest()
        request.requestedScopes = [.fullName, .email]
        let controller = ASAuthorizationController(authorizationRequests: [request])
        controller.delegate = self
        controller.presentationContextProvider = self
        controller.performRequests()
    }

    private func checkCredentialState() {
        guard let session = readSession(), let uid = session["userId"], !uid.isEmpty else {
            sendEvent(["status": "idle"])
            return
        }
        ASAuthorizationAppleIDProvider().getCredentialState(forUserID: uid) { [weak self] state, _ in
            guard let self = self else { return }
            DispatchQueue.main.async {
                switch state {
                case .authorized:
                    var payload: [String: Any] = [
                        "status": "connected",
                        "userId": uid,
                        "name": session["name"] ?? "Apple Oyuncusu",
                        "email": session["email"] ?? ""
                    ]
                    if let key = self.readKeychain(account: "recoveryKey") {
                        payload["recoveryKey"] = key
                    }
                    self.sendEvent(payload)
                case .revoked, .notFound:
                    self.deleteKeychain(account: "session")
                    self.sendEvent(["status": "signedOut"])
                default:
                    self.sendEvent(["status": "idle"])
                }
            }
        }
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        return presenter?.view.window ?? UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap { $0.windows }
            .first { $0.isKeyWindow } ?? UIWindow()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let cred = authorization.credential as? ASAuthorizationAppleIDCredential else {
            sendEvent(["status": "error", "message": "Apple kimlik bilgisi alınamadı."])
            return
        }
        let existing = readSession() ?? [:]
        let given = cred.fullName?.givenName ?? ""
        let family = cred.fullName?.familyName ?? ""
        let full = [given, family].filter { !$0.isEmpty }.joined(separator: " ")
        let displayName = !full.isEmpty ? full : (existing["name"] ?? "Apple Oyuncusu")
        let email = cred.email ?? (existing["email"] ?? "")
        let uid = cred.user

        saveSession(["userId": uid, "name": displayName, "email": email])
        let recoveryKey = ensureRecoveryKey()

        sendEvent([
            "status": "connected",
            "userId": uid,
            "name": displayName,
            "email": email,
            "recoveryKey": recoveryKey,
            "message": "Apple kimliğin bağlandı."
        ])
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let nsErr = error as NSError
        if nsErr.domain == ASAuthorizationError.errorDomain && nsErr.code == ASAuthorizationError.canceled.rawValue {
            sendEvent(["status": "idle", "message": "Apple girişi iptal edildi."])
            return
        }
        sendEvent(["status": "error", "message": "Apple ile giriş tamamlanamadı."])
    }

    private func sendEvent(_ payload: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: payload),
              let json = String(data: data, encoding: .utf8) else { return }
        DispatchQueue.main.async { [weak self] in
            self?.webView?.evaluateJavaScript(
                "window.dispatchEvent(new CustomEvent('akin-apple-auth',{detail:\(json)}))",
                completionHandler: nil
            )
        }
    }

    // MARK: - Keychain Helpers
    private func ensureRecoveryKey() -> String {
        if let existing = readKeychain(account: "recoveryKey"), existing.count == 48 {
            return existing
        }
        var bytes = [UInt8](repeating: 0, count: 24)
        _ = SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes)
        let hex = bytes.map { String(format: "%02x", $0) }.joined()
        writeKeychain(account: "recoveryKey", value: hex)
        return hex
    }

    private func saveSession(_ dict: [String: String]) {
        guard let data = try? JSONSerialization.data(withJSONObject: dict),
              let json = String(data: data, encoding: .utf8) else { return }
        writeKeychain(account: "session", value: json)
    }

    private func readSession() -> [String: String]? {
        guard let json = readKeychain(account: "session"),
              let data = json.data(using: .utf8),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: String] else { return nil }
        return obj
    }

    private func writeKeychain(account: String, value: String) {
        let encoded = Data(value.utf8)
        deleteKeychain(account: account)
        let syncQuery: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecValueData as String: encoded,
            kSecAttrSynchronizable as String: kCFBooleanTrue as Any,
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlock
        ]
        let status = SecItemAdd(syncQuery as CFDictionary, nil)
        if status != errSecSuccess {
            // Fallback to local Keychain entry on devices/simulators without iCloud Keychain enabled.
            let localQuery: [String: Any] = [
                kSecClass as String: kSecClassGenericPassword,
                kSecAttrService as String: service,
                kSecAttrAccount as String: account,
                kSecValueData as String: encoded,
                kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlock
            ]
            SecItemAdd(localQuery as CFDictionary, nil)
        }
    }

    private func readKeychain(account: String) -> String? {
        // Check iCloud-synced entries first, then legacy ThisDeviceOnly entries from Build 85.
        for sync in [kCFBooleanTrue as Any, kSecAttrSynchronizableAny] {
            let query: [String: Any] = [
                kSecClass as String: kSecClassGenericPassword,
                kSecAttrService as String: service,
                kSecAttrAccount as String: account,
                kSecAttrSynchronizable as String: sync,
                kSecReturnData as String: true,
                kSecMatchLimit as String: kSecMatchLimitOne
            ]
            var result: AnyObject?
            if SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess,
               let data = result as? Data,
               let str = String(data: data, encoding: .utf8) {
                return str
            }
        }
        return nil
    }

    private func deleteKeychain(account: String) {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecAttrSynchronizable as String: kSecAttrSynchronizableAny
        ]
        SecItemDelete(query as CFDictionary)
    }
}
