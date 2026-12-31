package com.player22code.nossahistoria;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.projection.MediaProjection;
import android.os.Build;
import android.os.IBinder;
import android.util.DisplayMetrics;
import android.widget.Toast;
import org.json.JSONObject;
import org.webrtc.*;
import java.util.Arrays;
import java.util.Collections;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/** MediaProjection -> WebRTC, no recording and no transfer of captured frames to Supabase.
 * The browser's original audio/video peer is independent of this foreground service. */
public final class ScreenShareService extends Service {
    private static final String CHANNEL="nh_screen_share";
    private static final int NOTIFICATION=19501;
    private static final String STOP="com.player22code.nossahistoria.STOP_SHARE";
    private final ScheduledExecutorService worker=Executors.newSingleThreadScheduledExecutor();
    private volatile boolean stopping,started;
    private String id,token;
    private long initiated,lastSuccess,disconnectedAt;
    private boolean offerSent,answerApplied,localSet;
    private int lastWidth,lastHeight;
    private PeerConnectionFactory factory;
    private PeerConnection peer;
    private EglBase egl;
    private SurfaceTextureHelper texture;
    private ScreenCapturerAndroid capturer;
    private VideoSource source;
    private volatile VideoTrack track;
    @Override public IBinder onBind(Intent intent){return null;}
    @Override public int onStartCommand(Intent intent,int flags,int startId){
        if(intent==null){stopSelf();return START_NOT_STICKY;}
        if(STOP.equals(intent.getAction())){requestStop(null);return START_NOT_STICKY;}
        if(started){return START_NOT_STICKY;}
        id=intent.getStringExtra("shareId");token=intent.getStringExtra("shareToken");
        Intent permission=Build.VERSION.SDK_INT>=33?intent.getParcelableExtra("projection",Intent.class):intent.getParcelableExtra("projection");
        if(id==null||token==null||permission==null||!token.matches("[0-9a-f]{64}")){stopSelf();return START_NOT_STICKY;}
        try{
            if(Build.VERSION.SDK_INT>=29)startForeground(NOTIFICATION,notification(),ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
            else startForeground(NOTIFICATION,notification());
        }catch(RuntimeException e){stopSelf();return START_NOT_STICKY;}
        started=true;initiated=lastSuccess=System.currentTimeMillis();
        submit(()->initialize(permission));
        return START_NOT_STICKY;
    }
    private Notification notification(){
        NotificationManager nm=(NotificationManager)getSystemService(NOTIFICATION_SERVICE);
        if(Build.VERSION.SDK_INT>=26)nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Compartilhamento de tela",NotificationManager.IMPORTANCE_LOW));
        PendingIntent stop=PendingIntent.getService(this,195,new Intent(this,ScreenShareService.class).setAction(STOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
        return b.setSmallIcon(android.R.drawable.ic_menu_view).setContentTitle("Nossa História · Compartilhando tela")
            .setContentText("Sua tela está sendo transmitida na ligação.").setOngoing(true).setOnlyAlertOnce(true)
            .setVisibility(Notification.VISIBILITY_PRIVATE).addAction(android.R.drawable.ic_menu_close_clear_cancel,"Parar",stop).build();
    }
    private void submit(Runnable job){if(!stopping&&!worker.isShutdown())try{worker.execute(()->{if(!stopping)job.run();});}catch(RuntimeException ignored){}}
    private void initialize(Intent permission){
        try{
            if(!ScreenShareApi.request("claim",id,token,null).optBoolean("active")){requestStop("Pedido expirado. Volte à ligação.");return;}
            lastSuccess=System.currentTimeMillis();
            if(stopping)return;
            PeerConnectionFactory.initialize(PeerConnectionFactory.InitializationOptions.builder(getApplicationContext()).createInitializationOptions());
            egl=EglBase.create();
            factory=PeerConnectionFactory.builder()
                .setVideoEncoderFactory(new DefaultVideoEncoderFactory(egl.getEglBaseContext(),true,true))
                .setVideoDecoderFactory(new DefaultVideoDecoderFactory(egl.getEglBaseContext())).createPeerConnectionFactory();
            PeerConnection.RTCConfiguration config=new PeerConnection.RTCConfiguration(Arrays.asList(
                PeerConnection.IceServer.builder("stun:stun.l.google.com:19302").createIceServer(),
                PeerConnection.IceServer.builder("stun:stun1.l.google.com:19302").createIceServer()));
            config.sdpSemantics=PeerConnection.SdpSemantics.UNIFIED_PLAN;
            peer=factory.createPeerConnection(config,new PeerConnection.Observer(){
                @Override public void onSignalingChange(PeerConnection.SignalingState s){}
                @Override public void onIceConnectionChange(PeerConnection.IceConnectionState s){submit(()->iceState(s));}
                @Override public void onIceConnectionReceivingChange(boolean b){}
                @Override public void onIceGatheringChange(PeerConnection.IceGatheringState s){if(s==PeerConnection.IceGatheringState.COMPLETE)submit(()->publishOffer());}
                @Override public void onIceCandidate(IceCandidate c){}
                @Override public void onIceCandidatesRemoved(IceCandidate[] c){}
                @Override public void onAddStream(MediaStream s){}
                @Override public void onRemoveStream(MediaStream s){}
                @Override public void onDataChannel(DataChannel c){}
                @Override public void onRenegotiationNeeded(){}
            });
            if(peer==null)throw new IllegalStateException("WebRTC indisponível");
            texture=SurfaceTextureHelper.create("NH-Screen-Capture",egl.getEglBaseContext());
            source=factory.createVideoSource(true);
            capturer=new ScreenCapturerAndroid(permission,new MediaProjection.Callback(){
                @Override public void onStop(){requestStop(null);}
                @Override public void onCapturedContentResize(int width,int height){submit(()->resize(width,height));}
            });
            capturer.initialize(texture,getApplicationContext(),source.getCapturerObserver());
            DisplayMetrics m=getResources().getDisplayMetrics();
            int[] size=scaled(m.widthPixels,m.heightPixels);lastWidth=size[0];lastHeight=size[1];
            capturer.startCapture(lastWidth,lastHeight,15);
            source.adaptOutputFormat(lastWidth,lastHeight,15);
            if(stopping)return;
            track=factory.createVideoTrack("nh-screen-video",source);
            track.setEnabled(true);peer.addTrack(track,Collections.singletonList("nh-screen"));
            peer.createOffer(new SdpAdapter(){
                @Override public void onCreateSuccess(SessionDescription s){submit(()->setOffer(s));}
                @Override public void onCreateFailure(String e){requestStop("Não foi possível conectar a tela.");}
            },new MediaConstraints());
            worker.scheduleWithFixedDelay(()->{if(!stopping)poll();},1,2,TimeUnit.SECONDS);
        }catch(Exception|LinkageError e){requestStop("Não foi possível iniciar o compartilhamento.");}
    }
    private static int[] scaled(int w,int h){
        if(w<2||h<2)return new int[]{720,1280};
        double scale=Math.min(1.0,Math.min(720.0/Math.min(w,h),1280.0/Math.max(w,h)));
        return new int[]{Math.max(2,((int)(w*scale))&~1),Math.max(2,((int)(h*scale))&~1)};
    }
    private void resize(int w,int h){
        if(capturer==null||source==null||w<2||h<2)return;
        int[] size=scaled(w,h);if(size[0]==lastWidth&&size[1]==lastHeight)return;
        try{capturer.changeCaptureFormat(size[0],size[1],15);source.adaptOutputFormat(size[0],size[1],15);lastWidth=size[0];lastHeight=size[1];}
        catch(RuntimeException e){requestStop("A tela mudou e a captura foi encerrada.");}
    }
    private void setOffer(SessionDescription s){
        if(peer==null)return;
        peer.setLocalDescription(new SdpAdapter(){
            @Override public void onSetSuccess(){submit(()->{localSet=true;if(peer!=null&&peer.iceGatheringState()==PeerConnection.IceGatheringState.COMPLETE)publishOffer();else worker.schedule(()->{if(!stopping)publishOffer();},7,TimeUnit.SECONDS);});}
            @Override public void onSetFailure(String e){requestStop("Não foi possível preparar a tela.");}
        },s);
    }
    private void publishOffer(){
        if(stopping||offerSent||!localSet||peer==null)return;
        SessionDescription s=peer.getLocalDescription();if(s==null)return;
        try{
            JSONObject data=new JSONObject().put("type","offer").put("sdp",s.description);
            if(!ScreenShareApi.request("offer",id,token,data).optBoolean("active")){requestStop(null);return;}
            offerSent=true;lastSuccess=System.currentTimeMillis();
        }catch(Exception e){requestStop("Não foi possível enviar a tela.");}
    }
    private void poll(){
        try{
            JSONObject state=ScreenShareApi.request("poll",id,token,null);
            if(!state.optBoolean("active")){requestStop(null);return;}
            lastSuccess=System.currentTimeMillis();
            JSONObject response=state.optJSONObject("answer");
            if(response!=null&&!answerApplied&&offerSent&&peer!=null&&"answer".equals(response.optString("type"))){
                answerApplied=true;
                peer.setRemoteDescription(new SdpAdapter(){@Override public void onSetFailure(String e){requestStop("Não foi possível conectar a tela.");}},new SessionDescription(SessionDescription.Type.ANSWER,response.getString("sdp")));
            }
            long now=System.currentTimeMillis();
            if(peer!=null&&now-initiated>50000&&peer.iceConnectionState()!=PeerConnection.IceConnectionState.CONNECTED&&peer.iceConnectionState()!=PeerConnection.IceConnectionState.COMPLETED){requestStop("A tela não conectou à outra pessoa.");return;}
            if(disconnectedAt!=0&&now-disconnectedAt>15000)requestStop("Compartilhamento desconectado.");
        }catch(Exception e){if(System.currentTimeMillis()-lastSuccess>15000)requestStop("Conexão de compartilhamento perdida.");}
    }
    private void iceState(PeerConnection.IceConnectionState s){
        if(s==PeerConnection.IceConnectionState.CONNECTED||s==PeerConnection.IceConnectionState.COMPLETED)disconnectedAt=0;
        else if(s==PeerConnection.IceConnectionState.DISCONNECTED)disconnectedAt=System.currentTimeMillis();
        else if(s==PeerConnection.IceConnectionState.FAILED)requestStop("A tela não conectou nesta rede.");
    }
    private synchronized void requestStop(String message){
        if(stopping)return;stopping=true;
        try{if(track!=null)track.setEnabled(false);}catch(RuntimeException ignored){}
        // The capture stops before the optional network notification.
        try{worker.execute(()->{release();try{if(id!=null&&token!=null)ScreenShareApi.request("stop",id,token,null);}catch(Exception ignored){}finally{worker.shutdown();stopForeground(true);stopSelf();if(message!=null)new android.os.Handler(getMainLooper()).post(()->Toast.makeText(getApplicationContext(),message,Toast.LENGTH_LONG).show());}});}
        catch(RuntimeException e){stopForeground(true);stopSelf();}
    }
    private void release(){
        try{if(capturer!=null)capturer.stopCapture();}catch(Exception ignored){}
        try{if(capturer!=null)capturer.dispose();}catch(Exception ignored){}
        try{if(peer!=null)peer.dispose();}catch(Exception ignored){}
        try{if(track!=null)track.dispose();}catch(Exception ignored){}
        try{if(source!=null)source.dispose();}catch(Exception ignored){}
        try{if(texture!=null)texture.dispose();}catch(Exception ignored){}
        try{if(factory!=null)factory.dispose();}catch(Exception ignored){}
        try{if(egl!=null)egl.release();}catch(Exception ignored){}
        capturer=null;peer=null;track=null;source=null;texture=null;factory=null;egl=null;
    }
    @Override public void onDestroy(){requestStop(null);super.onDestroy();}
    private static class SdpAdapter implements SdpObserver{
        @Override public void onCreateSuccess(SessionDescription s){}
        @Override public void onSetSuccess(){}
        @Override public void onCreateFailure(String e){}
        @Override public void onSetFailure(String e){}
    }
}
