package sk.nexus.fitness;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/* Kreslenie widgetov na ploche. Údaje posiela appka (src/widget.js → NexusWidgetPlugin) ako JSON:
   {d: dnešný deň, d2: zajtrajší, k / kg: zjedené / cieľ kcal, kg0: cieľ bez spálených, zost, zost0,
    m: [{l, v, c}] makrá, t / t2: tréning dnes / zajtra {n, s, i}, L: texty v jazyku appky}.
   Po polnoci (údaje sú zo včera) widget ukáže nulu zjedeného a zajtrajší tréning, kým sa appka neotvorí. */
final class WidgetKresli {
    private static final String PREFS = "nexus_widget";
    private static final int AKCENT = 0xFF0799A5, CERVENA = 0xFFF87171, STOPA = 0xFF3A3A3C;
    private static final int[] MAKRO_RIADOK = {R.id.makro1, R.id.makro2, R.id.makro3};
    private static final int[] MAKRO_NAZOV = {R.id.makro1_l, R.id.makro2_l, R.id.makro3_l};
    private static final int[] MAKRO_PRUH = {R.id.makro1_p, R.id.makro2_p, R.id.makro3_p};
    private static final int[] MAKRO_HODN = {R.id.makro1_v, R.id.makro2_v, R.id.makro3_v};

    private WidgetKresli() { }

