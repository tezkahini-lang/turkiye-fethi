package tr.fetih.akin;
import android.app.*;
import android.content.Context;
import android.content.res.Configuration;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.content.pm.PackageManager;
import android.content.res.AssetFileDescriptor;
import android.net.Uri;
import android.widget.TextView;
import androidx.webkit.WebViewAssetLoader;
import java.io.ByteArrayInputStream;
import java.io.FileInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

public final class Home extends Activity {
    private WebView game;
    private GameServer server;
    private PlayAccount playAccount;
    private BillingBridge billing;
    private volatile int pendingNotifyEvent = -1;
    private volatile int safeTop, safeRight, safeBottom, safeLeft;
    private static final String URL="https://appassets.androidplatform.net/assets/index.html";

    @Override protected void attachBaseContext(Context newBase) {
        try {
            Configuration cfg = new Configuration(newBase.getResources().getConfiguration());
            if (cfg.fontScale != 1.0f) {
                cfg.fontScale = 1.0f;
                super.attachBaseContext(newBase.createConfigurationContext(cfg));
                return;
            }
        } catch (Throwable ignored) {}
        super.attachBaseContext(newBase);
    }

    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);
        playAccount=new PlayAccount(this);
        billing=new BillingBridge(this);
        if (getIntent() != null) pendingNotifyEvent = getIntent().getIntExtra("notify_event", -1);
        if (Build.VERSION.SDK_INT >= 28) {
            try {
                WindowManager.LayoutParams lp = getWindow().getAttributes();
                lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                getWindow().setAttributes(lp);
            } catch (Throwable ignored) {}
        }
        mountWebView();
        enterImmersive();
    }

    private String safeInsetsJson() {
        return "{\"top\":"+safeTop+",\"right\":"+safeRight+",\"bottom\":"+safeBottom+",\"left\":"+safeLeft+"}";
    }

    private void pushSafeInsets() {
        if (game != null && trustedGame()) {
            game.evaluateJavascript("window.applyNativeInsets?.(" + safeInsetsJson() + ")", null);
        }
    }

    @SuppressWarnings("deprecation")
    private void updateInsets(WindowInsets insets) {
        try {
            float density = Math.max(1f, getResources().getDisplayMetrics().density);
            int topPx = 0, rightPx = 0, bottomPx = 0, leftPx = 0;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets cut = insets.getInsetsIgnoringVisibility(WindowInsets.Type.displayCutout());
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.navigationBars() | WindowInsets.Type.statusBars());
                topPx = Math.max(cut.top, bars.top);
                rightPx = Math.max(cut.right, bars.right);
                bottomPx = Math.max(cut.bottom, bars.bottom);
                leftPx = Math.max(cut.left, bars.left);
            } else {
                topPx = insets.getSystemWindowInsetTop();
                rightPx = insets.getSystemWindowInsetRight();
                bottomPx = insets.getSystemWindowInsetBottom();
                leftPx = insets.getSystemWindowInsetLeft();
                if (Build.VERSION.SDK_INT >= 28) {
                    DisplayCutout cut = insets.getDisplayCutout();
                    if (cut != null) {
                        topPx = Math.max(topPx, cut.getSafeInsetTop());
                        rightPx = Math.max(rightPx, cut.getSafeInsetRight());
                        bottomPx = Math.max(bottomPx, cut.getSafeInsetBottom());
                        leftPx = Math.max(leftPx, cut.getSafeInsetLeft());
                    }
                }
            }
            int nt = Math.round(topPx / density);
            int nr = Math.round(rightPx / density);
            int nb = Math.round(bottomPx / density);
            int nl = Math.round(leftPx / density);
            if (nt != safeTop || nr != safeRight || nb != safeBottom || nl != safeLeft) {
                safeTop = nt; safeRight = nr; safeBottom = nb; safeLeft = nl;
                pushSafeInsets();
            }
        } catch (Throwable ignored) {}
    }

    private WebResourceResponse serveMp4Asset(WebResourceRequest request) {
        try {
            Uri uri = request.getUrl();
            if (uri == null || !"appassets.androidplatform.net".equals(uri.getHost())) return null;
            String path = uri.getPath();
            if (path == null || !path.startsWith("/assets/") || !path.endsWith(".mp4")) return null;
            String rel = path.substring("/assets/".length());
            if (rel.contains("..") || !rel.matches("[A-Za-z0-9._/-]+\\.mp4")) return null;
            AssetFileDescriptor afd = getAssets().openFd(rel);
            long total = afd.getLength();
            if (total <= 0) {
                afd.close();
                return null;
            }
            String range = null;
            Map<String, String> reqHeaders = request.getRequestHeaders();
            if (reqHeaders != null) {
                range = reqHeaders.get("Range");
                if (range == null) range = reqHeaders.get("range");
            }
            long start = 0;
            long end = total - 1;
            boolean partial = false;
            if (range != null && range.startsWith("bytes=")) {
                String spec = range.substring(6).trim();
                int comma = spec.indexOf(',');
                if (comma >= 0) spec = spec.substring(0, comma).trim();
                int dash = spec.indexOf('-');
                if (dash >= 0) {
                    String sPart = spec.substring(0, dash).trim();
                    String ePart = spec.substring(dash + 1).trim();
                    if (!sPart.isEmpty()) {
                        start = Long.parseLong(sPart);
                        if (!ePart.isEmpty()) end = Long.parseLong(ePart);
                    } else if (!ePart.isEmpty()) {
                        long suffix = Long.parseLong(ePart);
                        start = Math.max(0, total - suffix);
                    }
                    if (end >= total) end = total - 1;
                    if (start < 0 || start > end) {
                        afd.close();
                        Map<String, String> errHeaders = new HashMap<>();
                        errHeaders.put("Content-Range", "bytes */" + total);
                        return new WebResourceResponse("video/mp4", null, 416, "Range Not Satisfiable", errHeaders, new ByteArrayInputStream(new byte[0]));
                    }
                    partial = true;
                }
            }
            long length = end - start + 1;
            FileInputStream fis = afd.createInputStream();
            long skipped = 0;
            while (skipped < start) {
                long n = fis.skip(start - skipped);
                if (n <= 0) {
                    if (fis.read() == -1) break;
                    skipped++;
                } else {
                    skipped += n;
                }
            }
            InputStream body = new BoundedInputStream(fis, length);
            Map<String, String> headers = new HashMap<>();
            headers.put("Accept-Ranges", "bytes");
            headers.put("Content-Length", String.valueOf(length));
            if (partial) {
                headers.put("Content-Range", "bytes " + start + "-" + end + "/" + total);
                return new WebResourceResponse("video/mp4", null, 206, "Partial Content", headers, body);
            }
            return new WebResourceResponse("video/mp4", null, 200, "OK", headers, body);
        } catch (Throwable ignored) {
            return null;
        }
    }

    private static final class BoundedInputStream extends FilterInputStream {
        private long remaining;
        BoundedInputStream(InputStream in, long maxBytes) {
            super(in);
            this.remaining = maxBytes;
        }
        @Override public int read() throws IOException {
            if (remaining <= 0) return -1;
            int b = super.read();
            if (b >= 0) remaining--;
            return b;
        }
        @Override public int read(byte[] b, int off, int len) throws IOException {
            if (remaining <= 0) return -1;
            int toRead = (int) Math.min(len, remaining);
            int n = super.read(b, off, toRead);
            if (n > 0) remaining -= n;
            return n;
        }
    }

    private void mountWebView(){
        try {
            if(game!=null){
                try{game.destroy();}catch(Throwable ignored){}
            }
            game=new WebView(this);
            server=new GameServer(this,game);
            game.setBackgroundColor(0xff071a21);
            game.setOnApplyWindowInsetsListener((view, insets) -> {
                updateInsets(insets);
                return insets;
            });
            setContentView(game);
            WebSettings s=game.getSettings();
            s.setJavaScriptEnabled(true);
            s.setDomStorageEnabled(true);
            s.setMediaPlaybackRequiresUserGesture(false);
            s.setUseWideViewPort(true);
            s.setLoadWithOverviewMode(true);
            s.setTextZoom(100);
            s.setSupportZoom(false);
            s.setBuiltInZoomControls(false);
            s.setDisplayZoomControls(false);
            s.setAllowFileAccess(false);
            s.setAllowContentAccess(false);
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            final WebViewAssetLoader assets=new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
            game.setWebChromeClient(new WebChromeClient());
            game.setWebViewClient(new WebViewClient(){
                @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest request){
                    WebResourceResponse mp4=serveMp4Asset(request);
                    if(mp4!=null)return mp4;
                    WebResourceResponse response=assets.shouldInterceptRequest(request.getUrl());
                    return response!=null?response:new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
                }
                @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest request){return !URL.equals(request.getUrl().toString());}
                @Override public void onPageFinished(WebView view, String url){
                    super.onPageFinished(view, url);
                    pushSafeInsets();
                    flushNotifyEvent();
                }
                @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail){
                    // Recover cleanly if low-RAM MIUI/HyperOS terminates the WebView renderer.
                    runOnUiThread(() -> { if(!isFinishing() && !isDestroyed()) mountWebView(); });
                    return true;
                }
            });
            game.addJavascriptInterface(new Bells(),"Akin");
            game.loadUrl(URL);
            game.requestApplyInsets();
        } catch (Throwable err) {
            TextView fallback=new TextView(this);
            fallback.setBackgroundColor(0xff071a21);
            fallback.setTextColor(0xffffe4a0);
            fallback.setPadding(48,48,48,48);
            fallback.setText("Türkiye Fethi başlatılırken Android WebView hatası oluştu. Lütfen Google Play'den Android System WebView güncellemesini yapıp tekrar deneyin.\n\nDetay: "+err.getClass().getSimpleName());
            setContentView(fallback);
        }
    }
    @Override protected void onActivityResult(int request,int result,android.content.Intent data){
        super.onActivityResult(request,result,data);
        if(request==20&&result==RESULT_OK&&data!=null&&game!=null){
            String save=data.getStringExtra("save");
            if(save!=null) game.evaluateJavascript("window.restoreAkin?.("+org.json.JSONObject.quote(save)+")",null);
        }
    }
    private final SoloRewards rewards = new SoloRewards(this);
    private boolean resumed;
    private String pendingResult;
    boolean trustedGame() {
        return !isFinishing() && !isDestroyed() && game != null && URL.equals(game.getUrl());
    }
    void rewardShown93() {
        if (trustedGame()) game.evaluateJavascript("window.dispatchEvent(new Event('akin-video-shown'))", null);
    }
    void adResult(String result) {
        if (!trustedGame()) return;
        if (!resumed) { pendingResult = result; return; }
        pendingResult = null;
        game.evaluateJavascript("window.dispatchEvent(new CustomEvent('akin-reward',{detail:"
            + org.json.JSONObject.quote(result) + "}))", null);
    }
    void purchaseResult(String json) {
        if (trustedGame()) {
            game.evaluateJavascript("window.dispatchEvent(new CustomEvent('akin-purchase',{detail:"
                + org.json.JSONObject.quote(json) + "}))", null);
        }
    }
    void storePricesResult(String json) {
        if(trustedGame())game.evaluateJavascript("window.dispatchEvent(new CustomEvent('akin-purchase-prices',{detail:"+org.json.JSONObject.quote(json)+"}))",null);
    }
    private void flushNotifyEvent() {
        int ev = pendingNotifyEvent;
        if (ev >= 0 && trustedGame()) {
            pendingNotifyEvent = -1;
            game.evaluateJavascript("window.dispatchEvent(new CustomEvent('akin-notify-open',{detail:" + ev + "}))", null);
        }
    }
    @Override protected void onNewIntent(android.content.Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (intent != null) {
            pendingNotifyEvent = intent.getIntExtra("notify_event", -1);
            flushNotifyEvent();
        }
    }
    public final class Bells {
        @JavascriptInterface public String safeInsets(){return safeInsetsJson();}
        @JavascriptInterface public void buyProduct(String sku){runOnUiThread(()->{if(billing!=null&&trustedGame())billing.buy(sku);});}
        @JavascriptInterface public void restorePurchases(){runOnUiThread(()->{if(billing!=null&&trustedGame())billing.restore();});}
        @JavascriptInterface public void checkPurchases(){runOnUiThread(()->{if(billing!=null&&trustedGame())billing.check();});}
        @JavascriptInterface public String purchaseStatus(){return billing==null?"":billing.snapshot();}
        @JavascriptInterface public String storePrices(){return billing==null?"{}":billing.priceSnapshot();}
        @JavascriptInterface public void loadStorePrices(){runOnUiThread(()->{if(billing!=null&&trustedGame())billing.loadPrices();});}
        @JavascriptInterface public void setNoAds(boolean value){rewards.setNoAds(value);}
        @JavascriptInterface public void showInterstitial(){runOnUiThread(rewards::showInterstitial);}
        @JavascriptInterface public String playGamesStatus(){return playAccount.snapshot();}
        @JavascriptInterface public void playGamesSignIn(){runOnUiThread(()->{if(trustedGame())playAccount.check(true);});}
        @JavascriptInterface public void playGamesCheck(){runOnUiThread(()->{if(trustedGame())playAccount.check(false);});}
        @JavascriptInterface public void gameRequest(int id,String body){if(server!=null)server.request(id,body);}
        @JavascriptInterface public void copyKey(String key){
            if(key==null||!key.matches("[a-f0-9]{6}(-[a-f0-9]{6}){7}"))return;
            runOnUiThread(()->{
                if(!trustedGame())return;
                android.content.ClipData clip=android.content.ClipData.newPlainText("Akın",key);
                if(Build.VERSION.SDK_INT>=33){
                    PersistableBundle info=new PersistableBundle();
                    info.putBoolean(android.content.ClipDescription.EXTRA_IS_SENSITIVE,true);
                    clip.getDescription().setExtras(info);
                }
                android.content.ClipboardManager cm=getSystemService(android.content.ClipboardManager.class);
                if(cm!=null)cm.setPrimaryClip(clip);
            });
        }
        private static final String PLAY="https://comforting-florentine-d5a583.netlify.app/";
        @JavascriptInterface public void shareFriend(String code){
            if(code==null||!code.matches("HAN-[A-F0-9]{12}"))return;
            runOnUiThread(()->{
                if(!trustedGame())return;
                android.content.Intent out=new android.content.Intent(android.content.Intent.ACTION_SEND);
                out.setType("text/plain").putExtra(android.content.Intent.EXTRA_TEXT,"Türkiye Fethi · Akın\nDavet kodum "+code+"\nDivan üzerinden kodu onayla, ikimiz de 2 sandık ve 100’er malzeme kazanalım.\n"+PLAY+"?davet="+code);
                startActivity(android.content.Intent.createChooser(out,"Arkadaşını davet et"));
            });
        }
        @JavascriptInterface public void shareGame(){ shareInvite(""); }
        @JavascriptInterface public void shareInvite(String team){
            runOnUiThread(()->{
                if(!trustedGame())return;
                android.content.Intent out=new android.content.Intent(android.content.Intent.ACTION_SEND);
                out.setType("text/plain").putExtra(android.content.Intent.EXTRA_TEXT,"Türkiye Fethi · Akın "+PLAY+(team!=null&&team.matches("[a-f0-9]{8}")?"?ittifak="+team:""));
                startActivity(android.content.Intent.createChooser(out,"Oyunu paylaş"));
            });
        }
        @JavascriptInterface public boolean testAds(){return BuildConfig.TEST_ADS;}
        @JavascriptInterface public void reward(String kind){runOnUiThread(()->rewards.request(kind));}
        @JavascriptInterface public void privacy(){runOnUiThread(()->rewards.request("privacy"));}
        @JavascriptInterface public String origin(){return BuildConfig.ORIGIN;}
        @JavascriptInterface public void online(String save){
            if(save==null||save.length()>48000)return;
            runOnUiThread(()->startActivityForResult(new android.content.Intent(Home.this,Realm.class).putExtra("save",save),20));
        }
        @JavascriptInterface public void optIn(){
            runOnUiThread(()->{
                if(Build.VERSION.SDK_INT>=33&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},19);
                else reportPermission();
            });
        }
        @JavascriptInterface public void remind(int event,long at){Reminder.schedule(Home.this,event,at);}
        @JavascriptInterface public boolean allows(){
            NotificationManager nm=getSystemService(NotificationManager.class);
            return nm!=null&&nm.areNotificationsEnabled();
        }
    }
    private void reportPermission(){
        if(game!=null)game.evaluateJavascript("window.dispatchEvent(new Event('bell-permission'))",null);
    }
    @Override public void onRequestPermissionsResult(int code,String[] names,int[] decisions){
        super.onRequestPermissionsResult(code,names,decisions);
        if(code==19)reportPermission();
    }
    @SuppressWarnings("deprecation")
    private void enterImmersive(){
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                getWindow().setDecorFitsSystemWindows(false);
                WindowInsetsController ctrl = getWindow().getInsetsController();
                if (ctrl != null) {
                    ctrl.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                    ctrl.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                }
            } else {
                getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                );
            }
        } catch (Throwable ignored) {}
    }
    @Override public void onConfigurationChanged(android.content.res.Configuration newConfig){
        super.onConfigurationChanged(newConfig);
        enterImmersive();
        if(game!=null){
            game.requestApplyInsets();
            pushSafeInsets();
            game.evaluateJavascript("window.dispatchEvent(new Event('resize'))",null);
        }
    }
    @Override public void onWindowFocusChanged(boolean hasFocus){super.onWindowFocusChanged(hasFocus);if(hasFocus){enterImmersive();if(game!=null)game.requestApplyInsets();}}
    @Override public void onPause(){resumed=false;if(game!=null){game.onPause();game.pauseTimers();}super.onPause();}
    void playAccountResult(String value){
        if(trustedGame())game.evaluateJavascript("window.dispatchEvent(new CustomEvent('akin-play-games',{detail:"+org.json.JSONObject.quote(value)+"}))",null);
    }
    @Override public void onResume(){super.onResume();enterImmersive();if(game!=null){game.resumeTimers();game.onResume();game.requestApplyInsets();pushSafeInsets();}resumed=true;if(pendingResult!=null)adResult(pendingResult);}
    @Override public void onDestroy(){if(billing!=null)billing.close();if(playAccount!=null)playAccount.close();if(server!=null)server.close();rewards.destroy();if(game!=null)game.destroy();super.onDestroy();}
}
