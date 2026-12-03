package io.github.x500334arch.missionboardexam;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.Button;

public class MainActivity extends Activity {
    private static final String HOME = "https://x500334-arch.github.io/mission-board-exam/";
    private static final String TRUSTED_HOST = "x500334-arch.github.io";
    private WebView web;
    private View loading;
    private View offline;
    private ValueCallback<Uri[]> fileCallback;
    private boolean mainFrameFailed = false;
    private static final int FILE_PICKER_REQUEST = 1001;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(16,41,104));
        getWindow().setNavigationBarColor(Color.rgb(16,41,104));
        setContentView(R.layout.activity_main);
        web=findViewById(R.id.web);
        loading=findViewById(R.id.loading);
        offline=findViewById(R.id.offline);
        Button retry=findViewById(R.id.retry);
        retry.setOnClickListener(v->loadHome());
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true); // file chooser works via the Android document provider
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);

        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request){
                Uri uri=request.getUrl();
                if("https".equalsIgnoreCase(uri.getScheme()) &&
                    TRUSTED_HOST.equalsIgnoreCase(uri.getHost()) &&
                    uri.getPath()!=null && uri.getPath().startsWith("/mission-board-exam/"))
                    return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW,uri)); }
                catch(ActivityNotFoundException ignored) { }
                return true;
            }
            @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap favicon) {
                mainFrameFailed = false;
            }
            @Override public void onPageFinished(WebView view,String url) {
                loading.setVisibility(View.GONE);
                // Keep the offline panel visible after a main-frame network failure.
                if(mainFrameFailed){
                    web.setVisibility(View.INVISIBLE);
                    offline.setVisibility(View.VISIBLE);
                }else{
                    offline.setVisibility(View.GONE);
                    web.setVisibility(View.VISIBLE);
                }
            }
            @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError error){
                if(request.isForMainFrame()) {
                    mainFrameFailed = true;
                    loading.setVisibility(View.GONE);
                    web.setVisibility(View.INVISIBLE);
                    offline.setVisibility(View.VISIBLE);
                }
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view,
                   ValueCallback<Uri[]> callback,FileChooserParams params) {
                if(fileCallback!=null)fileCallback.onReceiveValue(null);
                fileCallback=callback;
                Intent intent;
                try{intent=params.createIntent();}
                catch(Exception err){fileCallback=null;callback.onReceiveValue(null);return false;}
                try{startActivityForResult(intent,FILE_PICKER_REQUEST);return true;}
                catch(ActivityNotFoundException err){fileCallback=null;callback.onReceiveValue(null);return false;}
            }
        });
        web.setDownloadListener((url,userAgent,contentDisposition,mimeType,contentLength)->{
            try {startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url))); }
            catch(ActivityNotFoundException ignored) { }
        });
        if(state==null)loadHome();else web.restoreState(state);
    }

    private void loadHome(){
        mainFrameFailed = false;
        offline.setVisibility(View.GONE);
        web.setVisibility(View.INVISIBLE);
        loading.setVisibility(View.VISIBLE);
        web.loadUrl(HOME);
    }
    @Override protected void onActivityResult(int requestCode,int resultCode,Intent data){
        super.onActivityResult(requestCode,resultCode,data);
        if(requestCode==FILE_PICKER_REQUEST && fileCallback!=null){
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode,data));
            fileCallback=null;
        }
    }
    @Override public void onBackPressed(){
        if(web.canGoBack())web.goBack();else super.onBackPressed();
    }
    @Override protected void onSaveInstanceState(Bundle state){
        web.saveState(state);
        super.onSaveInstanceState(state);
    }
    @Override protected void onDestroy(){
        if(fileCallback!=null){fileCallback.onReceiveValue(null);fileCallback=null;}
        web.destroy();
        super.onDestroy();
    }
}