    static void uloz(Context c, String data) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("data", data).apply();
    }

    private static JSONObject data(Context c) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try { return new JSONObject(p.getString("data", "{}")); } catch (Exception e) { return new JSONObject(); }
    }

    static void obnovVsetky(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (int id : m.getAppWidgetIds(new ComponentName(c, StravaWidget.class))) m.updateAppWidget(id, strava(c, m, id));
        for (int id : m.getAppWidgetIds(new ComponentName(c, TreningWidget.class))) m.updateAppWidget(id, trening(c, m, id));
    }

    // ťuk na widget otvorí appku na danej záložke (src/widget.js wgOdkaz)
    private static PendingIntent otvor(Context c, String zalozka, int kod) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("sk.nexus.fitness://widget/" + zalozka), c, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, kod, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    // Android 12+: systém sám vyberie malé alebo stredné rozloženie podľa veľkosti; staršie podľa šírky z nastavení widgetu
    private static RemoteViews podlaVelkosti(AppWidgetManager m, int id, RemoteViews maly, RemoteViews stredny) {
        if (Build.VERSION.SDK_INT >= 31) {
            Map<SizeF, RemoteViews> v = new HashMap<>();
            v.put(new SizeF(100f, 100f), maly);
            v.put(new SizeF(220f, 100f), stredny);
            return new RemoteViews(v);
        }
        Bundle o = m.getAppWidgetOptions(id);
        return o != null && o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0) >= 220 ? stredny : maly;
    }

    /* ===== Strava dnes ===== */
    static RemoteViews strava(Context c, AppWidgetManager m, int id) {
        RemoteViews maly = new RemoteViews(c.getPackageName(), R.layout.widget_strava_maly);
        RemoteViews stredny = new RemoteViews(c.getPackageName(), R.layout.widget_strava_stredny);
        JSONObject d = data(c);
        boolean dnes = LocalDate.now().toString().equals(d.optString("d"));
        int k = dnes ? d.optInt("k") : 0, kg = dnes ? d.optInt("kg") : d.optInt("kg0", d.optInt("kg"));
        JSONObject L = d.optJSONObject("L");
        String titulok = L != null ? L.optString("strava", "Strava dnes") : "Strava dnes";
        String zost = dnes ? d.optString("zost") : d.optString("zost0");
        Bitmap kruh = kruh(k, kg);
        for (RemoteViews v : new RemoteViews[]{maly, stredny}) {
            v.setTextViewText(R.id.titulok, titulok);
            v.setImageViewBitmap(R.id.kruh, kruh);
            v.setTextViewText(R.id.kcal, String.valueOf(k));
            v.setTextViewText(R.id.ciel, kg > 0 ? "/ " + kg : "");
            v.setOnClickPendingIntent(R.id.koren, otvor(c, "food", 1));
        }
        stredny.setTextViewText(R.id.zostava, zost);
        JSONArray mk = d.optJSONArray("m");
        for (int i = 0; i < 3; i++) {
            JSONObject x = mk != null ? mk.optJSONObject(i) : null;
            if (x == null) { stredny.setViewVisibility(MAKRO_RIADOK[i], View.GONE); continue; }
            int v = dnes ? x.optInt("v") : 0, ci = x.optInt("c");
            stredny.setViewVisibility(MAKRO_RIADOK[i], View.VISIBLE);
            stredny.setTextViewText(MAKRO_NAZOV[i], x.optString("l"));
            stredny.setProgressBar(MAKRO_PRUH[i], Math.max(1, ci), Math.min(v, Math.max(1, ci)), false);
            stredny.setTextViewText(MAKRO_HODN[i], v + " / " + ci + " g");
        }
        return podlaVelkosti(m, id, maly, stredny);
    }

    // krúžok zjedených kcal z cieľa (ako na Domove v appke); nad cieľom červený
    private static Bitmap kruh(int k, int kg) {
        int s = 240;
        float h = 22f;
        Bitmap b = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(h);
        p.setStrokeCap(Paint.Cap.ROUND);
        RectF r = new RectF(h / 2 + 2, h / 2 + 2, s - h / 2 - 2, s - h / 2 - 2);
        p.setColor(STOPA);
        cv.drawArc(r, 0, 360, false, p);
        float podiel = kg > 0 ? Math.min(1f, (float) k / kg) : 0f;
        if (podiel > 0) {
            p.setColor(kg > 0 && k > kg ? CERVENA : AKCENT);
            cv.drawArc(r, -90, Math.max(2f, podiel * 360f), false, p);
        }
        return b;
    }

    /* ===== Dnešný tréning ===== */
    static RemoteViews trening(Context c, AppWidgetManager m, int id) {
        RemoteViews maly = new RemoteViews(c.getPackageName(), R.layout.widget_trening_maly);
        RemoteViews stredny = new RemoteViews(c.getPackageName(), R.layout.widget_trening_stredny);
        JSONObject d = data(c);
        String dnesD = LocalDate.now().toString();
        JSONObject L = d.optJSONObject("L");
        String titulok = L != null ? L.optString("tren", "Dnešný tréning") : "Dnešný tréning";
        JSONObject t = null, zajtra = null;
        if (dnesD.equals(d.optString("d"))) { t = d.optJSONObject("t"); zajtra = d.optJSONObject("t2"); }
        else if (dnesD.equals(d.optString("d2"))) t = d.optJSONObject("t2");
        String nazov = t != null ? t.optString("n") : (L != null ? L.optString("otvor", "Otvor NEXUS") : "Otvor NEXUS");
        String info = t != null ? t.optString("i") : "";
        String stav = t != null ? t.optString("s") : "x";
        for (RemoteViews v : new RemoteViews[]{maly, stredny}) {
            v.setTextViewText(R.id.titulok, titulok);
            v.setTextViewText(R.id.nazov, nazov);
            v.setTextColor(R.id.nazov, "d".equals(stav) ? 0xFF4ADE80 : "t".equals(stav) ? 0xFFF5F5F7 : 0xFF98989F);
            v.setTextViewText(R.id.info, info);
            v.setViewVisibility(R.id.info, info.isEmpty() ? View.GONE : View.VISIBLE);
            v.setOnClickPendingIntent(R.id.koren, otvor(c, "train", 2));
        }
        if (zajtra != null && L != null) {
            stredny.setTextViewText(R.id.zajtra, L.optString("zajtra", "Zajtra") + ": " + zajtra.optString("n"));
            stredny.setViewVisibility(R.id.zajtra, View.VISIBLE);
        } else stredny.setViewVisibility(R.id.zajtra, View.GONE);
        return podlaVelkosti(m, id, maly, stredny);
    }
}
