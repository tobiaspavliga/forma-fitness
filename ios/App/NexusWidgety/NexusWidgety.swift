import SwiftUI
import WidgetKit

/* Widgety NEXUS na ploche iPhonu: „Strava dnes“ a „Dnešný tréning“, malé aj stredné.
   Údaje posiela appka (src/widget.js → NexusWidgetPlugin.swift) do App Group group.sk.nexus.fitness
   ako JSON s hotovými textami v jazyku appky. Po polnoci (údaje sú zo včera) widget ukáže nulu
   zjedeného a zajtrajší tréning, kým sa appka neotvorí. Návod na pridanie do Xcode: NAVOD.md. */

private let APP_GROUP = "group.sk.nexus.fitness"
private let AKCENT = Color(red: 7 / 255, green: 153 / 255, blue: 165 / 255)
private let TYRKYS = Color(red: 92 / 255, green: 203 / 255, blue: 211 / 255)
private let CERVENA = Color(red: 248 / 255, green: 113 / 255, blue: 113 / 255)
private let ZELENA = Color(red: 74 / 255, green: 222 / 255, blue: 128 / 255)
private let SIVA = Color(red: 152 / 255, green: 152 / 255, blue: 159 / 255)
private let STOPA = Color(red: 58 / 255, green: 58 / 255, blue: 60 / 255)
private let POZADIE = Color(red: 28 / 255, green: 28 / 255, blue: 30 / 255)
private let MAKRO_FARBY = [TYRKYS, Color(red: 245 / 255, green: 185 / 255, blue: 66 / 255), Color(red: 192 / 255, green: 132 / 255, blue: 252 / 255)]

// ===== údaje z appky =====
struct WTren: Codable { var n: String; var s: String; var i: String }
struct WMakro: Codable { var l: String; var v: Int; var c: Int }
struct WTexty: Codable { var strava: String?; var tren: String?; var zajtra: String?; var otvor: String? }
struct WData: Codable {
    var d: String?; var d2: String?
    var k: Int?; var kg: Int?; var kg0: Int?
    var zost: String?; var zost0: String?
    var m: [WMakro]?
    var t: WTren?; var t2: WTren?
    var L: WTexty?
}

private func dnesISO(_ datum: Date = Date()) -> String {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.locale = Locale(identifier: "en_US_POSIX")
    f.dateFormat = "yyyy-MM-dd"
    return f.string(from: datum)
}

private func nacitaj() -> WData {
    guard let s = UserDefaults(suiteName: APP_GROUP)?.string(forKey: "data"), let b = s.data(using: .utf8),
          let d = try? JSONDecoder().decode(WData.self, from: b) else { return WData() }
    return d
}

// čo widget ukáže v danom čase (dnešné údaje, alebo po polnoci zajtrajšie)
struct NexusZaznam: TimelineEntry {
    let date: Date
    let dnes: Bool
    let data: WData
    var tren: WTren? {
        if dnes { return data.t }
        return dnesISO(date) == data.d2 ? data.t2 : nil
    }
}

struct NexusPoskytovatel: TimelineProvider {
    func placeholder(in context: Context) -> NexusZaznam {
        NexusZaznam(date: Date(), dnes: true, data: WData(d: dnesISO(), k: 1240, kg: 2400, zost: "Zostáva 1160 kcal",
            m: [WMakro(l: "B", v: 92, c: 160), WMakro(l: "S", v: 130, c: 260), WMakro(l: "T", v: 41, c: 75)],
            t: WTren(n: "Push", s: "t", i: "6 cvikov · ~55 min"), L: WTexty(strava: "Strava dnes", tren: "Dnešný tréning", zajtra: "Zajtra")))
    }

    func getSnapshot(in context: Context, completion: @escaping (NexusZaznam) -> Void) {
        let d = nacitaj()
        completion(d.d == nil ? placeholder(in: context) : NexusZaznam(date: Date(), dnes: d.d == dnesISO(), data: d))
    }

    // teraz + polnoc (nový deň), potom znova o hodinu
    func getTimeline(in context: Context, completion: @escaping (Timeline<NexusZaznam>) -> Void) {
        let d = nacitaj(), teraz = Date(), kal = Calendar.current
        let polnoc = kal.startOfDay(for: kal.date(byAdding: .day, value: 1, to: teraz)!)
        let z = [NexusZaznam(date: teraz, dnes: d.d == dnesISO(teraz), data: d),
                 NexusZaznam(date: polnoc, dnes: d.d == dnesISO(polnoc), data: d)]
        completion(Timeline(entries: z, policy: .after(polnoc.addingTimeInterval(3600))))
    }
}

// pozadie widgetu: iOS 17+ containerBackground, staršie obyčajné pozadie
extension View {
    @ViewBuilder func nexusPozadie() -> some View {
        if #available(iOS 17.0, *) { containerBackground(POZADIE, for: .widget) }
        else { padding().background(POZADIE) }
    }
}

