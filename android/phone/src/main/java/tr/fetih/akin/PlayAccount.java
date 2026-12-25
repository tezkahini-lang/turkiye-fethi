package tr.fetih.akin;

import android.os.Handler;
import android.os.Looper;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.AuthenticationResult;
import com.google.android.gms.tasks.Task;
import org.json.JSONObject;

/** Platform sign-in only. Never changes a save, cloud credential or commander account. */
final class PlayAccount {
    private final Home host;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private volatile String snapshot = "{\"status\":\"idle\",\"name\":\"\",\"message\":\"\"}";
    private boolean busy;
    private int generation;
    private Runnable timeout;

    PlayAccount(Home host) { this.host = host; }
    String snapshot() { return snapshot; }

    void check(boolean interactive) {
        if (busy || host.isFinishing() || host.isDestroyed()) return;
        if (GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(host) != ConnectionResult.SUCCESS) {
            publish("unavailable", "", "Google Play Hizmetleri bu cihazda kullanılamıyor. Seferine devam edebilirsin.");
            return;
        }
        busy = true;
        final int attempt = ++generation;
        publish("busy", "", "Google Play Oyunlar'a bağlanılıyor…");
        timeout = () -> finish(attempt, "error", "", "Bağlantı gecikti. İnternetini kontrol edip yeniden dene.");
        handler.postDelayed(timeout, 45000);
        try {
            Task<AuthenticationResult> task = interactive
                ? PlayGames.getGamesSignInClient(host).signIn()
                : PlayGames.getGamesSignInClient(host).isAuthenticated();
            task.addOnCompleteListener(result -> {
                if (attempt != generation) return;
                if (!result.isSuccessful() || result.getResult() == null || !result.getResult().isAuthenticated()) {
                    finish(attempt, interactive && !result.isSuccessful() ? "error" : "idle", "",
                        interactive ? "Giriş tamamlanmadı. Yeniden deneyebilir veya seferine devam edebilirsin." : "");
                    return;
                }
                PlayGames.getPlayersClient(host).getCurrentPlayer().addOnCompleteListener(player -> {
                    if (attempt != generation) return;
                    String name = player.isSuccessful() && player.getResult() != null ? player.getResult().getDisplayName() : "";
                    finish(attempt, "connected", name, "");
                });
            });
        } catch (Throwable ignored) {
            finish(attempt, "error", "", "Google Play Oyunlar bağlantısı kurulamadı. Seferin kayıtlı kalır.");
        }
    }

    private void finish(int attempt, String status, String name, String message) {
        if (attempt != generation || host.isDestroyed()) return;
        generation++;
        busy = false;
        if (timeout != null) handler.removeCallbacks(timeout);
        publish(status, name, message);
    }

    private void publish(String status, String name, String message) {
        try {
            JSONObject value = new JSONObject();
            value.put("status", status);
            value.put("name", name == null ? "" : name);
            value.put("message", message);
            snapshot = value.toString();
            host.playAccountResult(snapshot);
        } catch (org.json.JSONException ignored) { }
    }

    void close() {
        generation++;
        handler.removeCallbacksAndMessages(null);
    }
}
