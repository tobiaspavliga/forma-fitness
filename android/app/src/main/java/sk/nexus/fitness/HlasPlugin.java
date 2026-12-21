package sk.nexus.fitness;

import android.content.Context;
import android.media.AudioManager;
import android.speech.tts.TextToSpeech;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

/* Hlas na konci oddychu (src/hlas.js): WebView na Androide nevie hovoriť, preto použijeme reč systému.
   Hlas.povedz({text, jazyk}) → {ok} – ok je false, keď telefón nemá hlas v danom jazyku.
   Hlas.hudba() → {hra} – hrá práve hudba z inej appky? Vtedy appka koniec oddychu nehovorí (len zavibruje). */
@CapacitorPlugin(name = "Hlas")
public class HlasPlugin extends Plugin {
    private TextToSpeech tts;
    private volatile boolean pripravene = false;

    @Override
    public void load() {
        tts = new TextToSpeech(getContext(), stav -> pripravene = stav == TextToSpeech.SUCCESS);
    }

    @PluginMethod
    public void povedz(PluginCall call) {
        boolean ok = false;
        if (pripravene) {
            int j = tts.setLanguage(Locale.forLanguageTag(call.getString("jazyk", "sk-SK")));
            if (j >= TextToSpeech.LANG_AVAILABLE) {
                tts.setSpeechRate(0.95f);
                ok = tts.speak(call.getString("text", ""), TextToSpeech.QUEUE_FLUSH, null, "oddych") == TextToSpeech.SUCCESS;
            }
        }
        call.resolve(new JSObject().put("ok", ok));
    }

    @PluginMethod
    public void hudba(PluginCall call) {
        AudioManager a = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        call.resolve(new JSObject().put("hra", a != null && a.isMusicActive()));
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) tts.shutdown();
    }
}
