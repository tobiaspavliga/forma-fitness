package sk.nexus.fitness;

import android.content.Intent;
import android.nfc.NfcAdapter;
import android.os.Bundle;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import org.json.JSONObject;

/* NFC nálepka NEXUS pri turnikete: Android otvorí appku (intent NDEF_DISCOVERED v AndroidManifest.xml)
   a odkaz z nálepky pošleme do webovej časti ako udalosť "nexusNfc" – spracuje ju src/vstup.js
   (overenie na serveri, otvorenie turniketu). */
public class MainActivity extends BridgeActivity {
    private String cakajuci = null; // odkaz, ktorý prišiel skôr, než sa stránka načítala
    private boolean nacitane = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        cakajuci = odkaz(getIntent());
        registerPlugin(HlasPlugin.class); // hlas na konci oddychu
        registerPlugin(NexusWidgetPlugin.class); // widgety na ploche (src/widget.js)
        registerPlugin(NexusObrazovkaPlugin.class); // QR na vstup: jas a zákaz screenshotu (src/vstup.js)
        super.onCreate(savedInstanceState);
        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView webView) { nacitane = true; posli(); }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        String u = odkaz(intent); // appka už beží → priloženie k nálepke príde sem
        super.onNewIntent(intent);
        if (u != null) { cakajuci = u; if (nacitane) posli(); }
    }

    // odkaz z NFC nálepky; intent prepneme na obyčajné spustenie, aby ho Capacitor neotváral ako stránku
    private static String odkaz(Intent i) {
        if (i == null || !NfcAdapter.ACTION_NDEF_DISCOVERED.equals(i.getAction()) || i.getData() == null) return null;
        String u = i.getData().toString();
        i.setAction(Intent.ACTION_MAIN);
        i.setData(null);
        return u;
    }

    private void posli() {
        if (cakajuci == null) return;
        try { bridge.triggerWindowJSEvent("nexusNfc", new JSONObject().put("url", cakajuci).toString()); } catch (Exception e) { }
        cakajuci = null;
    }
}
