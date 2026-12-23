// POST /api/waitlist — Beta-Anfrage (Double-Opt-in; Tabelle marketing.waitlist, Bestandseinträge bleiben gültig).
// Body: { email, variant, lang ('de'|'en', Sprache der Seite), watch?, early_bird?, utm{}, form, referrer, company(honeypot) }
// `watch` = freiwillige Angabe „Welche Aktien willst du beobachten?“ -> survey.watch (jsonb, keine Migration nötig).
// Antwort: { ok:true, token } — token nur für den optionalen Fragebogen dieser Anmeldung.
const L = require('./_lib');

const CONSENT_TEXT = 'Beta-Zugang Portiqo: E-Mails zum Beta-Zugang und Start; Abmeldung jederzeit (Stand 2026-11-26)';
const CONSENT_TEXT_EN = 'Portiqo beta access: emails about beta access and launch; unsubscribe at any time (as of 2026-12-23)';
const RESEND_AFTER_MIN = 10;

module.exports = async function (req, res) {
  if (req.method !== 'POST') return L.json(res, 405, { ok: false, error: 'Nur POST' });
  let en = false;
  try {
    const b = await L.readJson(req);
    const lang = L.lang(b.lang);
    en = lang === 'en';
    const consent = en ? CONSENT_TEXT_EN : CONSENT_TEXT;
    if (b.company) return L.json(res, 200, { ok: true }); // Honeypot: Bot still abweisen

    const email = L.str(b.email, 254) ? L.str(b.email, 254).toLowerCase() : '';
    if (!L.EMAIL_RE.test(email)) return L.json(res, 400, { ok: false, error: en ? 'Please enter a valid email address.' : 'Bitte gib eine gültige E-Mail-Adresse ein.' });

    const variant = L.variant(b.variant);
    const earlyBird = b.early_bird === true; // v2-Seite sendet es nicht mehr; Alt-Clients bleiben gültig
    const watch = L.str(b.watch, 300);
    const watchJson = watch ? JSON.stringify({ watch: watch }) : null;
    const utm = {};
    if (b.utm && typeof b.utm === 'object') {
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) {
        const v = L.str(b.utm[k], 100); if (v) utm[k] = v;
      });
    }
    const form = L.str(b.form, 20);
    const referrer = L.str(b.referrer, 200);
    const sql = L.sql();
    // Unbestätigte Einträge nach 7 Tagen löschen (Zusage in Mail + Datenschutz).
    await sql`DELETE FROM marketing.waitlist WHERE confirmed_at IS NULL AND created_at < now() - interval '7 days'`;

    const rows = await sql`SELECT id, token, confirmed_at, last_mail_at, locale FROM marketing.waitlist WHERE email = ${email}`;
    let tok, sendNow = false;

    if (rows.length === 0) {
      tok = L.token();
      await sql`INSERT INTO marketing.waitlist (email, token, variant, early_bird, utm, form, referrer, locale, consent_text, consent_at, survey, survey_at)
                VALUES (${email}, ${tok}, ${variant}, ${earlyBird}, ${JSON.stringify(utm)}::jsonb, ${form}, ${referrer}, ${lang}, ${consent}, now(),
                        ${watchJson}::jsonb, ${watchJson ? new Date().toISOString() : null})`;
      sendNow = true;
    } else {
      const r = rows[0];
      tok = r.token;
      if (earlyBird) await sql`UPDATE marketing.waitlist SET early_bird = true WHERE id = ${r.id}`;
      if (watchJson) await sql`UPDATE marketing.waitlist SET survey = COALESCE(survey, '{}'::jsonb) || ${watchJson}::jsonb, survey_at = now() WHERE id = ${r.id}`;
      if (!r.confirmed_at) {
        const last = r.last_mail_at ? new Date(r.last_mail_at).getTime() : 0;
        sendNow = Date.now() - last > RESEND_AFTER_MIN * 60 * 1000;
        // Neue Mail in anderer Sprache: Sprache und gezeigten Einwilligungstext mitziehen.
        if (sendNow && r.locale !== lang) await sql`UPDATE marketing.waitlist SET locale = ${lang}, consent_text = ${consent}, consent_at = now() WHERE id = ${r.id}`;
      }
    }

    if (sendNow) {
      const m = L.confirmMail(L.siteUrl(req), tok, lang);
      await L.sendMail(email, m.subject, m.html, m.text);
      await sql`UPDATE marketing.waitlist SET last_mail_at = now() WHERE token = ${tok}`;
    }
    // Gleiche Antwort für neue und bekannte Adressen (keine Auskunft, ob eine Adresse existiert).
    return L.json(res, 200, { ok: true, token: tok });
  } catch (e) {
    console.error('waitlist', e && e.message);
    return L.json(res, 500, { ok: false, error: en ? 'That did not work. Please try again in a moment.' : 'Das hat nicht geklappt. Bitte versuch es gleich noch einmal.' });
  }
};
