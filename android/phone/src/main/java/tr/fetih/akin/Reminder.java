package tr.fetih.akin;
import android.app.*;
import android.content.*;
import android.os.Build;

public final class Reminder extends BroadcastReceiver {
    static final String channel="akin19";
    static final String[] sites={"İç kale","Tarla","Kereste","Darphane","Taş ocağı","Konak","Değirmen","Maden","Hisar çiti","Ambar","Pazar"};
    static String message(int event){
        if(event>=140)return "Hünkârım, sefer hazırlığın tamamlandı. Ordunun sana ihtiyacı var.";
        if(event>=138)return "Hünkârım, yeni gemi planın hazır. Donanman seni bekliyor.";
        if(event>=33)return "Hünkârım, liman inşaatın tamamlandı. Donanmanı teftiş et.";
        if(event==32)return "Hünkârım, keşif seferin tamamlandı. Sandıklar seni bekliyor.";
        if(event==1)return "Hünkârım, izciler döndü. Sandığın hazır.";
        if(event==2)return "Hünkârım, İstanbul sizi bekliyor. Yeni günlük görevlerin hazır.";
        if(event==3)return "Hazırlanın Hünkârım! Ordumuz surlara ulaştı, kuşatma başlıyor!";
        if(event==4)return "Hazırlanın Hünkârım! Çok kalabalıklar — kalemizi savunmamız lazım!";
        if(event>=16)return "Hünkârım, asker eğitimi tamamlandı. Birliğin hazır.";
        return event<5?"Hünkârım, inşaat tamamlandı. Kalene dön!":"Hünkârım, "+sites[event-5]+" inşaatı tamamlandı.";
    }
    static void schedule(Context c,int event,long at){
        if(event<0||event>=256)return;
        try {
            AlarmManager am=c.getSystemService(AlarmManager.class);
            NotificationManager nm=c.getSystemService(NotificationManager.class);
            if(am==null)return;
            PendingIntent pi=PendingIntent.getBroadcast(c,event,new Intent(c,Reminder.class).putExtra("event",event),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
            am.cancel(pi);
            if(at>0&&nm!=null)nm.cancel(event);
            if(at>System.currentTimeMillis())am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi);
        } catch (Throwable ignored) {}
    }
    @SuppressWarnings("deprecation")
    @Override public void onReceive(Context c, Intent i){
        try {
            int event=i.getIntExtra("event",-1);
            NotificationManager nm=c.getSystemService(NotificationManager.class);
            if(nm==null||!nm.areNotificationsEnabled()||event<0||event>=33)return;
            if(event==4)schedule(c,4,((System.currentTimeMillis()/10800000L)+1L)*10800000L);
            PendingIntent open=PendingIntent.getActivity(c,event,new Intent(c,Home.class).putExtra("notify_event",event).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
            Notification.Builder b;
            if(Build.VERSION.SDK_INT>=26){
                nm.createNotificationChannel(new NotificationChannel(channel,"Kale ve keşif",NotificationManager.IMPORTANCE_DEFAULT));
                b=new Notification.Builder(c,channel);
            }else{
                b=new Notification.Builder(c);
            }
            nm.notify(event,b.setContentTitle("Türkiye Fethi").setContentText(message(event))
               .setSmallIcon(R.drawable.tower).setContentIntent(open).setAutoCancel(true).build());
        } catch (Throwable ignored) {}
    }
}
