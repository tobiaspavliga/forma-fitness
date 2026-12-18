package sk.nexus.fitness;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;

/* Widget „Strava dnes“ – malý (krúžok kcal) a stredný (krúžok + makrá). Kreslí WidgetKresli.java. */
public class StravaWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, WidgetKresli.strava(c, m, id));
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) {
        m.updateAppWidget(id, WidgetKresli.strava(c, m, id));
    }
}
