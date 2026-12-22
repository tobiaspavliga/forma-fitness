package sk.nexus.fitness;

import android.view.Window;
import android.view.WindowManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/* Otvorený QR kód na vstup (src/vstup.js): NexusObrazovka.qr({zap}) – kým svieti, obrazovka má plný jas
   (čítačka ho prečíta rýchlejšie), nezhasne a nedá sa odfotiť ani nahrať. Po zatvorení sa všetko vráti. */
@CapacitorPlugin(name = "NexusObrazovka")
public class NexusObrazovkaPlugin extends Plugin {
    private static final int VLAJKY = WindowManager.LayoutParams.FLAG_SECURE | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON;

    @PluginMethod
    public void qr(PluginCall call) {
        boolean zap = Boolean.TRUE.equals(call.getBoolean("zap", false));
        getActivity().runOnUiThread(() -> {
            Window w = getActivity().getWindow();
            if (zap) w.addFlags(VLAJKY); else w.clearFlags(VLAJKY);
            WindowManager.LayoutParams p = w.getAttributes();
            p.screenBrightness = zap ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_FULL : WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE;
            w.setAttributes(p);
            call.resolve();
        });
    }
}
