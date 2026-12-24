# Portiqo Website: Einstieg für jede Session

Statische Landingpage, Aufbau und Betrieb stehen in `README.md`. Push auf `main` = Livegang auf portiqo.ai.

**Dieses Repo ist öffentlich.** Keine internen Bewertungen, Risiken, Pläne, Nutzerdaten oder Schlüssel in Dateien, Commits oder Pull Requests.

## Texte und neue Funktionen

Vor jeder Änderung an sichtbaren Texten, Bildern, Formularen, Preisen, Messung oder Datenschutzseite den Skill `portiqo-recht` anwenden. Er liegt im Claude-Konto von Alex und im privaten Repo `astump-ux/portfolio-canvas` unter `.claude/skills/portiqo-recht/`. Ist er nicht erreichbar, das sagen und mindestens das hier einhalten:

- Portiqo informiert. Nie einen bestimmten Titel mit einer Handlung (kaufen, halten, verkaufen) oder mit „passt zu dir“ verbinden.
- Keine Versprechen zu Rendite, Sicherheit oder besseren Entscheidungen.
- Beispiele mit erfundenen Firmen und Werten, als Beispiel gekennzeichnet.
- Jede Aussage über die App muss heute stimmen.
- Neue Daten, Anbieter oder Messung: zuerst `de/datenschutz.html` und `privacy.html` (Englisch) ergänzen, Stand-Datum in beiden anpassen.
- Preise, Abo, Werbung mit Partnern: erst nach Entscheidung von Alex.

## Prüfen

```bash
npm run check
```

Meldet neue riskante Formulierungen. Umformulieren statt in `scripts/text-bekannt.json` eintragen. Eintragen nur, wenn die Stelle unkritisch ist, mit Grund. Wird eine bekannte Stelle ersetzt, ihren Eintrag löschen. `scripts/pruefe-text.js` ist eine Kopie aus dem Skill und wird nur dort geändert.

## Ablauf

Eigener Branch vom neuesten `origin/main`. Pull Request, Merge oder Push auf `main` nur, wenn Alex es für die Aufgabe sagt. Commit-Autor: `astump-ux` / `266064780+astump-ux@users.noreply.github.com`. Neue Dateien, die nicht auf die Website gehören, in `.vercelignore` eintragen.
