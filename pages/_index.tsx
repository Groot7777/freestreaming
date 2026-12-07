import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, BookmarkCheck,
  CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp,
  Clapperboard, Clock3, Film, Globe2, Headphones, Info, Leaf, ListFilter,
  Languages, Menu, Play, Search, ShieldCheck, SlidersHorizontal, Sparkles, Subtitles,
  Users, Volume2, X,
} from "lucide-react";
import { catalog } from "../helpers/catalog";
import styles from "./_index.module.css";

type View = "home" | "catalog" | "detail" | "player" | "downloads" | "principles" | "watchlist";
type CatalogItem = (typeof catalog)[number];
type TvEpisode = {
  id: number; name: string; season: number; number: number | null; airdate?: string;
  runtime?: number | null; summary?: string | null; image?: { medium?: string; original?: string } | null;
};
type TvCast = { person?: { name?: string; image?: { medium?: string; original?: string } | null }; character?: { name?: string } };
type TvSeason = {
  id: number; number: number; name?: string; episodeOrder?: number | null;
  premiereDate?: string | null; endDate?: string | null;
  image?: { medium?: string; original?: string } | null; summary?: string | null; url?: string;
};
type TvShow = {
  id: number; name?: string; url?: string; premiered?: string; ended?: string | null;
  image?: { medium?: string; original?: string } | null; averageRuntime?: number | null;
  runtime?: number | null; language?: string; genres?: string[]; status?: string;
  _embedded?: { episodes?: TvEpisode[]; cast?: TvCast[] };
};

const languageNames = ["Originalton", "Deutsch", "English", "Français", "Español", "Português", "العربية", "中文"];
const qualityNames = ["720p HD", "1080p Full HD", "4K UHD", "4K UHD Blu-ray Remux"];
const genres = ["Alle Genres", "Science-Fiction", "Abenteuer", "Action", "Drama", "Animation", "Komödie", "Dokumentation", "Katastrophenfilm", "Fantasy"];

