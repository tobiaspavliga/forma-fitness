package sk.nexus.fitness;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/* Widgety na ploche (src/widget.js): NexusWidget.uloz({data}) uloží hotové texty a čísla pre widgety
   „Strava dnes“ a „Dnešný tréning“ a hneď ich prekreslí (WidgetKresli.java). */
@CapacitorPlugin(name = "NexusWidget")
public class NexusWidgetPlugin extends Plugin {
    @PluginMethod
    public void uloz(PluginCall call) {
        String d = call.getString("data");
        if (d == null) { call.reject("chýba data"); return; }
        WidgetKresli.uloz(getContext(), d);
        WidgetKresli.obnovVsetky(getContext());
        call.resolve();
    }
}
