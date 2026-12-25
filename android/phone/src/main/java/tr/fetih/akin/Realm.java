package tr.fetih.akin;

import android.content.Intent;
import android.webkit.WebView;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.util.Collections;

public final class Realm extends tr.fetih.game.MainActivity {
    @Override protected void connect(WebView view){
        if(!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))return;
        WebViewCompat.addWebMessageListener(view,"AkinSync",Collections.singleton(BuildConfig.ORIGIN),
            (web,message,origin,main,reply)->{
                if(!main||!BuildConfig.ORIGIN.equals(origin.toString().replaceFirst("/$","")))return;
                String value=message.getData();
                if(value==null||value.length()>48008)return;
                if(value.equals("read"))reply.postMessage(getIntent().getStringExtra("save"));
                else if(value.startsWith("restore:")){
                    setResult(RESULT_OK,new Intent().putExtra("save",value.substring(8)));
                    finish();
                }
            });
    }
}

