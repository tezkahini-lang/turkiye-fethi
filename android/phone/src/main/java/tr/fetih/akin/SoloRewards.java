package tr.fetih.akin;

import android.os.Handler;
import android.os.Looper;
import android.widget.Toast;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AgeRestrictedTreatment;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.RequestConfiguration;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

// Home's packaged, single-player realm only. No server tickets or account rewards.
final class SoloRewards {
    private final Home home;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private Attempt current;
    private boolean initialized;
    private volatile boolean noAds;

    SoloRewards(Home home) { this.home = home; }

    void setNoAds(boolean value) { this.noAds = value; }

    void showInterstitial() {
        // Blocked permanently when user owns the $1 Reklamsız Sürüm (tf_no_ads) package!
        if (noAds || !home.trustedGame()) return;
    }

    void request(String kind) {
        if (!home.trustedGame()) return;
        if(noAds&&!"privacy".equals(kind)){home.adResult("closed");return;}
        if (current != null) { if (!"privacy".equals(kind) && "privacy".equals(current.kind)) home.adResult("unavailable"); return; }
        if (!home.hasWindowFocus() || !("history".equals(kind) || "quiz_retry".equals(kind) || "march".equals(kind) || "helper".equals(kind) || "speed".equals(kind) || "double".equals(kind) || "chest".equals(kind) || "gold".equals(kind) || "food".equals(kind) || "wood".equals(kind) || "stone".equals(kind) || "privacy".equals(kind))) {
            home.adResult("unavailable");
            return;
        }
        current = new Attempt(kind);
        current.begin();
    }

    void destroy() {
        current = null;
        ui.removeCallbacksAndMessages(null);
    }

    // Identity comparisons exclude callbacks from earlier retries, even for the same perk.
    private final class Attempt {
        final String kind;
        final Runnable timeout = () -> finish("unavailable");
        final long loadStartedAt = System.currentTimeMillis();
        boolean showing, earned, dismissed;

        Attempt(String kind) { this.kind = kind; }
        boolean active() { return current == this && home.trustedGame(); }
        void finish(String result) {
            if (current != this) return;
            ui.removeCallbacks(timeout);
            current = null;
            if (!home.trustedGame()) return;
            if ("privacy".equals(kind)) {
                if ("unavailable".equals(result)) {
                    Toast.makeText(home, "Şu anda ek bir reklam gizliliği seçeneği bulunmuyor.", Toast.LENGTH_LONG).show();
                }
            } else {
                home.adResult(result);
            }
        }

        void begin() {
            ui.postDelayed(timeout, 45_000);
            try {
                ConsentInformation info = UserMessagingPlatform.getConsentInformation(home);
                ConsentRequestParameters params = new ConsentRequestParameters.Builder()
                    .setTagForUnderAgeOfConsent(true).build();
                info.requestConsentInfoUpdate(home, params, () -> {
                    if (!active()) return;
                    if ("privacy".equals(kind)) {
                        UserMessagingPlatform.showPrivacyOptionsForm(home,
                            error -> finish(error == null ? "closed" : "unavailable"));
                        return;
                    }
                    UserMessagingPlatform.loadAndShowConsentFormIfRequired(home, error -> {
                        if (!active()) return;
                        if (error != null || !info.canRequestAds()) { finish("unavailable"); return; }
                        prepare(info);
                    });
                }, error -> finish("unavailable"));
            } catch (RuntimeException ignored) { finish("unavailable"); }
        }

        void prepare(ConsentInformation info) {
            try {
                MobileAds.setRequestConfiguration(MobileAds.getRequestConfiguration().toBuilder()
                    .setAgeRestrictedTreatment(AgeRestrictedTreatment.CHILD)
                    .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_G)
                    .build());
                if (initialized) { load(info); return; }
                new Thread(() -> {
                    try {
                        MobileAds.initialize(home.getApplicationContext(), status -> ui.post(() -> {
                            initialized = true;
                            if (active()) load(info);
                        }));
                    } catch (RuntimeException ignored) { ui.post(() -> finish("unavailable")); }
                }, "AkinAds").start();
            } catch (RuntimeException ignored) { finish("unavailable"); }
        }

        void load(ConsentInformation info) {
            if (!info.canRequestAds()) { finish("unavailable"); return; }
            try {
                RewardedAd.load(home, BuildConfig.UNIT, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
                    @Override public void onAdFailedToLoad(LoadAdError error) {
                        int code = error.getCode();
                        String msg = error.getMessage() == null ? "" : error.getMessage().toLowerCase(java.util.Locale.ROOT);
                        long elapsed = System.currentTimeMillis() - loadStartedAt;
                        boolean likelyBlocked = msg.contains("resolve") || msg.contains("host") || msg.contains("dns") || msg.contains("connect") || msg.contains("blocked") || (code == 2 && elapsed < 2500);
                        finish(likelyBlocked ? "blocked" : code == 3 ? "no-fill" : code == 2 ? "network" : code == 1 ? "ad-config" : "unavailable");
                    }
                    @Override public void onAdLoaded(RewardedAd ad) {
                        if (!active() || showing) return;
                        if (!home.hasWindowFocus() || home.isFinishing() || home.isDestroyed() || !info.canRequestAds()) { finish("unavailable"); return; }
                        showing = true;
                        ui.removeCallbacks(timeout);
                        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                            @Override public void onAdImpression() { if(active()) home.rewardShown93(); }
                            @Override public void onAdFailedToShowFullScreenContent(AdError error) { finish("unavailable"); }
                            @Override public void onAdDismissedFullScreenContent() {
                                if (!active() || dismissed) return;
                                dismissed = true;
                                if (earned) finish(kind);
                                else ui.postDelayed(() -> finish(earned ? kind : "closed"), 1200);
                            }
                        });
                        try {
                            ad.show(home, item -> {
                                if (active() && !earned && item.getAmount() > 0) {
                                    earned = true;
                                    if (dismissed) finish(kind);
                                }
                            });
                        } catch (RuntimeException ignored) { finish("unavailable"); }
                    }
                });
            } catch (RuntimeException ignored) { finish("unavailable"); }
        }
    }
}
