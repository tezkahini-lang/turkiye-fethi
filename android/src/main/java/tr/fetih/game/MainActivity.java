package tr.fetih.game;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.widget.Toast;
import com.google.android.gms.ads.*;
import com.google.android.gms.ads.rewarded.*;
import com.google.android.ump.*;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView game;
    private ConsentInformation consent;
    private boolean ready, busy, initializing;
    private String active;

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

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        game = new WebView(this);
        setContentView(game);
        game.setOnApplyWindowInsetsListener((view,insets)->{
            view.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets;
        });
        WebSettings settings=game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setTextZoom(100);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setUserAgentString(settings.getUserAgentString()+(BuildConfig.DEBUG?" FetihAdTest/18":" FetihAd/18"));
        game.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){
                if(!r.isForMainFrame())return false;
                Uri u=r.getUrl();
                if("fetih".equals(u.getScheme())&&trusted()){
                    if("offline".equals(u.getHost())){finish();}
                    else if("privacy".equals(u.getHost())){
                        UserMessagingPlatform.showPrivacyOptionsForm(MainActivity.this,e->{
                            if(e!=null)toast("Bu bölgede ek bir izin seçeneği bulunamadı.");
                            initAds();
                        });
                    }else if("reward".equals(u.getHost())){
                        String token=u.getLastPathSegment();
                        if(token!=null && token.matches("[a-f0-9]{64}"))confirm(token);
                    }
                    return true;
                }
                return !u.toString().startsWith(BuildConfig.ORIGIN+"/");
            }
            @Override public void onReceivedError(WebView w,WebResourceRequest r,WebResourceError error){
                if(r.isForMainFrame()&&!isFinishing()&&!isDestroyed())new AlertDialog.Builder(MainActivity.this)
                    .setMessage("Oyun sunucusuna ulaşılamadı. "+BuildConfig.ORIGIN)
                    .setPositiveButton("Tekrar dene",(d,i)->game.loadUrl(BuildConfig.ORIGIN+"/"))
                    .setNegativeButton("Geri dön",(d,i)->finish()).show();
            }
        });
        game.setWebChromeClient(new WebChromeClient());
        connect(game);
        game.loadUrl(BuildConfig.ORIGIN+"/");
        consent=UserMessagingPlatform.getConsentInformation(this);
        MobileAds.setRequestConfiguration(MobileAds.getRequestConfiguration().toBuilder()
            .setAgeRestrictedTreatment(AgeRestrictedTreatment.CHILD)
            .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_G).build());
        consent.requestConsentInfoUpdate(this,new ConsentRequestParameters.Builder().setTagForUnderAgeOfConsent(true).build(),
            ()->UserMessagingPlatform.loadAndShowConsentFormIfRequired(this,e->initAds()),e->initAds());
    }

    protected void connect(WebView view){}
    private boolean trusted(){
        return !isDestroyed() && game.getUrl()!=null && game.getUrl().startsWith(BuildConfig.ORIGIN+"/");
    }
    private void initAds(){
        if(!consent.canRequestAds()||initializing||ready)return;
        initializing=true;
        new Thread(()->MobileAds.initialize(getApplicationContext(),s->runOnUiThread(()->{
            ready=true; initializing=false;
        }))).start();
    }
    private void toast(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
    private void notice(String status){
        if(trusted())game.evaluateJavascript("window.dispatchEvent(new CustomEvent('fetih-ad',{detail:"+JSONObject.quote(status)+"}))",null);
    }
    private void confirm(String token){
        if(busy||!ready||!consent.canRequestAds()){notice("unavailable");return;}
        busy=true;
        new AlertDialog.Builder(this).setTitle(BuildConfig.DEBUG?"Google test reklamı":"Ödüllü reklam")
            .setMessage(BuildConfig.DEBUG?"Test gösterimi envantere ödül eklemez.":"Seçtiğin ödül için reklamı tamamla. Google doğrulamasından sonra ödül hesabına eklenir.")
            .setPositiveButton("İzle",(d,i)->loadAd(token))
            .setNegativeButton("Vazgeç",(d,i)->reset("closed"))
            .setOnCancelListener(d->reset("closed")).show();
    }
    private void reset(String status){busy=false;active=null;notice(status);}
    private void loadAd(String token){
        active=token;
        RewardedAd.load(this,BuildConfig.UNIT,new AdRequest.Builder().build(),new RewardedAdLoadCallback(){
            @Override public void onAdFailedToLoad(LoadAdError error){reset("unavailable");}
            @Override public void onAdLoaded(RewardedAd ad){
                if(!trusted()||!token.equals(active)||!consent.canRequestAds()||!hasWindowFocus()){reset("unavailable");return;}
                ad.setServerSideVerificationOptions(new ServerSideVerificationOptions.Builder().setCustomData(token).build());
                boolean[] earned={false};
                ad.setFullScreenContentCallback(new FullScreenContentCallback(){
                    @Override public void onAdDismissedFullScreenContent(){reset(!earned[0]?"closed":BuildConfig.DEBUG?"test":"pending");}
                    @Override public void onAdFailedToShowFullScreenContent(AdError error){reset("unavailable");}
                });
                ad.show(MainActivity.this,reward->earned[0]=true);
            }
        });
    }
    @Override public void onBackPressed(){if(game.canGoBack())game.goBack();else super.onBackPressed();}
    @Override protected void onDestroy(){active=null;game.destroy();super.onDestroy();}
}