// ===== Strava dnes =====
struct Kruh: View {
    let k: Int, kg: Int, hrubka: CGFloat
    var body: some View {
        let p = kg > 0 ? min(1, Double(k) / Double(kg)) : 0
        ZStack {
            Circle().stroke(STOPA, lineWidth: hrubka)
            Circle().trim(from: 0, to: p)
                .stroke(k > kg && kg > 0 ? CERVENA : AKCENT, style: StrokeStyle(lineWidth: hrubka, lineCap: .round))
                .rotationEffect(.degrees(-90))
            VStack(spacing: 0) {
                Text("\(k)").font(.system(size: 22, weight: .bold, design: .rounded)).minimumScaleFactor(0.6).lineLimit(1)
                if kg > 0 { Text("/ \(kg)").font(.system(size: 11)).foregroundColor(SIVA) }
            }.padding(hrubka)
        }
    }
}

struct StravaPohlad: View {
    @Environment(\.widgetFamily) var velkost
    let z: NexusZaznam
    var body: some View {
        let d = z.data, k = z.dnes ? (d.k ?? 0) : 0, kg = z.dnes ? (d.kg ?? 0) : (d.kg0 ?? d.kg ?? 0)
        let titulok = Text(d.L?.strava ?? "Strava dnes").font(.system(size: 12, weight: .bold)).foregroundColor(TYRKYS).lineLimit(1)
        Group {
            if velkost == .systemMedium {
                HStack(spacing: 14) {
                    Kruh(k: k, kg: kg, hrubka: 10)
                    VStack(alignment: .leading, spacing: 6) {
                        titulok
                        Text((z.dnes ? d.zost : d.zost0) ?? "").font(.system(size: 14, weight: .bold)).lineLimit(1).minimumScaleFactor(0.8)
                        ForEach(Array((d.m ?? []).prefix(3).enumerated()), id: \.offset) { i, x in
                            let v = z.dnes ? x.v : 0
                            HStack(spacing: 6) {
                                Text(x.l).font(.system(size: 11, weight: .bold)).foregroundColor(SIVA).frame(width: 14, alignment: .leading)
                                ProgressView(value: Double(min(v, max(1, x.c))), total: Double(max(1, x.c))).tint(MAKRO_FARBY[i])
                                Text("\(v) / \(x.c) g").font(.system(size: 11)).monospacedDigit().frame(minWidth: 62, alignment: .trailing)
                            }
                        }
                    }
                }
            } else {
                VStack(alignment: .leading, spacing: 6) {
                    titulok
                    Kruh(k: k, kg: kg, hrubka: 9).frame(maxWidth: .infinity)
                }
            }
        }
        .foregroundColor(.white)
        .widgetURL(URL(string: "sk.nexus.fitness://widget/food"))
        .nexusPozadie()
    }
}

struct StravaWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "StravaDnes", provider: NexusPoskytovatel()) { StravaPohlad(z: $0) }
            .configurationDisplayName("Strava dnes")
            .description("Zjedené kalórie z cieľa a makrá")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}

// ===== Dnešný tréning =====
struct TreningPohlad: View {
    @Environment(\.widgetFamily) var velkost
    let z: NexusZaznam
    var body: some View {
        let d = z.data, t = z.tren, stredny = velkost == .systemMedium
        let farba: Color = t?.s == "d" ? ZELENA : t?.s == "t" ? .white : SIVA
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 6) {
                Image(systemName: "dumbbell.fill").font(.system(size: 13)).foregroundColor(AKCENT)
                Text(d.L?.tren ?? "Dnešný tréning").font(.system(size: 12, weight: .bold)).foregroundColor(TYRKYS).lineLimit(1)
            }
            Spacer(minLength: 0)
            Text(t?.n ?? d.L?.otvor ?? "Otvor NEXUS")
                .font(.system(size: stredny ? 26 : 22, weight: .bold)).foregroundColor(farba)
                .lineLimit(2).minimumScaleFactor(0.7)
            if let i = t?.i, !i.isEmpty { Text(i).font(.system(size: 12)).foregroundColor(SIVA).lineLimit(1) }
            if stredny, z.dnes, let t2 = d.t2 {
                Text("\(d.L?.zajtra ?? "Zajtra"): \(t2.n)").font(.system(size: 12)).foregroundColor(SIVA).lineLimit(1)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .widgetURL(URL(string: "sk.nexus.fitness://widget/train"))
        .nexusPozadie()
    }
}

struct TreningWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "DnesnyTrening", provider: NexusPoskytovatel()) { TreningPohlad(z: $0) }
            .configurationDisplayName("Dnešný tréning")
            .description("Tréning podľa splitu, počet cvikov a čas")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}

@main
struct NexusWidgety: WidgetBundle {
    var body: some Widget {
        StravaWidget()
        TreningWidget()
    }
}
