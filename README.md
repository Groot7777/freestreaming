# FreeStreaming

Geschichten bleiben. Responsive, statische deutschsprachige Mediathek als GitHub-Pages-Prototyp. Kein Framework, kein Build-Schritt und keine npm-Abhängigkeit.

## Lokal starten

    python3 -m http.server 8080

Dann http://localhost:8080/ öffnen.

## GitHub Pages

Der Workflow unter .github/workflows/pages.yml veröffentlicht bei jedem Push auf main und manuell. In GitHub unter Settings → Pages → Build and deployment muss als Source GitHub Actions gewählt sein. Danach ist die Website unter https://groot7777.github.io/freestreaming/ erreichbar, sobald der erste Workflow erfolgreich abgeschlossen ist.

## Funktionsumfang

- Responsive, helle redaktionelle Oberfläche im Waldgrün-/Cremefarbkonzept.
- 34 Katalogeinträge, einschließlich einzeln geführter Stargate-Serien und Filme.
- Suche, Medientypfilter, Sortierung und Detailansichten.
- Installierbare PWA-Grundlage und Offline-Cache der App-Oberfläche.
- Leeres Medienmanifest als getrennte Quelle für später geprüfte Medienmaster.

## Bewusste Grenzen

Dieser Stand enthält keine Film-/Serienmaster, Posterrechte, CDN-URLs oder Streamingquellen. Wiedergabe und Datei-/App-Offline-Downloads sind deshalb deaktiviert. Die private Medienbibliothek, nativer Downloadmanager, Byte-Range-Fortsetzung und volle MKV-/Mehrspur-Wiedergabe sind noch nicht implementiert. Die Katalogtexte sind Kurzbeschreibungen; Besetzungen, Laufzeiten, Altersfreigaben, Episodenlisten und technische Messwerte müssen anhand verlässlicher Quellen bzw. geprüfter Master ergänzt werden.

Keine Abos, Werbung, Tracking- oder Paywall-Flows. Das Projekt ist ein Website-Prototyp und kein Nachweis bereits abgeschlossener Rechteübertragungen. Rechte an Werken, Musik, Darbietungen, Marken und Artwork müssen einzeln geklärt werden.