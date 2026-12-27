package tr.fetih.akin;

import com.android.billingclient.api.*;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.*;

// Four non-consumable packages. USD base price must be configured as $0.99 in Play Console.
final class BillingBridge implements PurchasesUpdatedListener {
    private static final List<String> SKUS = Arrays.asList("tf_no_ads", "tf_instant_attack", "tf_instant_train", "tf_second_army");
    private final Home home;
    private final ArrayList<Runnable> waiting = new ArrayList<>();
    private BillingClient client;
    private boolean connecting, closed, purchasing;
    private volatile String ownership = "";
    private volatile String prices = "{}";

    BillingBridge(Home home) {
        this.home = home;
        try {
            client = BillingClient.newBuilder(home).setListener(this)
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()).build();
        } catch (RuntimeException ignored) { }
    }
    String snapshot() { return ownership; }
    String priceSnapshot() { return prices; }

    private void ensureReady(Runnable task) {
        if (closed || client == null) { message("Google Play mağazası bu cihazda kullanılamıyor."); return; }
        if (client.isReady()) { task.run(); return; }
        waiting.add(task);
        if (connecting) return;
        connecting = true;
        client.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult result) {
                connecting = false;
                ArrayList<Runnable> tasks = new ArrayList<>(waiting); waiting.clear();
                if (closed) return;
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    for (Runnable run : tasks) run.run();
                } else { purchasing = false; message("Google Play bağlantısı kurulamadı. Satın alma hakların korundu."); }
            }
            @Override public void onBillingServiceDisconnected() { connecting = false; }
        });
    }

    void loadPrices() { queryProducts(null); }
    private void queryProducts(String buying) {
        ensureReady(() -> {
            ArrayList<QueryProductDetailsParams.Product> products = new ArrayList<>();
            for (String sku : SKUS) products.add(QueryProductDetailsParams.Product.newBuilder().setProductId(sku).setProductType(BillingClient.ProductType.INAPP).build());
            client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(products).build(), (result, response) -> {
                home.runOnUiThread(() -> {
                    if (closed) return;
                    if (result.getResponseCode() != BillingClient.BillingResponseCode.OK || response == null) {
                        purchasing = false; if (buying != null) message("Mağaza ürünleri alınamadı. Ödeme yapılmadı."); return;
                    }
                    ProductDetails selected = null;
                    JSONObject map = new JSONObject();
                    for (ProductDetails pd : response.getProductDetailsList()) {
                        ProductDetails.OneTimePurchaseOfferDetails offer = pd.getOneTimePurchaseOfferDetails();
                        if (offer != null) try { map.put(pd.getProductId(), offer.getFormattedPrice()); } catch (Exception ignored) { }
                        if (pd.getProductId().equals(buying)) selected = pd;
                    }
                    try { prices = new JSONObject().put("prices", map).toString(); home.storePricesResult(prices); } catch (Exception ignored) { }
                    if (buying == null) return;
                    if (selected == null || selected.getOneTimePurchaseOfferDetails() == null) {
                        purchasing = false; message("Paket mağazada henüz kullanılamıyor. Ödeme yapılmadı."); return;
                    }
                    ProductDetails.OneTimePurchaseOfferDetails offer = selected.getOneTimePurchaseOfferDetails();
                    if ("USD".equals(offer.getPriceCurrencyCode()) && offer.getPriceAmountMicros() != 990000L) {
                        purchasing = false; message("Mağazadaki USD ürün fiyatı $0.99 olmalı. Ödeme başlatılmadı."); return;
                    }
                    BillingFlowParams.ProductDetailsParams.Builder item = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(selected);
                    if (offer.getOfferToken() != null) item.setOfferToken(offer.getOfferToken());
                    BillingFlowParams flow = BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(item.build())).build();
                    if (!home.trustedGame()) { purchasing = false; return; }
                    BillingResult launched = client.launchBillingFlow(home, flow);
                    if (launched.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                        purchasing = false; message("Ödeme penceresi açılamadı (" + launched.getResponseCode() + ").");
                    }
                });
            });
        });
    }

    void buy(String sku) {
        if (purchasing || !SKUS.contains(sku)) return;
        purchasing = true; queryProducts(sku);
    }
    void check() { queryOwnership(false); }
    void restore() { queryOwnership(true); }
    private void queryOwnership(boolean notify) {
        ensureReady(() -> client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(), (result, purchases) -> {
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) deliver(purchases, true, notify);
            else if (notify) message("Satın alımlar kontrol edilemedi. Mevcut hakların korundu.");
        }));
    }
    @Override public void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        purchasing = false;
        if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null) {
            deliver(purchases, false, false); check();
        } else if (result.getResponseCode() == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) restore();
        else if (result.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED) message("Satın alma iptal edildi.");
        else message("Satın alma tamamlanmadı (" + result.getResponseCode() + ").");
    }
    private void deliver(List<Purchase> purchases, boolean complete, boolean notify) {
        JSONArray owned = new JSONArray(), proofs = new JSONArray();
        if (purchases != null) for (Purchase purchase : purchases) {
            if (purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
            for (String sku : purchase.getProducts()) if (SKUS.contains(sku)) {
                owned.put(sku);
                try { proofs.put(new JSONObject().put("sku",sku).put("proof",purchase.getPurchaseToken())); }
                catch (org.json.JSONException ignored) {}
            }
            if (!purchase.isAcknowledged()) acknowledge(purchase.getPurchaseToken(), 0);
        }
        try {
            JSONObject payload = new JSONObject().put("skus", owned).put("proofs",proofs).put("verified", true).put("complete", complete).put("platform", "android");
            if (notify) payload.put("message", owned.length() > 0 ? "Satın alımlar geri yüklendi." : "Aktif satın alım bulunamadı.");
            if (complete) ownership = payload.toString();
            String json = payload.toString(); home.runOnUiThread(() -> home.purchaseResult(json));
        } catch (Exception ignored) { }
    }
    private void acknowledge(String token, int attempt) {
        if (closed || client == null || !client.isReady()) return;
        client.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(token).build(), result -> {
            if (!closed && result.getResponseCode() != BillingClient.BillingResponseCode.OK && attempt < 2)
                home.getWindow().getDecorView().postDelayed(() -> acknowledge(token, attempt + 1), 5000L * (attempt + 1));
        });
    }
    private void message(String text) {
        try { String json = new JSONObject().put("message", text).toString(); home.runOnUiThread(() -> home.purchaseResult(json)); } catch (Exception ignored) { }
    }
    void close() { closed = true; waiting.clear(); if (client != null) client.endConnection(); }
}
