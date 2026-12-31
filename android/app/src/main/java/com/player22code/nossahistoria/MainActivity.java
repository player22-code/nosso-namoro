package com.player22code.nossahistoria;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import androidx.browser.customtabs.CustomTabsCallback;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.browser.customtabs.CustomTabsSession;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;
import java.util.ArrayList;
import java.util.List;

/** Native launcher: no splash file provider, no WebView and no browser-helper launcher dependency.
 * OAuth, WebRTC and notifications remain in Chrome's verified site session. */
public final class MainActivity extends Activity {
    private static final String HOST="player22-code.github.io";
    private static final String PATH="/nosso-namoro/";
    private static final Uri HOME=Uri.parse("https://"+HOST+PATH+"?mobile=1&app=android");
    private static final String CHROME="com.android.chrome";
    private final Handler handler=new Handler(Looper.getMainLooper());
    private CustomTabsServiceConnection connection;
    private boolean bound, launched, destroying;
    private long generation;
    private Uri target=HOME;
    private String provider;
    private TextView status;
    private Button retry;
    private ProgressBar progress;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(169,62,117));
        getWindow().setNavigationBarColor(Color.rgb(169,62,117));
        buildUi();
        target=safeUri(getIntent());
        startOpening();
    }
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);target=safeUri(intent);
        disconnect();launched=false;startOpening();
    }
    private static Uri safeUri(Intent intent) {
        Uri u=intent==null?null:intent.getData();
        if(u==null || !"https".equalsIgnoreCase(u.getScheme()) || !HOST.equalsIgnoreCase(u.getHost())
            || u.getUserInfo()!=null || (u.getPort()!=-1 && u.getPort()!=443)
            || u.getPath()==null || !u.getPath().startsWith(PATH)) return HOME;
        Uri.Builder b=u.buildUpon();
        if(u.getQueryParameter("mobile")==null)b.appendQueryParameter("mobile","1");
        if(u.getQueryParameter("app")==null)b.appendQueryParameter("app","android");
        return b.build();
    }
    private int dp(float v){return (int)(v*getResources().getDisplayMetrics().density+.5f);}
    private void buildUi() {
        LinearLayout layout=new LinearLayout(this);
        layout.setGravity(Gravity.CENTER);layout.setOrientation(LinearLayout.VERTICAL);
        layout.setBackgroundColor(Color.rgb(255,249,252));layout.setPadding(dp(24),dp(24),dp(24),dp(24));
        TextView title=new TextView(this);title.setText("Nossa História ♡");title.setTextColor(Color.rgb(169,62,117));title.setTextSize(30);title.setGravity(Gravity.CENTER);layout.addView(title);
        progress=new ProgressBar(this);LinearLayout.LayoutParams progressParams=new LinearLayout.LayoutParams(dp(44),dp(44));progressParams.topMargin=dp(24);layout.addView(progress,progressParams);
        status=new TextView(this);status.setGravity(Gravity.CENTER);status.setTextColor(Color.rgb(87,38,63));status.setTextSize(17);LinearLayout.LayoutParams textParams=new LinearLayout.LayoutParams(-1,-2);textParams.topMargin=dp(18);layout.addView(status,textParams);
        retry=new Button(this);retry.setText("Tentar novamente");retry.setOnClickListener(v->{disconnect();launched=false;startOpening();});retry.setVisibility(android.view.View.GONE);layout.addView(retry);
        setContentView(layout);
    }
    private void startOpening() {
        if(destroying||launched)return;
        final long attempt=++generation;
        status.setText("Abrindo a nossa história…");progress.setVisibility(android.view.View.VISIBLE);retry.setVisibility(android.view.View.GONE);
        provider=findProvider();
        if(provider==null){fallback();return;}
        connection=new CustomTabsServiceConnection(){
            @Override public void onCustomTabsServiceConnected(ComponentName name,CustomTabsClient client){
                if(attempt!=generation||launched||destroying)return;
                try{
                    client.warmup(0L);
                    CustomTabsSession session=client.newSession(new CustomTabsCallback(){});
                    if(session==null){fallback();return;}
                    new TrustedWebActivityIntentBuilder(target).build(session).launchTrustedWebActivity(MainActivity.this);
                    opened();
                }catch(RuntimeException|LinkageError e){fallback();}
            }
            @Override public void onServiceDisconnected(ComponentName name){if(attempt==generation&&!launched&&!destroying)fallback();}
        };
        try{
            bound=CustomTabsClient.bindCustomTabsService(this,provider,connection);
            if(!bound){fallback();return;}
            handler.postDelayed(()->{if(attempt==generation&&!launched&&!destroying)fallback();},3500);
        }catch(RuntimeException|LinkageError e){fallback();}
    }
    private String findProvider(){
        try{
            Intent service=new Intent("android.support.customtabs.action.CustomTabsService").setPackage(CHROME);
            if(getPackageManager().resolveService(service,0)!=null)return CHROME;
            String p=CustomTabsClient.getPackageName(this,null);
            return getPackageName().equals(p)?null:p;
        }catch(RuntimeException|LinkageError e){return null;}
    }
    private List<String> browserPackages(){
        List<String> result=new ArrayList<>();
        if(provider!=null&&!getPackageName().equals(provider))result.add(provider);
        Intent query=new Intent(Intent.ACTION_VIEW,Uri.parse("https://example.com/")).addCategory(Intent.CATEGORY_BROWSABLE);
        try{for(ResolveInfo i:getPackageManager().queryIntentActivities(query,PackageManager.MATCH_DEFAULT_ONLY)){
            if(i.activityInfo!=null){String p=i.activityInfo.packageName;if(!getPackageName().equals(p)&&!result.contains(p))result.add(p);}
        }}catch(RuntimeException ignored){}
        return result;
    }
    private void fallback(){
        if(launched||destroying)return;
        generation++;disconnect();
        // Only a real browser can preserve Google sign-in and background Web Push. Never recurse into our own app.
        for(String p:browserPackages()){
            try{
                CustomTabsIntent tab=new CustomTabsIntent.Builder().setShowTitle(false).build();
                tab.intent.setPackage(p);tab.launchUrl(this,target);opened();return;
            }catch(RuntimeException|LinkageError ignored){}
            try{startActivity(new Intent(Intent.ACTION_VIEW,target).addCategory(Intent.CATEGORY_BROWSABLE).setPackage(p));opened();return;}
            catch(RuntimeException ignored){}
        }
        progress.setVisibility(android.view.View.GONE);status.setText("Não foi possível abrir a história. Confira se o Google Chrome está instalado e atualizado.");retry.setVisibility(android.view.View.VISIBLE);
    }
    private void opened(){launched=true;generation++;handler.removeCallbacksAndMessages(null);finish();}
    private void disconnect(){if(bound&&connection!=null){try{unbindService(connection);}catch(RuntimeException ignored){}}bound=false;connection=null;}
    @Override protected void onDestroy(){destroying=true;handler.removeCallbacksAndMessages(null);disconnect();super.onDestroy();}
}
