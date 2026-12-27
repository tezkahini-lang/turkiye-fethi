import Foundation
import StoreKit
import WebKit

/// Native StoreKit 2 bridge for the 4 non-consumable App Store In-App Purchases.
final class StoreKit2Bridge: NSObject, WKScriptMessageHandler {
    static let productIds: Set<String> = [
        "tf_no_ads",
        "tf_instant_attack",
        "tf_instant_train",
        "tf_second_army"
    ]

    private weak var webView: WKWebView?
    private var updatesTask: Task<Void, Never>?
    private var purchasing = false

    init(webView: WKWebView) {
        self.webView = webView
        super.init()
        updatesTask = listenForTransactions()
        Task {
            await refreshEntitlements(silent: true)
            await loadPrices()
        }
    }

    deinit {
        updatesTask?.cancel()
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any],
              let action = body["action"] as? String else { return }
        switch action {
        case "buy":
            if !purchasing, let sku = body["sku"] as? String, StoreKit2Bridge.productIds.contains(sku) {
                purchasing = true
                Task { await purchase(sku: sku) }
            }
        case "restore":
            Task { await restore() }
        case "prices":
            Task { await loadPrices() }
        case "check":
            Task { await refreshEntitlements(silent: true) }
        default:
            break
        }
    }

    private func loadPrices() async {
        do {
            let products = try await Product.products(for: Array(StoreKit2Bridge.productIds))
            var map: [String: String] = [:]
            for p in products {
                map[p.id] = p.displayPrice
            }
            if !map.isEmpty {
                emitPrices(["prices": map])
            }
        } catch {
            // Leave fallback prices in place if App Store is unreachable.
        }
    }

    private func emitPrices(_ payload: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: payload),
              let json = String(data: data, encoding: .utf8) else { return }
        DispatchQueue.main.async { [weak self] in
            self?.webView?.evaluateJavaScript(
                "window.dispatchEvent(new CustomEvent('akin-purchase-prices',{detail:\(json)}))",
                completionHandler: nil
            )
        }
    }

    private func listenForTransactions() -> Task<Void, Never> {
        Task.detached { [weak self] in
            for await result in Transaction.updates {
                if case .verified(let transaction) = result {
                    await transaction.finish()
                    if StoreKit2Bridge.productIds.contains(transaction.productID) {
                        await self?.refreshEntitlements(silent: true)
                    }
                }
            }
        }
    }

    private func purchase(sku: String) async {
        defer { DispatchQueue.main.async { [weak self] in self?.purchasing = false } }
        do {
            let products = try await Product.products(for: [sku])
            guard let product = products.first else {
                emit(["message": "Ürün App Store'da henüz hazır değil: \(sku)"])
                return
            }
            if product.priceFormatStyle.currencyCode == "USD", product.price != Decimal(string: "0.99")! {
                emit(["message": "Mağazadaki USD ürün fiyatı $0.99 olmalı. Ödeme başlatılmadı."])
                return
            }
            let result = try await product.purchase()
            switch result {
            case .success(let verification):
                if case .verified(let transaction) = verification {
                    await transaction.finish()
                    emit(["verified": true, "platform": "ios", "sku": transaction.productID, "message": "Satın alma tamamlandı!"])
                    await refreshEntitlements(silent: true)
                } else {
                    emit(["message": "Satın alma doğrulanamadı."])
                }
            case .userCancelled:
                emit(["message": "Satın alma iptal edildi."])
            case .pending:
                emit(["message": "Ödeme onayı bekleniyor."])
            @unknown default:
                break
            }
        } catch {
            emit(["message": "App Store bağlantısı kurulamadı."])
        }
    }

    private func restore() async {
        do {
            try await AppStore.sync()
            await refreshEntitlements(silent: false)
        } catch {
            emit(["message": "Satın alımlar geri yüklenemedi."])
        }
    }

    private func refreshEntitlements(silent: Bool) async {
        var owned: [String] = []
        var proofs: [[String:String]] = []
        for await result in Transaction.currentEntitlements {
            if case .verified(let transaction) = result,
               StoreKit2Bridge.productIds.contains(transaction.productID),
               transaction.revocationDate == nil {
                owned.append(transaction.productID)
                proofs.append(["sku":transaction.productID,"proof":String(transaction.id)])
            }
        }
        emit(["skus": owned, "proofs":proofs, "verified": true, "complete": true, "platform": "ios",
              "message": silent ? "" : (owned.isEmpty ? "Geri yüklenecek satın alma bulunamadı." : "Satın alımlar geri yüklendi.")])
    }

    private func emit(_ payload: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: payload),
              let json = String(data: data, encoding: .utf8) else { return }
        DispatchQueue.main.async { [weak self] in
            self?.webView?.evaluateJavaScript(
                "window.dispatchEvent(new CustomEvent('akin-purchase',{detail:\(json)}))",
                completionHandler: nil
            )
        }
    }
}
