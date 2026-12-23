'use strict';
// pruefe-text.js: sucht riskante Formulierungen in sichtbaren Texten. Ohne Abhaengigkeiten.
//   node pruefe-text.js [--bekannt liste.json] datei.html [mail.js ...]
// Quelle: portfolio-canvas/.claude/skills/portiqo-recht/scripts/. Die Kopie in portiqo/scripts/ muss gleich bleiben.
// liste.json = [{ "datei": "index.html", "stelle": "Wortlaut", "anzahl": 1, "grund": "..." }]. Kommt die Stelle oefter vor: neu. Seltener: Eintrag anpassen.
// Findet typische Woerter, keine Zusammenhaenge: kein Treffer heisst nicht „unbedenklich“.
const fs = require('fs'), path = require('path');

// neg: Verneinung davor macht den Satz unkritisch („keine Kaufempfehlung“)
const RULES = [
  { id: 'RENDITE', neg: true, hilfe: 'Kein Versprechen von Rendite oder Gewinn.',
    re: /\b(?:garantierte?\w*|sichere\w*|hohe\w*|mehr|bessere\w*)\s+(?:rendite\w*|gewinne?\w*)\b|\brendite\w*\s+(?:steigern|erzielen|maximieren|verbessern)\b|\b(?:den\s+markt|die\s+börse)\s+schlagen\b|\b(?:beat|outperform)\s+the\s+market\b|\b(?:guaranteed|higher|better)\s+(?:returns?|profits?)\b/i },
  { id: 'SICHERHEIT', neg: false, hilfe: 'Kein Versprechen von Sicherheit oder Ruhe. Besser: rechtzeitig wissen, selbst entscheiden.',
    re: /\b(?:ruhig(?:er)?\s+schlafen|risikofrei\w*|risikolos\w*|ohne\s+(?:jedes\s+)?risiko|risk-?free|sleep\s+(?:well|better|soundly)|peace\s+of\s+mind)\b/i },
  { id: 'EMPFEHLUNG', neg: true, hilfe: 'Portiqo empfiehlt keine Titel. Besser: Analyse, Auswertung, geteilt.',
    re: /\b(?:kauf|verkaufs|anlage|aktien)(?:empfehlung|tipp)\w*\b|\b(?:wir|portiqo)\s+(?:empfehlen|empfiehlt|rät|raten)\b|\bunsere\s+(?:empfehlung|tipps|favoriten)\w*\b|\btop[- ]?picks?\b|\b(?:recommend(?:s|ed)?|recommended)\s+(?:a\s+|this\s+)?(?:stock|share|etf)\b|\bstock\s+(?:tips?|picks?)\b/i },
  { id: 'HANDLUNG', neg: true, hilfe: 'Keine Aufforderung zum Handeln. Besser: These gestützt / geschwächt, dein Ziel erreicht.',
    re: /\b(?:jetzt|rechtzeitig|sofort)\s+(?:handeln|kaufen|verkaufen|einsteigen|aussteigen|zugreifen|nachkaufen)\b|\b(?:buy|sell)\s+(?:now|zone)\b|\bconsider\s+(?:adding|buying|selling|reducing|trimming)\b|\breduce\s+(?:the|your|this)\s+position\b|\bbefore\s+(?:buying|you\s+buy)\b|\b(?:kaufgelegenheit|einstiegschance|kaufsignal|buying\s+opportunity)\w*/i },
  { id: 'EIGNUNG', neg: true, hilfe: 'Keine Eignung für die Person. Besser: Anteil heute, eigene Grenze.',
    re: /\bpass(?:t|en|end\w*)\s+(?:\S+\s+){0,3}?(?:zu|in|für)\s+(?:dir|dich|dein\w*)\b|\bpasst\s+(?:mein|dein)\w*\s+(?:depot|portfolio)\b|\b(?:für\s+dich|personally)\s+(?:geeignet|ausgewählt|empfohlen|selected)\w*|\bfits?\s+(?:my|your|the)\s+portfolio\b|\bportfolio\s+fit\b|\bwas\s+fehlt\s+(?:mir|dir)\b|\b(?:suitable|right|picked|selected)\s+for\s+you\b/i },
  { id: 'ROLLE', neg: true, hilfe: 'Portiqo ist ein Werkzeug, kein Berater. Besser: Portfolio analysis.',
    re: /\b(?:portfolio|investment|financial|ai|robo)[- ]advisor\b|\b(?:anlage|finanz|portfolio|aktien|investment)[- ]?berater\w*\b/i },
  { id: 'PREIS', neg: true, hilfe: 'Preis, Test oder Abo erst nach rechtlicher Prüfung.',
    re: /\b(?:kostenlos|gratis)\s+testen\b|\bfree\s+trial\b|\d\s*(?:€|EUR|euro)\s*(?:\/|pro|im|je|per)\s*(?:monat|jahr|month|year)\b|€\s*\d+(?:[.,]\d+)?\s*(?:\/|per|a)\s*(?:month|year)\b|\bjetzt\s+(?:abonnieren|sichern)\b|\bfür\s+immer\s+(?:kostenlos|gratis)\b/i }
];
const NEG = /\b(?:kein\w*|nicht|nie|niemals|weder|not|no|never|neither|without|doesn['’]t|don['’]t|isn['’]t)\b/i;

function decode(s) {
  return s.replace(/&nbsp;|&#160;/g, ' ').replace(/&shy;/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, function (m, n) { return String.fromCodePoint(Number(n)); });
}
const blank = function (m) { return m.replace(/[^\n]/g, ' '); };
/** -> [{ line, text }]: sichtbare Texte. Seiten: ohne Tags, Script, Style. Code: ohne Kommentarzeilen. */
function segments(src, file) {
  let s = String(src);
  const app = /<script[^>]*text\/babel/.test(s), html = /\.html?$/.test(file) && !app;
  if (html) {
    // Titel, Beschreibung, Bild- und Knopftexte zaehlen mit
    s = s.replace(/<!--[\s\S]*?-->/g, blank).replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, blank)
      .replace(/<[^>]*>/g, function (t) {
        const a = (t.match(/\s(?:content|alt|title|aria-label|placeholder)="[^"]*"/gi) || []).map(function (x) { return x.replace(/^[^"]*"|"$/g, ''); });
        const nl = '\n'.repeat((t.match(/\n/g) || []).length);
        if (a.length) return ' | ' + a.join(' | ').replace(/\n/g, ' ') + ' | ' + nl;
        return (/^<\/?(?:b|i|em|strong|a|span|br|small)\b/i.test(t) ? ' ' : ' | ') + nl;
      });
    // Saetze laufen im Quelltext ueber Zeilen: Zeile des Anfangs behalten
    const out = []; let line = 1;
    s.split('|').forEach(function (p) {
      const lead = p.match(/^\s*/)[0], t = decode(p).replace(/\s+/g, ' ').trim();
      if (t) out.push({ line: line + (lead.match(/\n/g) || []).length, text: t });
      line += (p.match(/\n/g) || []).length;
    });
    return out;
  }
  s = s.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/<!--[\s\S]*?-->/g, blank);
  return s.split('\n').map(function (l, i) {
    return { line: i + 1, text: decode(l.replace(/^\s*\/\/.*$/, '').replace(/([;{},)\s])\/\/\s.*$/, '$1').replace(/<\/?(?:b|i|em|strong|a|span)\b[^<>]*>/gi, ' ')).replace(/\s+/g, ' ').trim() };
  }).filter(function (x) { return x.text; });
}

