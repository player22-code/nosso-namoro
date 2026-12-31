package com.player22code.nossahistoria;

import android.app.Activity;
import android.content.Intent;
import android.media.projection.MediaProjectionManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Button;
import android.widget.Toast;
import java.util.List;
import java.util.UUID;

/** Receives only the explicit screen-share deep link, never the app login token. */
public final class ScreenShareActivity extends Activity {
    private static final int CAPTURE=195;
    private String id,token;
    private boolean requested,finished;
    private TextView message;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        if(state!=null){finish();return;} // A projection grant cannot be reused after recreation.
        Uri uri=getIntent().getData();
        if(uri==null||!"nhscreen".equals(uri.getScheme())||!"share".equals(uri.getHost())||uri.getUserInfo()!=null||uri.getPort()!=-1){finish();return;}
        List<String> parts=uri.getPathSegments();
        if(parts.size()!=2||!parts.get(1).matches("[0-9a-f]{64}")){finish();return;}
        try{id=UUID.fromString(parts.get(0)).toString();if(!id.equals(parts.get(0)))throw new IllegalArgumentException();}
        catch(IllegalArgumentException e){finish();return;}
        token=parts.get(1);
        // Don't keep the capability in the task's intent when it is no longer needed.
        setIntent(new Intent(this,ScreenShareActivity.class));
        LinearLayout layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);layout.setGravity(Gravity.CENTER);layout.setPadding(40,40,40,40);
        message=new TextView(this);message.setTextSize(19);message.setGravity(Gravity.CENTER);message.setText("Verificando a ligação…");layout.addView(message);
        Button allow=new Button(this);allow.setText("Escolher o que compartilhar");allow.setEnabled(false);layout.addView(allow);
        Button cancel=new Button(this);cancel.setText("Cancelar");cancel.setOnClickListener(v->cancel());layout.addView(cancel);setContentView(layout);
        allow.setOnClickListener(v->{if(requested||finished)return;requested=true;allow.setEnabled(false);
            try {
                MediaProjectionManager manager=(MediaProjectionManager)getSystemService(MEDIA_PROJECTION_SERVICE);
                startActivityForResult(manager.createScreenCaptureIntent(),CAPTURE);
            } catch(RuntimeException e){fail("Não foi possível abrir a captura.");}
        });
        new Thread(()->{
            boolean active=false;try{active=ScreenShareApi.request("check",id,token,null).optBoolean("active");}catch(Exception ignored){}
            final boolean valid=active;
            runOnUiThread(()->{if(isFinishing()||isDestroyed()||finished)return;
                if(!valid){fail("A ligação ou o pedido de compartilhamento expirou.");return;}
                message.setText("Compartilhar tela com seu amor\n\nEscolha a tela inteira ou um aplicativo na autorização do Android. Você poderá parar a qualquer momento.");
                allow.setEnabled(true);
            });
        },"nh-screen-check").start();
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(code!=CAPTURE||finished)return;
        if(result!=RESULT_OK||data==null){cancel();return;}
        try {
            Intent service=new Intent(this,ScreenShareService.class).putExtra("shareId",id).putExtra("shareToken",token).putExtra("projection",data);
            if(Build.VERSION.SDK_INT>=26)startForegroundService(service);else startService(service);
            finished=true;finish();
        } catch(RuntimeException e){fail("Não foi possível iniciar a captura.");}
    }
    private void cancel(){
        if(finished)return;finished=true;
        final String localId=id,localToken=token;
        if(localId!=null&&localToken!=null)new Thread(()->{try{ScreenShareApi.request("stop",localId,localToken,null);}catch(Exception ignored){}},"nh-screen-cancel").start();
        finish();
    }
    private void fail(String text){Toast.makeText(this,text,Toast.LENGTH_LONG).show();cancel();}
    @Override public void onBackPressed(){cancel();}
}
