# Portiqo

Marketing landing page (static). Deployed on Vercel → portiqo.ai.

## Seiten (23.12.2026)

| Datei | Adresse | Inhalt |
|---|---|---|
| `index.html` | `/` | Startseite mit Bausteinen, Zugang (`#preise`) und Fragen |
| `monitoring.html` | `/monitoring` | Prüfpunkte, eigene Thesen (`#thesen`), Morgen-Briefing (`#mail`) |
| `analysen.html` | `/analysen` | Aufbau der Analysen, Szenarien, Peer-Vergleich (`#peers`), Momentum und Technik (`#momentum`), Chat (`#chat`) |
| `portfolio.html` | `/portfolio` | Verteilung, Chat, Plan |
| `ideen.html` | `/ideen` | Ideen-Suche, ETFs (`#etf`) |
| `bestaetigt.html`, `abgemeldet.html` | gleichnamig | Ergebnis von Bestätigung und Abmeldung |
| `privacy.html` | `/privacy` | Datenschutz & Impressum |

- Gemeinsam: `assets/site.css` (Gestaltung), `assets/site.js` (Formular, Messung), `assets/fonts.css`. Kein Build-Schritt. Navigation und Fußzeile stehen in allen fünf Seiten, Änderungen daher überall nachziehen.
- `/funktionen` leitet auf die Startseite um.
- Schriften liegen in `assets/fonts/` (Sora, IBM Plex; SIL OFL 1.1, Lizenztexte daneben).
- Bilder in `assets/img/` (WebP, je `-desktop` und `-mobil`): echte Ansichten der App, keine Nutzerdaten. Firmen und Werte sind frei erfunden, außer bei `peerssec-*` und `technik-*` (echte Firmen, Stand unter dem Bild).
- Seite auf Deutsch, Du-Form. Anmeldung: „Beta-Zugang anfragen“ in Navigation und Zugang, „Auf die Warteliste“ im Formular. Login zeigt auf `https://portfolio-canvas-ten.vercel.app/`.
- Die Anker `#beta` und `#warteliste` auf `/` bleiben, ältere Links zeigen darauf.

## Anmeldung und Messung

- API (Vercel Functions): `api/waitlist.js` (Double-Opt-in, Tabelle `marketing.waitlist`, Feld `form` = `hero`, `final` oder Name der Unterseite), `api/confirm.js`, `api/unsubscribe.js`, `api/survey.js`, `api/track.js`.
- `api/track.js` speichert Ereignis, Variante (`?v=a|b|c`, sonst `c`), `utm_source` und `utm_campaign`. Keine Cookies, kein Browser-Speicher, keine IP. Ereignisse: `view`, `form_start`, `nav_cta`, `features_click`, `survey_submit`; auf Unterseiten mit Anhang, z. B. `view_monitoring`. `marketing.lp_funnel` zählt Aufrufe und Formularstarts nur für die Startseite.
- Vorschau-Deployments schreiben keine Messwerte. Das Formular ist dort aber aktiv: zum Testen die API nachstellen, nicht absenden.
- Datenbank: Neon, Schema `marketing`, Migration `migration/2026-10-11-waitlist.sql`.
- Env im Vercel-Projekt: `DATABASE_URL`, `RESEND_API_KEY` (Pflicht), optional `MAIL_FROM`, `SITE_URL`.

## Weiterleitungen in die App (13.12.2026)

`vercel.json` leitet App-Pfade auf `https://portfolio-canvas-ten.vercel.app` weiter (temporär, 307; Query-String bleibt): `/a/:ticker`, `/t/:id`, `/p/:id`, `/c/:id`, `/notiz`, `/admin`, `/admin/*`. Anlass: „Analysis ready“-Mails enthielten bis 13.12.2026 Links `https://portiqo.ai/a/<T>` (404 auf der Landingpage). Beim Umzug der App auf `app.portiqo.ai` das Ziel hier anpassen.
