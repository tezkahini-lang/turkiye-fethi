package tr.fetih.akin;

import android.app.Application;
import com.google.android.gms.games.PlayGamesSdk;

public final class AkinApplication extends Application {
    @Override public void onCreate() {
        super.onCreate();
        try {
            PlayGamesSdk.initialize(this);
        } catch (Throwable ignored) {
            // Keep app launch resilient on devices without Google Play Games Services.
        }
    }
}
