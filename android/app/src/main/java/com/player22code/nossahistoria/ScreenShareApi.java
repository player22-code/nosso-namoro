package com.player22code.nossahistoria;

import org.json.JSONObject;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import java.nio.charset.StandardCharsets;

/** Only the public publishable key and one short-lived, call-specific token are used.
 * No account credentials, media frames or private data are written to disk. */
final class ScreenShareApi {
    private static final String URL_STRING="https://xttqhfaapgimaxfendzr.supabase.co/rest/v1/rpc/nh_screen_native";
    private static final String KEY="sb_publishable_S-9cgYjs3tAlrb0_Z21pvg_PhQlr-GI";
    static JSONObject request(String action,String id,String token,JSONObject data) throws Exception {
        JSONObject payload=new JSONObject().put("p_action",action).put("p_share",id).put("p_token",token);
        if(data!=null)payload.put("p_data",data);
        HttpsURLConnection conn=(HttpsURLConnection)new URL(URL_STRING).openConnection();
        try {
            conn.setInstanceFollowRedirects(false);conn.setRequestMethod("POST");
            conn.setConnectTimeout(6500);conn.setReadTimeout(6500);conn.setDoOutput(true);
            conn.setRequestProperty("apikey",KEY);conn.setRequestProperty("Content-Type","application/json");
            conn.setRequestProperty("Accept","application/json");
            byte[] body=payload.toString().getBytes(StandardCharsets.UTF_8);
            conn.setFixedLengthStreamingMode(body.length);
            try(java.io.OutputStream out=conn.getOutputStream()){out.write(body);}
            if(conn.getResponseCode()!=200)throw new IllegalStateException("Sinalização indisponível");
            try(InputStream in=conn.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
                byte[] buf=new byte[4096];int n;
                while((n=in.read(buf))!=-1){out.write(buf,0,n);if(out.size()>200000)throw new IllegalStateException("Resposta inválida");}
                return new JSONObject(new String(out.toByteArray(),StandardCharsets.UTF_8));
            }
        } finally {conn.disconnect();}
    }
    private ScreenShareApi(){}
}
