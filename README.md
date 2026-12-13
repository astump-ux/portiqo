# Portiqo

Marketing landing page (static). Deployed on Vercel → portiqo.ai.

## Beta-Anfrage (Landingpage v2, 26.11.2026; Tabelle weiter `marketing.waitlist`)

- Seite: `index.html` (Deutsch, Du-Form, **kein Pricing**; CTA überall „Beta-Zugang anfragen“; Login-Links vorerst auf `https://portfolio-canvas-ten.vercel.app/` (später `app.portiqo.ai`, siehe Paket A)). Texte nach `docs/claude/portiqo-landing-v2-entwurf.md` im Repo `astump-ux/portfolio-canvas`.
- Varianten-/UTM-Messung unverändert (`?v=a|b|c` erzwingt, ohne Parameter C; `/api/track`). v2 hat nur noch **einen** Text für alle Varianten.
- API (Vercel Functions): `api/waitlist.js` (Double-Opt-in, Bestandseinträge bleiben gültig; neu: freiwilliges Feld `watch` → `survey.watch`), `api/confirm.js`, `api/unsubscribe.js`, `api/survey.js`, `api/track.js`.
- Datenbank: Neon, Schema `marketing` — Migration `migration/2026-10-11-waitlist.sql` (keine neue Migration in v2). Auswertung: `SELECT * FROM marketing.lp_funnel;` (Achtung: `surveys` zählt auch Einträge, die nur `watch` enthalten).
- Env im Vercel-Projekt: `DATABASE_URL`, `RESEND_API_KEY` (Pflicht), optional `MAIL_FROM`, `SITE_URL`.
- `/privacy`: Datenschutz & Impressum (Stand 26.11.2026, Dienste gegen den Code von portfolio-canvas geprüft; Anwaltsprüfung offen).
- Screenshots der Abnahme: `docs/landing-v2/`.

## Weiterleitungen in die App (13.12.2026)

`vercel.json` leitet App-Pfade auf `https://portfolio-canvas-ten.vercel.app` weiter (temporär, 307; Query-String bleibt): `/a/:ticker`, `/t/:id`, `/p/:id`, `/c/:id`, `/notiz`, `/admin`, `/admin/*`. Anlass: „Analysis ready“-Mails enthielten bis 13.12.2026 Links `https://portiqo.ai/a/<T>` (404 auf der Landingpage). Beim Umzug der App auf `app.portiqo.ai` das Ziel hier anpassen.
