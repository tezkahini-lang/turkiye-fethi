package tr.fetih.akin;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

// Real Google Play Billing v8 bridge for the 4 $1.00 permanent in-app packages.
final class BillingBridge implements PurchasesUpdatedListener {
    private static final Set<String> VALID_SKUS = new HashSet<>(Arrays.asList(
        "tf_no_ads", "tf_instant_attack", "tf_instant_train", "tf_second_army"
    ));

    private final Home home;
    private BillingClient client;
    private boolean ready;

    BillingBridge(Home home) {
        this.home = home;
        try {
            this.client = BillingClient.newBuilder(home)
                .setListener(this)
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .build();
        } catch (Throwable ignored) {}
    }

    private void ensureReady(Runnable onReady) {
        if (client == null) {
            emitMessage("Google Play Faturalandırma bu cihazda kullanılamıyor.");
            return;
        }
        if (ready && client.isReady()) {
            onReady.run();
            return;
        }
        try {
            client.startConnection(new BillingClientStateListener() {
                @Override public void onBillingSetupFinished(BillingResult res) {
                    if (res.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                        ready = true;
                        onReady.run();
                    } else {
                        emitMessage("Google Play mağaza bağlantısı kurulamadı (Kod: " + res.getResponseCode() + ").");
                    }
                }
                @Override public void onBillingServiceDisconnected() { ready = false; }
            });
        } catch (Throwable ignored) {
            emitMessage("Google Play Faturalandırma başlatılamadı.");
        }
    }

    void buy(String sku) {
        if (sku == null || !VALID_SKUS.contains(sku)) {
            emitMessage("Geçersiz paket kodu.");
            return;
        }
        ensureReady(() -> {
            QueryProductDetailsParams.Product product = QueryProductDetailsParams.Product.newBuilder()
                .setProductId(sku)
                .setProductType(BillingClient.ProductType.INAPP)
                .build();
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(Collections.singletonList(product))
                .build();
            client.queryProductDetailsAsync(params, (res, result) -> {
                List<ProductDetails> list = result != null ? result.getProductDetailsList() : null;
                if (res.getResponseCode() != BillingClient.BillingResponseCode.OK || list == null || list.isEmpty()) {
                    emitMessage("Paket henüz Play Console’da yayınlanmamış (" + sku + ").");
                    return;
                }
                ProductDetails pd = list.get(0);
                BillingFlowParams flow = BillingFlowParams.newBuilder()
                    .setProductDetailsParamsList(Collections.singletonList(
                        BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(pd).build()
                    )).build();
                home.runOnUiThread(() -> {
                    if (home.trustedGame()) client.launchBillingFlow(home, flow);
                });
            });
        });
    }

    void restore() {
        ensureReady(() -> {
            QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
                .setProductType(BillingClient.ProductType.INAPP).build();
            client.queryPurchasesAsync(params, (res, purchases) -> {
                if (res.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    emitMessage("Satın alımlar kontrol edilemedi.");
                    return;
                }
                deliverPurchases(purchases, true);
            });
        });
    }

    @Override public void onPurchasesUpdated(BillingResult res, List<Purchase> purchases) {
        int code = res.getResponseCode();
        if (code == BillingClient.BillingResponseCode.OK && purchases != null) {
            deliverPurchases(purchases, false);
        } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            emitMessage("Satın alma iptal edildi.");
        } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            restore();
        } else {
            emitMessage("Satın alma tamamlanamadı (Kod: " + code + ").");
        }
    }

    private void deliverPurchases(List<Purchase> purchases, boolean isRestore) {
        JSONArray owned = new JSONArray();
        if (purchases != null) {
            for (Purchase p : purchases) {
                if (p.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
                for (String prod : p.getProducts()) {
                    if (VALID_SKUS.contains(prod)) owned.put(prod);
                }
                if (!p.isAcknowledged() && client != null) {
                    AcknowledgePurchaseParams ack = AcknowledgePurchaseParams.newBuilder()
                        .setPurchaseToken(p.getPurchaseToken()).build();
                    client.acknowledgePurchase(ack, r -> {});
                }
            }
        }
        try {
            JSONObject obj = new JSONObject();
            obj.put("skus", owned);
            if (isRestore) {
                obj.put("message", owned.length() > 0 ? "Satın alımlar geri yüklendi!" : "Aktif satın alım bulunamadı.");
            }
            home.runOnUiThread(() -> home.purchaseResult(obj.toString()));
        } catch (Throwable ignored) {}
    }

    private void emitMessage(String msg) {
        try {
            JSONObject obj = new JSONObject();
            obj.put("message", msg);
            home.runOnUiThread(() -> home.purchaseResult(obj.toString()));
        } catch (Throwable ignored) {}
    }

    void close() {
        try {
            if (client != null) client.endConnection();
        } catch (Throwable ignored) {}
    }
}
