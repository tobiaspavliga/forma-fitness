import AVFoundation
import Capacitor
import UIKit
import WidgetKit

/* Widgety na ploche (src/widget.js): NexusWidget.uloz({data}) uloží hotové texty a čísla do spoločného
   priestoru App Group, odkiaľ ich čítajú widgety „Strava dnes“ a „Dnešný tréning“ (ios/App/NexusWidgety),
   a povie systému, nech widgety prekreslí. */
let NEXUS_APP_GROUP = "group.sk.nexus.fitness"

@objc(NexusWidgetPlugin)
public class NexusWidgetPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NexusWidgetPlugin"
    public let jsName = "NexusWidget"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "uloz", returnType: CAPPluginReturnPromise)
    ]

    @objc func uloz(_ call: CAPPluginCall) {
        guard let d = call.getString("data") else { call.reject("chýba data"); return }
        UserDefaults(suiteName: NEXUS_APP_GROUP)?.set(d, forKey: "data")
        if #available(iOS 14.0, *) { WidgetCenter.shared.reloadAllTimelines() }
        call.resolve()
    }
}

/* Hudba (src/hlas.js): Hlas.hudba() → {hra} – hrá práve hudba z inej appky (Spotify, Apple Music…)?
   Vtedy appka koniec oddychu nahlas nehovorí. */
@objc(HlasPlugin)
public class HlasPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "HlasPlugin"
    public let jsName = "Hlas"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "hudba", returnType: CAPPluginReturnPromise)
    ]

    @objc func hudba(_ call: CAPPluginCall) {
        call.resolve(["hra": AVAudioSession.sharedInstance().isOtherAudioPlaying])
    }
}

/* Capacitor načíta pluginy z knižníc sám; vlastný plugin appky treba zaregistrovať tu (SceneDelegate.swift). */
class NexusViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        // zvuk appky (hlas, cinknutie) sa zmieša s hudbou z inej appky – otvorenie appky hudbu nezastaví
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default, options: [.mixWithOthers])
        bridge?.registerPluginInstance(NexusWidgetPlugin())
        bridge?.registerPluginInstance(HlasPlugin())
    }
}
