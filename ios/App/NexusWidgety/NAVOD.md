# Widgety NEXUS na iPhone – pridanie do Xcode (raz, na Macu)

Kód widgetov je hotový (`NexusWidgety.swift`), appka im už posiela údaje (`App/NexusWidgetPlugin.swift`,
`src/widget.js`). Cieľ (target) widgetov sa ale musí raz vytvoriť v Xcode – ručne sa projekt upravovať nedá.

1. `npm run build && npx cap sync ios`, potom otvor `ios/App/App.xcodeproj` v Xcode.
2. **File → New → Target… → Widget Extension**
   - Product Name: `NexusWidgety`
   - vypni „Include Live Activity“ a „Include Configuration App Intent“
   - na otázku „Activate scheme?“ daj **Activate**.
3. Xcode vytvorí priečinok `NexusWidgety` s vlastnými súbormi – **zmaž ich** (Move to Trash) a do targetu
   `NexusWidgety` pridaj tento súbor `ios/App/NexusWidgety/NexusWidgety.swift`
   (pravý klik na skupinu → Add Files… → zaškrtni len target NexusWidgety).
4. **App Group** (spoločné úložisko appky a widgetov):
   - target **App** → Signing & Capabilities → **+ Capability → App Groups** → `group.sk.nexus.fitness`
   - target **NexusWidgety** → to isté, rovnaká skupina `group.sk.nexus.fitness`
5. Target NexusWidgety → General → Minimum Deployments: **iOS 15.0** (alebo vyššie).
6. Spusti appku na iPhone, otvor ju (pošle údaje), potom na ploche podrž prst → **+** → NEXUS →
   „Strava dnes“ alebo „Dnešný tréning“, malý alebo stredný.

Ťuk na widget otvorí appku na záložke Strava / Tréningy (odkaz `sk.nexus.fitness://widget/…`).
