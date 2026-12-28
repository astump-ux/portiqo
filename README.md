# Portiqo

Marketing landing page (static). Deployed on Vercel → portiqo.ai.

## Seiten (23.12.2026)

Englisch ist Standard, Deutsch liegt unter `/de`. Beide Sprachen haben dieselben Bausteine, Bilder und Anker.

| Englisch | Deutsch | Inhalt |
|---|---|---|
| `index.html` → `/` | `de/index.html` → `/de` | Startseite nach Anwendungsfällen (`#verstehen`, `#merken`, `#dranbleiben`, `#gruende`, `#depot`, `#finden`), Einordnung, die vier Bereiche (`#funktionen`), Zugang (`#preise`) und Fragen |
| `features.html` → `/features` | `de/funktionen.html` → `/de/funktionen` | Alle Funktionen nach vier Bereichen. Jede Kachel springt an die passende Stelle der Unterseite |
| `monitoring.html` → `/monitoring` | `de/monitoring.html` → `/de/monitoring` | Prüfpunkte, eigene Thesen (`#thesen`), Morgen-Briefing (`#mail`, `#zielkurs`, `#journal`) |
| `analyses.html` → `/analyses` | `de/analysen.html` → `/de/analysen` | Aufbau der Analysen, Szenarien, Peer-Vergleich (`#peers`), Momentum und Technik (`#momentum`), Chat (`#chat`) |
| `portfolio.html` → `/portfolio` | `de/portfolio.html` → `/de/portfolio` | Verteilung, Chat, Plan |
| `ideas.html` → `/ideas` | `de/ideen.html` → `/de/ideen` | Ideen-Suche, ETFs (`#etf`, `#halter`) |
| `confirmed.html`, `unsubscribed.html` | `bestaetigt.html`, `abgemeldet.html` | Ergebnis von Bestätigung und Abmeldung |
| `privacy.html` → `/privacy` | `de/datenschutz.html` → `/de/datenschutz` | Datenschutz & Impressum (deutsche Fassung maßgeblich) |

- **Anwendungsfälle:** sechs Fragen aus Sicht des Nutzers, dieselben und in derselben Reihenfolge wie im How-To der App. Neue Funktionen einem davon zuordnen, statt einen neuen Block anzulegen. Die kleinen Beispielkarten sind HTML mit echten Firmennamen. Sie zeigen nur Prüfpunkte und Einordnungen, keine erfundenen Ergebnisse, Kurse oder Handlungen.
- **Weg durch die Seiten:** Startseite (warum) → Funktionsseite (was) → Unterseite (wie). Neue Funktion: Kachel auf der Funktionsseite, dazu Text mit Anker auf der Unterseite. Die Unterseiten haben oben eine Bereichsleiste und unten „Weiter mit“.
- **Texte immer in beiden Sprachen ändern.** Begriffe wie in der App (z. B. „Morning email“, „Next Step“, „Thesis“). Datenschutzseite: Stand-Datum in beiden Fassungen gleich halten.
- Umschalter „EN / DE“ in Kopf und Fuß führt auf dieselbe Seite in der anderen Sprache. Keine automatische Umleitung, kein Cookie.
- Jede Seite trägt `lang`, `canonical`, `og:locale` und `hreflang` für `en`, `de` und `x-default` (= Englisch). Neue Seite: Paar anlegen, `hreflang` auf beiden, Datei in `package.json` (`check`) eintragen.
- `/analysen`, `/ideen` und `/funktionen` (alte deutsche Adressen) leiten auf die deutschen Seiten um.
- Gemeinsam: `assets/site.css` (Gestaltung), `assets/site.js` (Formular, Messung), `assets/fonts.css`. Kein Build-Schritt. Navigation und Fußzeile stehen in allen Seiten, Änderungen daher überall nachziehen.
- Schriften liegen in `assets/fonts/` (Sora, IBM Plex; SIL OFL 1.1, Lizenztexte daneben).
- Bilder in `assets/img/` (WebP, je `-desktop` und `-mobil`): echte Ansichten der App, keine Nutzerdaten. Firmen und Werte sind frei erfunden, außer bei `peerssec-*`, `technik-*`, `peeranalyse-*`, `momentum-*` und `chat-*` (echte Firmen mit echten Werten, Stand unter dem Bild, ohne Score, Kursziel und nächsten Schritt).
- Deutsch in Du-Form, Englisch britisch und mit „you“. Anmeldung auf Deutsch: „Beta-Zugang anfragen“ in Navigation und Zugang, „Auf die Warteliste“ im Formular. Login zeigt auf `https://app.portiqo.ai/`.
- Kopf bis 480 px: Logo, „Login“ und Beta-Button. „EN / DE“ steht dort nur im Fuß (`assets/site.css`).
- Die Anker `#beta` und `#warteliste` auf `/` und `/de` bleiben, ältere Links zeigen darauf.

## Anmeldung und Messung

- API (Vercel Functions): `api/waitlist.js` (Double-Opt-in, Tabelle `marketing.waitlist`, Feld `form` = `hero`, `final` oder Name der Unterseite), `api/confirm.js`, `api/unsubscribe.js`, `api/survey.js`, `api/track.js`.
- `api/track.js` speichert Ereignis, Variante (`?v=a|b|c`, sonst `c`; auf englischen Seiten mit Anhang `-en`, also `c-en`), `utm_source` und `utm_campaign`. Keine Cookies, kein Browser-Speicher, keine IP. Ereignisse: `view`, `form_start`, `nav_cta`, `features_click`, `survey_submit`; auf Unterseiten mit Anhang, z. B. `view_monitoring`. `marketing.lp_funnel` zählt Aufrufe und Formularstarts nur für die Startseite, je Variante und damit je Sprache. Seitennamen (`data-page`, `data-form`) sind in beiden Sprachen gleich.
- Sprache: `assets/site.js` gibt Texte nach `html lang` aus und schickt `lang` mit. Die Warteliste speichert sie in `locale`, die Links in der englischen Bestätigungsmail tragen `&l=en`. Ohne Angabe gilt Deutsch. Der Fragebogen speichert in beiden Sprachen die deutschen Werte.
- Vorschau-Deployments schreiben keine Messwerte. Das Formular ist dort aber aktiv: zum Testen die API nachstellen, nicht absenden.
- Datenbank: Neon, Schema `marketing`, Migration `migration/2026-10-11-waitlist.sql`.
- Env im Vercel-Projekt: `DATABASE_URL`, `RESEND_API_KEY` (Pflicht), optional `MAIL_FROM`, `SITE_URL`.

## Weiterleitungen in die App (13.12.2026)

`vercel.json` leitet App-Pfade auf `https://app.portiqo.ai` weiter (temporär, 307; Query-String bleibt): `/a/:ticker`, `/t/:id`, `/p/:id`, `/c/:id`, `/notiz`, `/admin`, `/admin/*`. Anlass: „Analysis ready“-Mails enthielten bis 13.12.2026 Links `https://portiqo.ai/a/<T>` (404 auf der Landingpage). Ziel ist seit 25.12.2026 `app.portiqo.ai`.
