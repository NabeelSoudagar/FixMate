package com.fixmate.demo;
import android.app.*;
import android.content.*;
import android.net.Uri;
import android.webkit.*;
import java.io.*;
public class Main extends Activity {
 WebView web;
 ValueCallback<Uri[]> files;
 GeolocationPermissions.Callback gps;
 String origin;
 public void onCreate(android.os.Bundle state){
  super.onCreate(state);
  web=new WebView(this); setContentView(web);
  web.getSettings().setJavaScriptEnabled(true);
  web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setAllowFileAccess(false);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
    String p=r.getUrl().getPath().substring(1);
    try{
     if(!"fixmate.invalid".equals(r.getUrl().getHost())||p.contains("..")) throw new IOException();
     String mime=p.endsWith(".js")?"application/javascript":p.endsWith(".ttf")?"font/ttf":p.endsWith(".html")?"text/html":java.net.URLConnection.guessContentTypeFromName(p);
     return new WebResourceResponse(mime,"UTF-8",getAssets().open(p));
    }catch(Exception e){return new WebResourceResponse("text/plain","UTF-8",null);}
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
    files=cb; startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType("image/*"),1);return true;
   }
   public void onGeolocationPermissionsShowPrompt(String o,GeolocationPermissions.Callback cb){
    gps=cb;origin=o;requestPermissions(new String[]{"android.permission.ACCESS_COARSE_LOCATION","android.permission.ACCESS_FINE_LOCATION"},2);
   }
  });
  web.loadUrl("https://fixmate.invalid/index.html");
 }
 public void onRequestPermissionsResult(int n,String[] p,int[] g){if(gps!=null)gps.invoke(origin,g.length>0&&g[0]==0,false);}
 protected void onActivityResult(int n,int result,Intent data){if(files!=null){files.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));files=null;}}
}
