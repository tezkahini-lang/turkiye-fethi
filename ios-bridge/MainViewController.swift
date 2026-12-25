import UIKit
import WebKit
import Capacitor

/// Custom Capacitor root view controller registering Sign in with Apple, StoreKit 2, Ads, and Cloud Save bridges.
class MainViewController: CAPBridgeViewController, WKScriptMessageHandler {
    private var appleAuthBridge: AppleAuthBridge?
    private var storeKitBridge: StoreKit2Bridge?
    private var cloudBridge: CloudBridge?
    private var bridgesReady = false
    private var noAds = false

    override var supportedInterfaceOrientations: UIInterfaceOrientationMask {
        return .landscape
    }

    override var prefersStatusBarHidden: Bool {
        return true
    }

    override var prefersHomeIndicatorAutoHidden: Bool {
        return true
    }

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        registerBridgesIfNeeded()
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 7/255, green: 26/255, blue: 33/255, alpha: 1)
        registerBridgesIfNeeded()
    }

    private func registerBridgesIfNeeded() {
        guard !bridgesReady, let wv = self.webView else { return }
        bridgesReady = true
        wv.isOpaque = false
        wv.backgroundColor = view.backgroundColor
        wv.scrollView.bounces = false
        wv.scrollView.contentInsetAdjustmentBehavior = .never

        let ucc = wv.configuration.userContentController
        appleAuthBridge = AppleAuthBridge(webView: wv, presenter: self)
        storeKitBridge = StoreKit2Bridge(webView: wv)
        cloudBridge = CloudBridge(webView: wv)

        if let apple = appleAuthBridge { ucc.add(apple, name: "appleAuth") }
        if let store = storeKitBridge { ucc.add(store, name: "akinBilling") }
        if let cloud = cloudBridge { ucc.add(cloud, name: "akinCloud") }
        ucc.add(self, name: "akinAds")
    }

    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        let i = view.safeAreaInsets
        let top = Int(round(i.top))
        let right = Int(round(i.right))
        let bottom = Int(round(i.bottom))
        let left = Int(round(i.left))
        webView?.evaluateJavaScript(
            "window.applyNativeInsets?.({top:\(top),right:\(right),bottom:\(bottom),left:\(left)})",
            completionHandler: nil
        )
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        if message.name == "akinAds", let dict = message.body as? [String: Any] {
            if let flag = dict["noAds"] as? Bool {
                noAds = flag
            }
        }
    }
}
