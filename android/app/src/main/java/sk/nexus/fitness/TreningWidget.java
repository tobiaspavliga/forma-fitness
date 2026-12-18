package sk.nexus.fitness;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;

/* Widget „Dnešný tréning“ – malý (názov, cviky, čas) a stredný (+ zajtrajší tréning). Ťuk otvorí Tréningy. */
public class TreningWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, WidgetKresli.trening(c, m, id));
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) {
        m.updateAppWidget(id, WidgetKresli.trening(c, m, id));
    }
}
