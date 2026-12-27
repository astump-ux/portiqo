// POST /api/track — anonyme Reichweitenmessung je Variante und Seite.
// Speichert nur Ereignisname (auf Unterseiten mit Anhang, z. B. „_monitoring“, damit die Zählung der Startseite gleich bleibt), Variante, utm_source/utm_campaign und Zeitpunkt.
// Englische Seiten: gleiche Ereignisse, Variante mit Anhang „-en“ (c-en).
// Keine IP, kein User-Agent, keine Cookies, keine Geräte-ID.
const L = require('./_lib');

const EVENTS = ['view', 'form_start', 'nav_cta', 'plan_free', 'earlybird_click', 'survey_submit', 'features_click'];
const PAGES = ['funktionen', 'monitoring', 'analysen', 'portfolio', 'ideen'];   // Startseite = ohne Anhang

module.exports = async function (req, res) {
  if (req.method !== 'POST') { res.statusCode = 204; return res.end(); }
  try {
    const b = await L.readJson(req);
    // Vorschau-Deployments zählen nicht mit.
    const live = !process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production';
    if (live && EVENTS.indexOf(b.event) >= 0) {
      const event = b.event + (PAGES.indexOf(b.page) >= 0 ? '_' + b.page : '');
      const variant = L.variant(b.variant);
      await L.sql()`INSERT INTO marketing.lp_events (event, variant, utm_source, utm_campaign)
                    VALUES (${event}, ${variant}, ${L.str(b.utm_source, 100)}, ${L.str(b.utm_campaign, 100)})`;
    }
  } catch (e) { console.error('track', e && e.message); }
  res.statusCode = 204;
  res.end();
};