/** -> [{ rule, match, line, text, hilfe }] */
function check(src, file) {
  const hits = [];
  segments(src, file || 'text.txt').forEach(function (g) {
    RULES.forEach(function (r) {
      const re = new RegExp(r.re.source, 'gi'); let m;
      while ((m = re.exec(g.text))) {
        const before = g.text.slice(0, m.index).split(/[.!?;|"'`](?:\s|$)|[„“<>]/).pop();
        if (r.neg && NEG.test(before.slice(-90))) continue;
        hits.push({ rule: r.id, match: m[0], line: g.line, hilfe: r.hilfe, text: g.text.slice(Math.max(0, m.index - 60), m.index + m[0].length + 60).trim() });
      }
    });
  });
  return hits;
}

/** files: [{ name, src }], known: [{ datei, stelle, anzahl, grund }] -> { neu, bekannt, erledigt } */
function compare(files, known) {
  const list = known || [], n = list.map(function () { return 0; }), neu = [], bekannt = [];
  files.forEach(function (f) {
    check(f.src, f.name).forEach(function (h) {
      const i = list.findIndex(function (k) { return k.datei === f.name && k.stelle.toLowerCase() === h.match.toLowerCase(); });
      h.file = f.name;
      if (i >= 0 && ++n[i] <= list[i].anzahl) bekannt.push(h); else neu.push(h);
    });
  });
  return { neu: neu, bekannt: bekannt, erledigt: list.filter(function (k, i) { return n[i] < k.anzahl; }) };
}
function report(r) {
  return r.neu.map(function (h) { return '✗ ' + h.file + ':' + h.line + ' [' + h.rule + '] „' + h.match + '“\n    … ' + h.text + ' …\n    ' + h.hilfe; })
    .concat(r.erledigt.map(function (k) { return '✗ Bekannte Stelle kommt seltener vor, Eintrag anpassen oder löschen: ' + k.datei + ' „' + k.stelle + '“ (' + k.anzahl + ')'; })).join('\n');
}
module.exports = { RULES: RULES, check: check, compare: compare, report: report };

if (require.main === module) {
  const a = process.argv.slice(2), i = a.indexOf('--bekannt');
  const known = i >= 0 ? JSON.parse(fs.readFileSync(a.splice(i, 2)[1], 'utf8')) : [];
  if (!a.length) { console.error('Aufruf: node pruefe-text.js [--bekannt liste.json] datei …'); process.exit(2); }
  const r = compare(a.map(function (f) { return { name: path.relative(process.cwd(), path.resolve(f)), src: fs.readFileSync(f, 'utf8') }; }), known);
  if (r.neu.length || r.erledigt.length) { console.error(report(r)); process.exit(1); }
  console.log('Textprüfung: ' + a.length + ' Dateien, nichts Neues' + (r.bekannt.length ? ', ' + r.bekannt.length + ' bekannte Stellen' : '') + '.');
}
