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

/* Capacitor načíta pluginy z knižníc sám; vlastný plugin appky treba zaregistrovať tu (SceneDelegate.swift). */
class NexusViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(NexusWidgetPlugin())
    }
}