function formatRuntime(value?: string | number | null) {
  if (!value) return "Laufzeit nicht hinterlegt";
  return typeof value === "number" ? `${value} Min.` : value;
}
function episodeRuntime(item: CatalogItem, apiRuntime?: number | null, episodeName?: string) {
  if (item.id === "stargate-sg1" && episodeName?.startsWith("Children of the Gods")) return "120 Min. gesamt · zweiteiliger Pilot";
  const minutes = item.runtime.match(/(\d{2,3})\s*Min/i)?.[1];
  return minutes ? `ca. ${minutes} Min.` : apiRuntime ? `${apiRuntime} Min.` : "Laufzeit nicht hinterlegt";
}
function cleanSummary(value?: string | null) {
  return (value ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}
function Poster({ item, className = "", eager = false }: { item: CatalogItem; className?: string; eager?: boolean }) {
  return (
    <div className={`${styles.posterFrame} ${className}`}>
      {item.poster ? <img src={item.poster} alt={item.posterAlt || `Cover zu ${item.title}`} loading={eager ? "eager" : "lazy"} onError={(event) => { event.currentTarget.style.display = "none"; }} /> : <div className={styles.posterUnavailable}><Film size={25} /><span>KEY ART NOCH NICHT HINTERLEGT</span></div>}
      <span className={styles.posterType}>{item.type === "series" ? "SERIE" : item.type === "film" ? "FILM" : item.type === "documentary" ? "DOKUMENTATION" : "SAMMLUNG"}</span>
    </div>
  );
}
function SectionTitle({ kicker, title, text, action }: { kicker: string; title: string; text?: string; action?: React.ReactNode }) {
  return <div className={styles.sectionTitle}><div><span className={styles.kicker}>{kicker}</span><h2>{title}</h2>{text && <p>{text}</p>}</div>{action}</div>;
}

export default function HomePage() {
  const [view, setView] = useState<View>("home");
  const [selectedId, setSelectedId] = useState("stargate-sg1");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("Alle");
  const [genreFilter, setGenreFilter] = useState("Alle Genres");
  const [sortMode, setSortMode] = useState("Relevanz");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [language, setLanguage] = useState("Originalton");
  const [subtitle, setSubtitle] = useState("Deutsch");
  const [quality, setQuality] = useState("1080p Full HD");
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [episodeLimit, setEpisodeLimit] = useState(60);
  const [tvShow, setTvShow] = useState<TvShow | null>(null);
  const [tvEpisodes, setTvEpisodes] = useState<TvEpisode[]>([]);
  const [tvSeasons, setTvSeasons] = useState<TvSeason[]>([]);
  const [tvCast, setTvCast] = useState<TvCast[]>([]);
  const [tvStatus, setTvStatus] = useState<"idle" | "loading" | "loaded" | "fallback">("idle");
  const [mediaNotice, setMediaNotice] = useState("");

  const selected = catalog.find((item) => item.id === selectedId) ?? catalog[0];
  const franchiseItems = useMemo(() => catalog.filter((item) => item.franchise === selected.franchise && item.id !== selected.id), [selected]);

  useEffect(() => {
    try { setSavedIds(JSON.parse(localStorage.getItem("freestreaming-watchlist") || "[]")); } catch { setSavedIds([]); }
  }, []);
  useEffect(() => {
    try { localStorage.setItem("freestreaming-watchlist", JSON.stringify(savedIds)); } catch { /* local save is optional */ }
  }, [savedIds]);

  useEffect(() => {
    setTvShow(null); setTvEpisodes([]); setTvSeasons([]); setTvCast([]); setTvStatus("idle"); setSelectedSeason(1); setEpisodeLimit(60);
    if (!selected.tvmazeQuery) return;
    const controller = new AbortController();
    setTvStatus("loading");
    const url = `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(selected.tvmazeQuery)}&embed[]=cast&embed[]=episodes`;
    fetch(url, { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Seriendaten nicht erreichbar"); return response.json(); })
      .then((data: TvShow) => {
        setTvShow(data); setTvEpisodes(data._embedded?.episodes ?? []); setTvCast(data._embedded?.cast ?? []); setTvStatus("loaded");
        fetch(`https://api.tvmaze.com/shows/${data.id}/seasons`, { signal: controller.signal })
          .then((response) => { if (!response.ok) throw new Error("Staffeldaten nicht erreichbar"); return response.json(); })
          .then((rows: TvSeason[]) => setTvSeasons(rows))
          .catch((error: Error) => { if (error.name !== "AbortError") setTvSeasons([]); });
      })
      .catch((error: Error) => { if (error.name !== "AbortError") setTvStatus("fallback"); });
    return () => controller.abort();
  }, [selected.id]);

  const filteredCatalog = useMemo(() => {
    let rows = catalog.filter((item) => {
      const haystack = [item.title, item.originalTitle, item.franchise, item.year, item.creator, item.director, ...(item.cast ?? []), ...(item.genres ?? [])].join(" ").toLowerCase();
      const matchSearch = haystack.includes(search.toLowerCase());
      const matchType = typeFilter === "Alle" || (typeFilter === "Serien" && item.type === "series") || (typeFilter === "Filme" && item.type === "film") || (typeFilter === "Dokumentationen" && item.type === "documentary") || (typeFilter === "Sammlungen" && item.type === "collection");
      const matchGenre = genreFilter === "Alle Genres" || item.genres?.includes(genreFilter);
      const matchSaved = view !== "watchlist" || savedIds.includes(item.id);
      return matchSearch && matchType && matchGenre && matchSaved;
    });
    if (sortMode === "A–Z") rows = [...rows].sort((a, b) => a.title.localeCompare(b.title, "de"));
    if (sortMode === "Neu zuerst") rows = [...rows].sort((a, b) => (b.year || "").localeCompare(a.year || ""));
    return rows;
  }, [search, typeFilter, genreFilter, sortMode, view, savedIds]);

  const seasons = useMemo(() => {
    let rows: Array<{ season: number; count: number; start?: string | null; end?: string | null; image?: string; summary: string; url?: string; status: "released" | "announced"; location?: string }> = [];
    if (tvSeasons.length) {
      rows = tvSeasons.map((row) => ({
        season: row.number,
        count: selected.id === "stargate-sg1" && row.number === 1 ? 22 : row.episodeOrder ?? tvEpisodes.filter((episode) => episode.season === row.number).length,
        start: row.premiereDate,
        end: row.endDate,
        image: row.image?.original || row.image?.medium,
        summary: cleanSummary(row.summary),
        url: row.url,
        status: "released",
      }));
    } else {
      const fromApi = [...new Set(tvEpisodes.map((episode) => episode.season))].sort((a, b) => a - b);
      if (fromApi.length) {
        rows = fromApi.map((season) => ({ season, count: tvEpisodes.filter((episode) => episode.season === season).length, start: undefined, end: undefined, image: tvShow?.image?.original, summary: "", url: undefined, status: "released" }));
      } else {
        rows = Array.from({ length: selected.seasons ?? 0 }, (_, index) => ({ season: index + 1, count: selected.seasonSummary?.[index] ?? 0, start: undefined, end: undefined, image: selected.poster, summary: "", url: undefined, status: "released" }));
      }
    }
    const upcoming = (selected.futureSeasons ?? []).map((season) => ({
      season: season.number,
      count: season.count ?? 0,
      start: season.releaseDate,
      end: undefined,
      image: selected.poster,
      summary: season.summary,
      url: undefined,
      status: "announced" as const,
      location: season.location,
    }));
    return [...rows, ...upcoming];
  }, [tvEpisodes, tvSeasons, tvShow, selected]);
  const seasonEpisodes = useMemo(() => { const rows = tvEpisodes.filter((episode) => episode.season === selectedSeason).sort((a, b) => (a.number ?? 0) - (b.number ?? 0)); if (selected.id === "stargate-sg1" && selectedSeason === 1) return rows.flatMap((episode) => episode.name === "Children of the Gods" ? [{ ...episode, id: -1001, number: 1, name: "Children of the Gods (1)", summary: "Teil 1 des zweiteiligen Pilotfilms. Der Angriff durch das Stargate führt zur Reaktivierung des Stargate-Programms.", runtime: 120 }, { ...episode, id: -1002, number: 2, name: "Children of the Gods (2)", summary: "Teil 2 des Pilotfilms. SG-1 verfolgt Apophis nach Chulak und nimmt Teal’c in das Team auf.", runtime: 120 }] : episode.number && episode.number > 1 ? [{ ...episode, number: episode.number + 1 }] : [episode]); return rows; }, [tvEpisodes, selectedSeason, selected.id]);
  const uniqueFranchiseCount = 24;
  const castEntries: TvCast[] = tvCast.length ? tvCast : (selected.cast ?? []).map((name) => ({ person: { name }, character: undefined }));
  const currentSeason = seasons.find((season) => season.season === selectedSeason);
  const sourceUrl = tvShow?.url || selected.sourceUrl;
  const isSaved = savedIds.includes(selected.id);

  const navigate = (next: View) => { setView(next); setMobileMenu(false); setMediaNotice(""); window.scrollTo({ top: 0, behavior: "instant" }); };
  const openTitle = (id: string) => { setSelectedId(id); setLanguage("Originalton"); setQuality("1080p Full HD"); setSubtitle("Deutsch"); setMediaNotice(""); setView("detail"); setMobileMenu(false); window.scrollTo({ top: 0, behavior: "instant" }); };
  const toggleSaved = (id: string) => setSavedIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  const requestMedia = (kind: "Stream" | "Download") => setMediaNotice(kind === "Stream" ? "Für diesen Titel ist noch kein freigegebener Medienmaster mit Stream-Manifest hinterlegt. Die Wiedergabe wird aktiviert, sobald Bild- und Tonmaster technisch und rechtlich freigegeben sind." : "Der DRM-freie Download wird aktiviert, sobald die geprüfte Masterdatei und ihre Metadaten eingebunden sind. Es wird keine leere oder erfundene Datei ausgegeben.");

  const card = (item: CatalogItem, index: number) => (
    <article className={styles.mediaCard} key={item.id}>
      <button className={styles.cardCoverButton} onClick={() => openTitle(item.id)} aria-label={`${item.title} öffnen`}><Poster item={item} /></button>
      <div className={styles.cardMeta}><span>{item.year}</span><span>{item.type === "series" ? `${item.seasons ?? "–"} Staffeln` : formatRuntime(item.runtime)}</span></div>
      <button className={styles.cardTitle} onClick={() => openTitle(item.id)}>{item.title}</button>
      <div className={styles.cardGenre}>{item.genres?.slice(0, 2).join(" · ") || item.franchise}</div>
      <button className={`${styles.cardSave} ${savedIds.includes(item.id) ? styles.cardSaveActive : ""}`} onClick={() => toggleSaved(item.id)} aria-label={savedIds.includes(item.id) ? "Aus Merkliste entfernen" : "Zur Merkliste hinzufügen"}>{savedIds.includes(item.id) ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}</button>
    </article>
  );

  return (
    <>
      <title>FreeStreaming — Filme, Serien und Dokumentationen. Für immer frei.</title>
      <meta name="description" content="Das kostenlose Medienarchiv: Filme, Serien und Dokumentationen in Originalfassung, Synchronfassungen, bester verfügbarer Qualität und mit DRM-freien Downloads." />
      <div className={styles.siteShell}>
        <div className={styles.announcement}><span><Leaf size={13} /> MEDIENKULTUR MIT LANGER HALTBARKEIT</span><span>KEIN ABO · KEINE WERBUNG · KEIN TRACKING</span></div>
        <header className={styles.header}>
          <button className={styles.brand} onClick={() => navigate("home")} aria-label="FreeStreaming Startseite"><span className={styles.brandMark}><i /><i /><i /></span><span>free<span>streaming</span><small>GMBH</small></span></button>
          <nav className={`${styles.navigation} ${mobileMenu ? styles.navigationOpen : ""}`} aria-label="Hauptnavigation">
            <button className={view === "home" ? styles.navCurrent : ""} onClick={() => navigate("home")}>Startseite</button>
            <button className={view === "catalog" || view === "detail" ? styles.navCurrent : ""} onClick={() => navigate("catalog")}>Filme & Serien</button>
            <button className={view === "downloads" ? styles.navCurrent : ""} onClick={() => navigate("downloads")}>Download-Center</button>
            <button className={view === "watchlist" ? styles.navCurrent : ""} onClick={() => navigate("watchlist")}>Merkliste <span>{savedIds.length || ""}</span></button>
            <button className={view === "principles" ? styles.navCurrent : ""} onClick={() => navigate("principles")}>Unser Prinzip</button>
          </nav>
          <div className={styles.headerActions}><button onClick={() => navigate("catalog")} aria-label="Suche öffnen"><Search size={19} /></button><button className={styles.mobileMenu} onClick={() => setMobileMenu((open) => !open)} aria-label="Menü öffnen">{mobileMenu ? <X size={21} /> : <Menu size={21} />}</button></div>
        </header>

        {view === "home" && (
          <main>
            <section className={styles.hero}>
              <div className={styles.heroTextBlock}>
                <span className={styles.heroEyebrow}><span /> DAS MEDIENARCHIV DER NÄCHSTEN GENERATION</span>
                <h1>Gute Geschichten<br /><em>bleiben.</em></h1>
                <p>Filme, Serien und Dokumentationen. Kostenlos, in zahlreichen Sprachfassungen und mit Downloads, die du wirklich behalten kannst.</p>
                <div className={styles.heroButtons}><button className={styles.primaryButton} onClick={() => navigate("catalog")}>Archiv entdecken <ArrowRight size={17} /></button><button className={styles.quietButton} onClick={() => navigate("principles")}>Warum kostenlos? <ArrowUpRight size={16} /></button></div>
                <div className={styles.heroFacts}><div><strong>0 €</strong><span>IMMER KOSTENLOS</span></div><div><strong>{uniqueFranchiseCount}</strong><span>PORTFOLIO-BEREICHE</span></div><div><strong>8</strong><span>SPRACHFASSUNGEN INKL. OV</span></div></div>
              </div>
              <div className={styles.heroVisual}>
                <button className={styles.heroMainPoster} onClick={() => openTitle("stargate-sg1")} aria-label="Stargate SG-1 öffnen"><Poster item={catalog.find((item) => item.id === "stargate-sg1")!} eager /><span className={styles.heroPlay}><Play size={20} fill="currentColor" /></span></button>
                <div className={styles.heroImageRail}><button onClick={() => openTitle("stargate-atlantis")}><Poster item={catalog.find((item) => item.id === "stargate-atlantis")!} /></button><button onClick={() => openTitle("stargate-universe")}><Poster item={catalog.find((item) => item.id === "stargate-universe")!} /></button></div>
                <div className={styles.heroImageCaption}><span>IM FOKUS / STARGATE-UNIVERSUM</span><span>01 — 08 WERKE</span></div>
              </div>
            </section>

            <section className={styles.valuesBar}><div><ShieldCheck size={21} /><span><strong>Keine Bezahlschranke</strong><small>Kein Abo. Keine Werbung.</small></span></div><div><ArrowDownToLine size={21} /><span><strong>Du behältst deine Dateien</strong><small>DRM-frei und offline nutzbar.</small></span></div><div><Globe2 size={21} /><span><strong>Für viele Sprachen gemacht</strong><small>OV, OMU und sieben Synchronfassungen.</small></span></div><div><Leaf size={21} /><span><strong>Bewusst statt verschwenderisch</strong><small>Kein Autoplay. Qualität selbst wählen.</small></span></div></section>

            <section className={styles.contentSection}>
              <SectionTitle kicker="DAS STARGATE-UNIVERSUM" title="Eine Welt. Viele Geschichten." text="Serien, Filme und Spin-offs bekommen jeweils einen eigenen Eintrag – mit Staffeln, Episoden, Besetzung und Produktionsdaten." action={<button className={styles.inlineLink} onClick={() => { setSearch("Stargate"); navigate("catalog"); }}>Alle Stargate-Titel <ArrowRight size={16} /></button>} />
              <div className={styles.mediaRail}>{catalog.filter((item) => item.franchise === "Stargate").map(card)}</div>
            </section>

            <section className={`${styles.contentSection} ${styles.softSection}`}>
              <SectionTitle kicker="FILM- UND SERIENARCHIV" title="Was möchtest du sehen?" text="Ein kuratierter Einstieg in die ausgewählten Filmwelten, Serien und Dokumentationen." action={<button className={styles.inlineLink} onClick={() => navigate("catalog")}>Gesamtes Archiv <ArrowRight size={16} /></button>} />
              <div className={styles.categoryTiles}><button onClick={() => { setTypeFilter("Filme"); navigate("catalog"); }}><span>01 / FILM</span><strong>Große Leinwand.<br />Freie Wahl.</strong><small>Franchises, Klassiker und Kinoereignisse</small><ArrowUpRight size={20} /></button><button onClick={() => { setTypeFilter("Serien"); navigate("catalog"); }}><span>02 / SERIE</span><strong>Staffel für Staffel.<br />Ohne Lücken.</strong><small>Staffeln, Folgen und Bonusmaterial</small><ArrowUpRight size={20} /></button><button onClick={() => { setTypeFilter("Dokumentationen"); navigate("catalog"); }}><span>03 / DOKU</span><strong>Echte Menschen.<br />Echte Geschichten.</strong><small>Feuerwehr, Bergrettung und Flughafen</small><ArrowUpRight size={20} /></button></div>
            </section>

            <section className={styles.contentSection}>
              <SectionTitle kicker="DOKUMENTARISCHES ARCHIV" title="Mittendrin. Ganz nah dran." text="Feuer & Flamme, In höchster Not und Mittendrin – Flughafen Frankfurt mit vollständigen Interviews und Einblicken hinter die Produktion." action={<button className={styles.inlineLink} onClick={() => { setTypeFilter("Dokumentationen"); navigate("catalog"); }}>Dokumentationen ansehen <ArrowRight size={16} /></button>} />
              <div className={styles.mediaRail}>{catalog.filter((item) => item.type === "documentary").map(card)}</div>
            </section>

            <section className={styles.languageSection}><div><span className={styles.kicker}>EIN STANDARD FÜR JEDEN TITEL</span><h2>Original bleibt original.<br /><em>Verstehen darf jeder.</em></h2><p>Die Originalfassung bleibt unangetastet. Dazu kommen vollständige Synchronfassungen in Deutsch, Englisch, Französisch, Spanisch, Portugiesisch, Arabisch und Mandarin – samt Untertiteln und lokalisierten Einblendungen.</p><button className={styles.textArrow} onClick={() => navigate("principles")}>Sprach- und Editionsstandard ansehen <ArrowRight size={16} /></button></div><div className={styles.languageSheet}><div className={styles.languageSheetTop}><span>TONSPUREN / AUDIO</span><span>08 VERSIONEN</span></div>{languageNames.map((name, index) => <div className={styles.languageLine} key={name}><span>{String(index + 1).padStart(2, "0")}</span><strong>{name}</strong><small>{index === 0 ? "OV" : "DUB"}</small></div>)}<p><b>OMU</b> bedeutet Originalton mit Untertiteln – keine zusätzliche Synchronspur.</p></div></section>

            <section className={styles.qualitySection}><div><span className={styles.kicker}>BILD & TON</span><h2>So gut wie der Master.</h2><p>Du entscheidest, wie du schauen und hören möchtest. Die Website zeigt nur die Formate, die für den jeweiligen Titel tatsächlich vorliegen.</p></div><div className={styles.qualityGrid}><span>720p <small>HD</small></span><span>1080p <small>FULL HD</small></span><span>4K <small>UHD</small></span><span>REMUX <small>DISC-MASTER</small></span><span>HDR10 · HDR10+ · DOLBY VISION</span><span>LOSSLESS AUDIO · MEHRKANAL</span></div></section>

            <section className={styles.ecoSection}><div className={styles.ecoLeaf}><Leaf size={38} /></div><div><span className={styles.kicker}>NACHHALTIGER MEDIENKONSUM</span><h2>Bewusst nutzen.<br /><em>Selbst entscheiden.</em></h2><p>Keine automatisch startenden Trailer, keine endlosen Autoplay-Ketten, keine versteckten Tracker. Du wählst Bildqualität und Tonspur selbst und kannst Inhalte offline nutzen. Wir versprechen keine erfundenen CO₂-Einsparungen – sondern eine Plattform, die unnötige Nutzung vermeidet und Medien langfristig zugänglich macht.</p></div></section>
          </main>
        )}

        {(view === "catalog" || view === "watchlist") && (
          <main className={styles.pageWrap}>
            <div className={styles.pageHeading}><span className={styles.kicker}>{view === "watchlist" ? "DEINE AUSWAHL" : "FREESTREAMING / MEDIENARCHIV"}</span><h1>{view === "watchlist" ? "Deine Merkliste." : "Finde deine Geschichte."}</h1><p>{view === "watchlist" ? "Lokal auf diesem Gerät gespeichert. Ohne Konto und ohne Registrierung." : "Durchsuche Filme, Serien und Dokumentationen – mit echten Covermotiven und den wichtigsten Werkdaten auf einen Blick."}</p></div>
            <div className={styles.catalogSearch}><Search size={19} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Titel, Originaltitel, Schauspieler, Genre oder Jahr suchen …" /><span>{filteredCatalog.length} TITEL</span></div>
            <div className={styles.catalogToolbar}><div className={styles.filterButtons}>{["Alle", "Filme", "Serien", "Dokumentationen", "Sammlungen"].map((filter) => <button key={filter} onClick={() => setTypeFilter(filter)} className={typeFilter === filter ? styles.filterSelected : ""}>{filter}</button>)}</div><button className={styles.filterToggle} onClick={() => setShowFilters((value) => !value)}><SlidersHorizontal size={16} /> Filter & Sortierung <ChevronDown size={15} /></button></div>
            {showFilters && <div className={styles.advancedFilters}><label>Genre<select value={genreFilter} onChange={(event) => setGenreFilter(event.target.value)}>{genres.map((genre) => <option key={genre}>{genre}</option>)}</select></label><label>Sortierung<select value={sortMode} onChange={(event) => setSortMode(event.target.value)}><option>Relevanz</option><option>A–Z</option><option>Neu zuerst</option></select></label><button onClick={() => { setGenreFilter("Alle Genres"); setTypeFilter("Alle"); setSortMode("Relevanz"); setSearch(""); }}>Alles zurücksetzen</button></div>}
            <div className={styles.catalogGrid}>{filteredCatalog.map(card)}</div>
            {filteredCatalog.length === 0 && <div className={styles.noResults}><Search size={25} /><strong>Keine passenden Titel gefunden.</strong><span>Suchbegriff oder Filter ändern.</span><button onClick={() => { setSearch(""); setTypeFilter("Alle"); setGenreFilter("Alle Genres"); }}>Filter zurücksetzen</button></div>}
            <p className={styles.catalogFootnote}><Info size={15} /> 24 vereinbarte Rechtepakete bilden die Portfolioauswahl; einzelne Filme, Serien, Spin-offs und Staffeln werden als eigene Werkeinträge geführt. Geplante Akquisitionen sind nicht als bereits abgeschlossen gekennzeichnet.</p>
          </main>
        )}

        {view === "detail" && (
          <main className={styles.pageWrap}>
            <button className={styles.backButton} onClick={() => navigate("catalog")}><ArrowLeft size={16} /> Zurück zum Archiv</button>
            <section className={styles.detailHero}>
              <div className={styles.detailCover}><Poster item={selected} eager /><a href={selected.posterSourceUrl} target="_blank" rel="noreferrer">Coverquelle: {selected.posterSource || "Externe Bildquelle"} <ArrowUpRight size={12} /></a></div>
              <div className={styles.detailIntro}><span className={styles.kicker}>{selected.franchise.toUpperCase()} · {selected.type === "series" ? "FERNSEHSERIE" : selected.type === "film" ? "KINOFILM" : selected.type === "documentary" ? "DOKUMENTATION" : "WERKSAMMLUNG"}</span><h1>{selected.title}</h1>{selected.originalTitle !== selected.title && <div className={styles.originalTitle}>Originaltitel: {selected.originalTitle}</div>}<p>{selected.summary}</p>
                <div className={styles.detailQuickFacts}><div><CalendarDays size={16} /><span><strong>{selected.year}</strong><small>JAHR / ZEITRAUM</small></span></div><div><Clock3 size={16} /><span><strong>{formatRuntime(selected.runtime || tvShow?.averageRuntime)}</strong><small>LAUFZEIT</small></span></div>{selected.seasons && <div><Film size={16} /><span><strong>{selected.seasons} Staffeln</strong><small>{selected.episodes ?? tvEpisodes.length ?? "–"} FOLGEN / EPISODEN</small></span></div>}<div><Globe2 size={16} /><span><strong>{selected.country}</strong><small>PRODUKTIONSLAND</small></span></div></div>
                <div className={styles.statusLine}><span className={selected.status === "scenario-owned" ? styles.ownedStatus : styles.targetStatus}>{selected.status === "scenario-owned" ? "BESTANDSKERN IM SZENARIO" : "GEPLANTER ARCHIVZUGANG"}</span><span>MEDIENMASTER NOCH NICHT VERKNÜPFT</span></div>
                <div className={styles.detailButtons}><button className={styles.primaryButton} onClick={() => navigate("player")}><Play size={16} fill="currentColor" /> Jetzt ansehen</button><button className={styles.secondaryButton} onClick={() => navigate("downloads")}><ArrowDownToLine size={16} /> Download-Optionen</button><button className={`${styles.saveButton} ${isSaved ? styles.saveButtonActive : ""}`} onClick={() => toggleSaved(selected.id)}>{isSaved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}{isSaved ? "Gemerkt" : "Merken"}</button></div>
              </div>
            </section>

            <section className={styles.detailBodyGrid}><div className={styles.detailMainCol}>
              <div className={styles.dataSection}><div className={styles.subhead}><span className={styles.kicker}>WERKDATEN</span><h2>Auf einen Blick.</h2></div><div className={styles.dataGrid}><div><small>Format</small><strong>{selected.type === "series" ? "Serie" : selected.type === "film" ? "Spielfilm" : selected.type === "documentary" ? "Dokumentarserie" : "Filmografie / Sammlung"}</strong></div><div><small>Genre</small><strong>{selected.genres?.join(" · ") || "Nicht hinterlegt"}</strong></div><div><small>Originalsprache</small><strong>{selected.language || "Nicht hinterlegt"}</strong></div><div><small>Land</small><strong>{selected.country}</strong></div><div><small>Altersfreigabe</small><strong>{selected.age}</strong></div><div><small>Ersteller / Creator</small><strong>{selected.creator || "Nicht zutreffend / nicht hinterlegt"}</strong></div><div><small>Regie</small><strong>{selected.director || "Je Folge unterschiedlich"}</strong></div><div><small>Drehbuch</small><strong>{selected.writers || "Je Folge unterschiedlich"}</strong></div></div></div>
              <div className={styles.castSection}><div className={styles.subhead}><span className={styles.kicker}>{selected.peopleLabel ? "BEGLEITETE PERSONEN / EINHEITEN" : "BESETZUNG"}</span><h2>{selected.peopleLabel ? "Im Mittelpunkt." : "Schauspieler & Mitwirkende."}</h2></div><div className={styles.castNames}>{castEntries.map((entry, index) => <span key={`${entry.person?.name || "person"}-${index}`}><Users size={14} /><b>{entry.person?.name}</b>{entry.character?.name && <small>als {entry.character.name}</small>}</span>)}</div>{tvStatus === "loading" && <p className={styles.dataLoading}>Besetzungsdaten werden abgefragt …</p>}{tvStatus === "loaded" && <p className={styles.sourceCredit}>Serienbesetzung: <a href="https://www.tvmaze.com" target="_blank" rel="noreferrer">TVmaze (CC BY-SA)</a></p>}</div>
              {(selected.type === "series" || selected.type === "documentary") && <div className={styles.seasonSection}><div className={styles.subhead}><span className={styles.kicker}>STAFFELN & EPISODEN</span><h2>Folge für Folge.</h2><p>Jede Staffel als eigener Abschnitt – mit Cover, Erstausstrahlungszeitraum und Episodenliste. Die Daten werden bei verfügbaren Serien laufend aus dem Serienkatalog ergänzt.</p></div><div className={styles.seasonPicker}><label>Staffel auswählen<select value={selectedSeason} onChange={(event) => { setSelectedSeason(Number(event.target.value)); setEpisodeLimit(60); }}>{seasons.map((item) => <option key={item.season} value={item.season}>Staffel {item.season} · {item.count || "–"} Folgen</option>)}</select><ChevronDown size={16} /></label><span>{tvStatus === "loaded" ? "EPISODENLISTE LIVE GELADEN" : tvStatus === "loading" ? "DATEN WERDEN GELADEN" : `${selected.episodes ?? "–"} EPISODEN GESAMT`}</span></div><div className={styles.seasonGrid}>{seasons.map((season) => <button key={season.season} className={`${styles.seasonCard} ${selectedSeason === season.season ? styles.seasonCardActive : ""}`} onClick={() => { setSelectedSeason(season.season); setEpisodeLimit(60); }}>{season.image && <img src={season.image} alt={`Cover Staffel ${season.season}`} loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} />}<span><b>STAFFEL {season.season}</b><strong>{season.count || "–"} FOLGEN</strong><small>{season.start ? (season.start.length === 4 ? season.start : new Date(`${season.start}T12:00:00`).toLocaleDateString("de-DE", { year: "numeric" })) : "Jahr nicht hinterlegt"}{season.end && season.end.slice(0, 4) !== season.start?.slice(0, 4) ? ` – ${new Date(`${season.end}T12:00:00`).toLocaleDateString("de-DE", { year: "numeric" })}` : ""}{season.status === "announced" ? " · ANGEKÜNDIGT" : ""}{season.location ? ` · ${season.location}` : ""}</small></span></button>)}</div>{currentSeason?.summary && <p className={styles.seasonSummary}>{currentSeason.summary}</p>}{selected.id === "stargate-sg1" && selectedSeason === 1 && <p className={styles.seasonSummary}>Pilot-Zählung: TVmaze führt „Children of the Gods“ als einen 120-Minuten-Eintrag. Diese Ansicht teilt ihn in zwei Episoden auf, wie es bei anderen Veröffentlichungen und Staffellisten üblich ist. Deshalb werden hier 22 Einträge angezeigt. <a href="https://paramount.originals.watch/media/1962/stargate-sg1/season/1" target="_blank" rel="noreferrer">Vergleich: Paramount+ Episodenliste</a>.</p>}{tvEpisodes.length ? <div className={styles.episodeList}>{seasonEpisodes.slice(0, episodeLimit).map((episode) => <article className={styles.episodeRow} key={episode.id}><div className={styles.episodeNumber}>{String(episode.number ?? "–").padStart(2, "0")}</div>{episode.image?.medium ? <img src={episode.image.medium} alt="" loading="lazy" /> : <div className={styles.episodeImageFallback}><Film size={18} /></div>}<div className={styles.episodeText}><strong>{episode.name}</strong><p>{cleanSummary(episode.summary) || "Für diese Episode liegt noch keine Kurzbeschreibung vor."}</p><small>{episode.airdate ? new Date(`${episode.airdate}T12:00:00`).toLocaleDateString("de-DE") : "Ausstrahlungsdatum nicht hinterlegt"} · {episodeRuntime(selected, episode.runtime, episode.name)}</small></div><button className={styles.episodePlay} onClick={() => navigate("player")} aria-label={`Episode ${episode.number} ansehen`}><Play size={16} /></button></article>)}{seasonEpisodes.length > episodeLimit && <button className={styles.showMore} onClick={() => setEpisodeLimit((limit) => limit + 60)}>Weitere Folgen anzeigen <ChevronDown size={15} /></button>}</div> : <div className={styles.episodeFallback}>{currentSeason?.status === "announced" ? currentSeason.summary : tvStatus === "loading" ? "Episodendaten werden von TVmaze geladen …" : `Für Staffel ${selectedSeason} ist die Episodenliste noch nicht synchronisiert. Die Staffelangabe ist ein redaktioneller Bestandswert; einzelne Folgen werden nach Abgleich der Episodenmetadaten ergänzt.`}</div>}{tvShow?.url && <p className={styles.sourceCredit}>Serien-, Staffel- und Episodendaten: <a href={tvShow.url} target="_blank" rel="noreferrer">TVmaze (CC BY-SA)</a>. Daten können sich ändern und werden bei Bedarf abgeglichen.</p>}</div>}
              <div className={styles.bonusSection}><div className={styles.subhead}><span className={styles.kicker}>EDITION & BONUS</span><h2>Mehr als die Hauptfassung.</h2><p>Unser Editionsstandard umfasst – soweit Material und Rechte verfügbar sind – die vollständigen Produktionsarchive und Zusatzinhalte.</p></div><ul>{selected.bonus?.map((bonus) => <li key={bonus}><Check size={16} />{bonus}</li>)}<li><Languages size={16} />Alle Bonusinhalte ebenfalls mit OV, Synchronfassungen und Untertiteln</li></ul></div>
              {franchiseItems.length > 0 && <div className={styles.relatedSection}><SectionTitle kicker={`MEHR AUS ${selected.franchise.toUpperCase()}`} title="Das gehört zusammen." /><div className={styles.relatedRail}>{franchiseItems.map(card)}</div></div>}
            </div><aside className={styles.detailSideCol}><div className={styles.sidePanel}><span className={styles.kicker}>SPRACHEN / AUDIO</span><h3>Deine Fassung.</h3><label>Tonspur<select value={language} onChange={(event) => setLanguage(event.target.value)}>{languageNames.map((value) => <option key={value}>{value}</option>)}</select></label><label>Untertitel<select value={subtitle} onChange={(event) => setSubtitle(event.target.value)}>{["Aus", ...languageNames.filter((value) => value !== "Originalton")].map((value) => <option key={value}>{value}</option>)}</select></label><div className={styles.sideHint}><Subtitles size={15} /> OV, OMU und vollständige Synchronfassungen gemäß FreeStreaming-Standard. Tatsächliche Verfügbarkeit je Master.</div></div><div className={styles.sidePanel}><span className={styles.kicker}>BILDQUALITÄT</span><h3>So möchtest du schauen.</h3><label>Auflösung<select value={quality} onChange={(event) => setQuality(event.target.value)}>{qualityNames.map((value) => <option key={value}>{value}</option>)}</select></label><div className={styles.techPills}><span>HDR10</span><span>HDR10+</span><span>DOLBY VISION</span><span>LOSSLESS</span></div><small>Nur nach Verfügbarkeit des jeweiligen Masters.</small></div><div className={styles.sidePanel}><span className={styles.kicker}>DATENHERKUNFT</span><h3>Quellen & Redaktion.</h3><p>Werkdaten stammen aus den unten verlinkten Katalogquellen. Laufzeiten, Freigaben und Episodenzahlen können je nach Schnittfassung und Datenbank abweichen.</p>{sourceUrl && <a className={styles.sourceLink} href={sourceUrl} target="_blank" rel="noreferrer">{tvShow?.url ? "TVmaze – Seriendatensatz" : selected.sourceName || "Datenquelle"} <ArrowUpRight size={13} /></a>}{selected.sourceUrl && <a className={styles.sourceLink} href={selected.sourceUrl} target="_blank" rel="noreferrer">{selected.sourceName || "Zusätzliche Quelle"} <ArrowUpRight size={13} /></a>}</div></aside></section>
          </main>
        )}

        {view === "player" && <main className={styles.pageWrap}><button className={styles.backButton} onClick={() => navigate("detail")}><ArrowLeft size={16} /> Zurück zu {selected.title}</button><div className={styles.playerHeading}><div><span className={styles.kicker}>FREESTREAMING PLAYER</span><h1>{selected.title}</h1></div><span className={styles.masterBadge}>MASTER NOCH NICHT VERKNÜPFT</span></div><section className={styles.playerBox}>{selected.streamUrl ? <video src={selected.streamUrl} controls playsInline preload="metadata" /> : <div className={styles.playerUnavailable}><div className={styles.playerLogo}>FS</div><span>FREESTREAMING PLAYER</span><h2>Hier beginnt die Wiedergabe.</h2><p>Der lizenzierte Medienmaster ist für diesen Titel noch nicht eingebunden. Sobald Stream-Manifest und Tonspuren bereitstehen, spielt der Player die ausgewählte Fassung direkt hier ab.</p><div className={styles.playerUnavailableNote}><Info size={16} /> Keine Demo-Schleife, kein fremdes Video – nur der echte Titelmaster.</div></div>}</section><div className={styles.playerControls}><label>TONSPUR<select value={language} onChange={(event) => setLanguage(event.target.value)}>{languageNames.map((value) => <option key={value}>{value}</option>)}</select></label><label>UNTERTITEL<select value={subtitle} onChange={(event) => setSubtitle(event.target.value)}>{["Aus", ...languageNames.filter((value) => value !== "Originalton")].map((value) => <option key={value}>{value}</option>)}</select></label><label>QUALITÄT<select value={quality} onChange={(event) => setQuality(event.target.value)}>{qualityNames.map((value) => <option key={value}>{value}</option>)}</select></label><span><Headphones size={17} /> Audiomix und Kapitelwahl werden titelbezogen eingeblendet.</span></div><div className={styles.playerFoot}><p><ShieldCheck size={15} /> Wiedergabe ohne Tracking. Autoplay bleibt standardmäßig deaktiviert.</p><button className={styles.secondaryButton} onClick={() => navigate("downloads")}><ArrowDownToLine size={16} /> Zur Downloadauswahl</button></div></main>}

        {view === "downloads" && <main className={styles.pageWrap}><div className={styles.pageHeading}><span className={styles.kicker}>DOWNLOAD-CENTER / DRM-FREI</span><h1>Dateien, die bleiben.</h1><p>Originaldateien mit klaren Metadaten, offenen Containern und dauerhafter Offline-Nutzung. Ohne Abo und ohne Registrierung.</p></div><div className={styles.downloadIntro}><div><ArrowDownToLine size={28} /><span><strong>0 € – dauerhaft</strong><small>Kein Bezahlmodell, keine App-Pflicht</small></span></div><p>Wähle einen Titel im Archiv, um seine geplanten Dateiversionen zu sehen. Dateigrößen, Codec, Bitrate, Prüfsummen und Downloadlinks werden erst aus echten, freigegebenen Masters übernommen.</p></div><div className={styles.downloadTitle}><Poster item={selected} /><div><span className={styles.kicker}>AUSGEWÄHLTER TITEL</span><h2>{selected.title}</h2><p>{selected.year} · {formatRuntime(selected.runtime)} · {selected.country}</p><button className={styles.textArrow} onClick={() => navigate("catalog")}>Anderen Titel auswählen <ArrowRight size={15} /></button></div></div><div className={styles.fileTable}><div className={styles.fileTableHead}><span>VERSION</span><span>AUFLÖSUNG</span><span>CONTAINER / TON</span><span>STATUS</span></div>{[["Disc-Master", "4K UHD Blu-ray Remux", "MKV · verlustfrei"],["UHD-Fassung", "4K UHD", "MKV / MP4"],["Full-HD-Fassung", "1080p", "MKV / MP4"],["HD-Fassung", "720p", "MKV / MP4"]].map((row) => <div className={styles.fileTableRow} key={row[0]}><strong>{row[0]}</strong><span>{row[1]}</span><span>{row[2]}</span><span className={styles.filePending}>MASTER AUSSTEHEND</span></div>)}</div><div className={styles.downloadNotes}><div><ShieldCheck size={19} /><strong>Ohne DRM</strong><p>Keine künstliche Gerätesperre und keine Registrierung.</p></div><div><Film size={19} /><strong>Offene Formate</strong><p>MKV, MP4, FLAC sowie Untertitel und Kapitel, wo verfügbar.</p></div><div><Volume2 size={19} /><strong>Original & Synchron</strong><p>Mehrsprachige Tonspuren und Untertitel im selben Release.</p></div></div></main>}

        {view === "principles" && <main className={styles.pageWrap}><div className={styles.pageHeading}><span className={styles.kicker}>DIE IDEE HINTER FREESTREAMING</span><h1>Ein anderes<br /><em>Versprechen.</em></h1><p>Ein gutes Archiv macht Geschichten nicht künstlich knapp. Es sorgt dafür, dass sie zugänglich bleiben.</p></div><div className={styles.principleRows}><article><span>01</span><div><h2>Kein Abo. Keine Werbung. Keine Registrierung.</h2><p>Der Zugang ist kostenlos. Es gibt keine Bezahlstufe, keine Werbeunterbrechung und keinen Zwang, persönliche Daten für ein Konto abzugeben.</p></div></article><article><span>02</span><div><h2>Wir erwerben Rechte statt Zeitfenster.</h2><p>Im Szenario erwirbt FreeStreaming komplette Film- und Serienrechte, damit Verfügbarkeit nicht von kurzlebigen Lizenzverträgen abhängig ist. Geplante Käufe werden transparent von bereits erworbenen Rechten getrennt.</p></div></article><article><span>03</span><div><h2>Du behältst die Datei.</h2><p>DRM-freie Downloads in offenen Formaten, mit Originalton, Synchronspuren, Untertiteln und Metadaten. Das bedeutet dauerhafte Offline-Nutzung, nicht automatisch die Übertragung des Urheberrechts.</p></div></article><article><span>04</span><div><h2>Eine internationale Edition.</h2><p>Originalton, OMU und sieben vollständige Synchronfassungen in Deutsch, Englisch, Französisch, Spanisch, Portugiesisch, Arabisch und Mandarin. Auch Texteinblendungen, Grafiken, Untertitel und Bonusmaterial werden berücksichtigt.</p></div></article><article><span>05</span><div><h2>Das ganze Werk – nicht nur die Hauptfolge.</h2><p>Making-ofs, vollständige Interviews, Produktionsdokumentationen, zusätzliche Szenen und vorhandenes Archivmaterial gehören zur geplanten Edition, soweit Rechte und Quellenlage es zulassen.</p></div></article><article><span>06</span><div><h2>Bewusste Nutzung statt Dauerbeschallung.</h2><p>Kein Autoplay als Standard, Qualität selbst wählen, keine versteckten Tracker und Downloads für die Offline-Nutzung. Aussagen über tatsächliche Energie- oder CO₂-Einsparung machen wir erst mit belastbaren Messwerten.</p></div></article></div><div className={styles.principleClosing}><span>ONE IP. ONE OWNER.</span><h2>Permanently free.</h2></div></main>}

        <footer className={styles.footer}><div className={styles.footerTop}><div className={styles.footerBrand}><span className={styles.brandMark}><i /><i /><i /></span><strong>freestreaming<span>GMBH</span></strong><p>Geschichten, die bleiben.</p></div><div className={styles.footerLinks}><button onClick={() => navigate("catalog")}>Archiv</button><button onClick={() => navigate("downloads")}>Download-Center</button><button onClick={() => navigate("principles")}>Unser Prinzip</button><button onClick={() => navigate("watchlist")}>Merkliste</button></div><div className={styles.footerPromise}>WE DON'T RENT STORIES.<br /><b>WE ACQUIRE THEM.</b></div></div><div className={styles.footerBottom}><span>© FREESTREAMING GMBH · KONZEPTENTWURF</span><span>EXTERNE COVER- UND KATALOGQUELLEN SIND REFERENZEN; FINALE VERÖFFENTLICHUNG ERFORDERT GEKLÄRTE BILD- UND METADATENRECHTE.</span><span>IMPRESSUM · DATENSCHUTZ · KONTAKT – UNTERNEHMENSANGABEN VOR LAUNCH ERGÄNZEN</span></div></footer>
      </div>
    </>
  );
}