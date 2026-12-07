# FreeStreaming

Der GitHub-Stand ist eine Migration des bestehenden Floot-Projekts – keine Neuentwicklung und kein Redesign.

## Übernommene Floot-Quelldateien

- `pages/_index.tsx` – vollständige React-Oberfläche mit Startseite, Katalog, Detailansichten, Staffeln/Episoden, Player-Zustand, Download-Center, Merkliste und Prinzipien
- `pages/_index.module.css` – originales Seitenlayout und responsive Gestaltung
- `helpers/catalog.tsx` – vollständiger Katalog mit 34 Einträgen, Metadaten, Besetzung, Beschreibungen, Poster-URLs und Quellen
- `base.css` – originale Farb- und Typografievariablen

Die vier Quelldateien wurden aus dem Floot-Projekt übernommen. Ergänzt wurden nur die nötigen Vite-/React-Einstiegs- und Build-Dateien, damit derselbe Quellstand auf GitHub Pages gebaut werden kann.

## Lokal starten

```bash
npm install
npm run dev
```

Produktionsbuild:

```bash
npm run build
npm run preview
```

## GitHub Pages

Jeder Push auf `main` startet automatisch den Workflow unter `.github/workflows/pages.yml`. Er baut die React-Anwendung mit Vite und veröffentlicht den Inhalt von `dist`.

Website: https://groot7777.github.io/freestreaming/

## Daten- und Medienstatus

Der Katalog enthält die im Floot-Projekt hinterlegten Daten und externen Poster-Bildadressen. Die Poster werden von den dort angegebenen Ursprungsdiensten geladen; eigenständige Bilddateien waren im Floot-Projekt nicht als Assets hinterlegt.

Die Floot-Oberfläche zeigt Stream- und Download-Aktionen, gibt aber keine erfundenen Medien aus: echte freigegebene Medienmaster und Downloadquellen sind noch nicht angebunden. TVmaze wird für dynamische Serien-/Episodendaten abgefragt, sofern eine passende Abfrage im Katalog hinterlegt ist.

## Hosting

GitHub Pages hostet die Weboberfläche. Es ist kein Medien-CDN und stellt keine Filmdateien bereit.
