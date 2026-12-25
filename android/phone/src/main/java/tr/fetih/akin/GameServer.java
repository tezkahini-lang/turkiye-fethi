package tr.fetih.akin;
import android.webkit.WebView;
import org.json.JSONObject;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import javax.net.ssl.HttpsURLConnection;
import java.net.URL;
import java.io.*;
import java.nio.charset.StandardCharsets;

final class GameServer {
    private static final String BASE = "https://turkiye-fethi-cloud.turkiye-fethi-api.workers.dev";
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private final Home host;
    private final WebView game;
    GameServer(Home owner, WebView view){host=owner;game=view;}
    void close(){worker.shutdownNow();}
    void request(int id,String body){
        if(body==null||body.length()>105000||id<=0||worker.isShutdown())return;
        worker.execute(()->{
            HttpsURLConnection connection=null;
            String result="{\"error\":\"Bağlantı kurulamadı.\"}";
            try{
                boolean isRankings=false;
                String rankQuery="";
                try{
                    JSONObject reqJson=new JSONObject(body);
                    isRankings="rankings".equals(reqJson.optString("op"));
                    if(isRankings){
                        String uid=reqJson.optString("uid","").trim();
                        if(uid.matches("^[a-fA-F0-9]{16}$"))rankQuery="?uid="+uid;
                    }
                }catch(Exception ignored){}
                URL targetUrl=new URL(isRankings?(BASE+"/api/akin/rankings"+rankQuery):(BASE+"/api/akin"));
                connection=(HttpsURLConnection)targetUrl.openConnection();
                connection.setConnectTimeout(6500);
                connection.setReadTimeout(9500);
                connection.setInstanceFollowRedirects(false);
                connection.setRequestProperty("X-Akin","22");
                connection.setRequestProperty("Accept","application/json");
                if(isRankings){
                    connection.setRequestMethod("GET");
                }else{
                    connection.setRequestMethod("POST");
                    connection.setDoOutput(true);
                    connection.setRequestProperty("Content-Type","application/json");
                    try(OutputStream out=connection.getOutputStream()){out.write(body.getBytes(StandardCharsets.UTF_8));}
                }
                int status=connection.getResponseCode();
                try(InputStream in=status<400?connection.getInputStream():connection.getErrorStream()){
                    if(in!=null){
                        ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                        byte[] buffer=new byte[4096];int n;
                        while((n=in.read(buffer))!=-1){
                            if(bytes.size()+n>300000)throw new IOException();
                            bytes.write(buffer,0,n);
                        }
                        JSONObject json=new JSONObject(bytes.toString("UTF-8"));
                        json.put("_status",status);result=json.toString();
                    }
                }
            }catch(Exception ignored){}finally{if(connection!=null)connection.disconnect();}
            String response=JSONObject.quote(result);
            host.runOnUiThread(()->{if(host.trustedGame())game.evaluateJavascript("window.akinAnswer?.("+id+","+response+")",null);});
        });
    }
}
