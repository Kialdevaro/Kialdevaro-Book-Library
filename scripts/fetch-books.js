const fs = require("fs");
const path = require("path");

const ROOT_DIR = path.join(__dirname, "..");
const INDEX_PATH = path.join(ROOT_DIR, "index.json");
const LEGACY_DATA_PATH = path.join(ROOT_DIR, "books.json");
const STATE_PATH = path.join(__dirname, "books-state.json");

const SHARD_SIZE = 1000;
const MAX_RESULTS_PER_CALL = 40;
const QUERIES_PER_RUN = 16;

const ENCYCLOPEDIA_SECTORS = [
  { id: "01", slug: "ilmu-formal", label: "01. Ilmu Formal", queries: ["mathematics algebra calculus", "formal logic mathematical logic", "systems theory information theory", "algorithms computation theory"] },
  { id: "02", slug: "ilmu-alam", label: "02. Ilmu Alam", queries: ["physics mechanics quantum", "chemistry organic biochemistry", "biology genetics ecology", "geology astronomy cosmology"] },
  { id: "03", slug: "ilmu-sosial", label: "03. Ilmu Sosial", queries: ["sociology cultural anthropology", "cognitive psychology social psychology", "demography criminology", "mass communication journalism"] },
  { id: "04", slug: "politik-pemerintahan", label: "04. Ilmu Politik & Pemerintahan", queries: ["political science geopolitics", "international relations diplomacy", "public administration policy", "democracy governance elections"] },
  { id: "05", slug: "ekonomi-keuangan", label: "05. Ilmu Ekonomi & Keuangan", queries: ["microeconomics macroeconomics", "banking investment stock market", "accounting taxation finance", "islamic economics digital economy"] },
  { id: "06", slug: "hukum-keadilan", label: "06. Ilmu Hukum & Keadilan", queries: ["criminal law civil law", "constitutional international law", "business law intellectual property", "human rights cyber law"] },
  { id: "07", slug: "sejarah-peradaban", label: "07. Sejarah & Peradaban", queries: ["world history indonesian history", "ancient history archaeology", "military history economic history", "history of civilization"] },
  { id: "08", slug: "filsafat-pemikiran", label: "08. Filsafat & Pemikiran", queries: ["philosophy metaphysics epistemology", "ethics logic aesthetics", "philosophy of science mind", "eastern stoic philosophy"] },
  { id: "09", slug: "komputer-teknologi", label: "09. Ilmu Komputer & Teknologi", queries: ["computer science programming algorithms", "artificial intelligence machine learning", "cybersecurity cryptography cloud", "data science blockchain game dev"] },
  { id: "10", slug: "teknik-rekayasa", label: "10. Teknik & Rekayasa", queries: ["civil mechanical electrical engineering", "aerospace automotive robotics", "chemical materials industrial engineering", "telecommunications biomedical engineering"] },
  { id: "11", slug: "kedokteran-kesehatan", label: "11. Kedokteran & Kesehatan", queries: ["human anatomy physiology pathology", "pharmacology medicine surgery", "public health epidemiology nutrition", "psychiatry nursing dentistry"] },
  { id: "12", slug: "pertanian-pangan", label: "12. Pertanian, Peternakan & Pangan", queries: ["agronomy horticulture forestry", "animal husbandry aquaculture", "food technology nutrition food security", "organic farming hydroponics"] },
  { id: "13", slug: "bahasa-linguistik", label: "13. Bahasa & Linguistik", queries: ["linguistics phonetics syntax semantics", "dictionary grammar translation", "indonesian language world languages", "computational linguistics philology"] },
  { id: "14", slug: "pendidikan-pembelajaran", label: "14. Pendidikan & Pembelajaran", queries: ["pedagogy curriculum teaching", "educational psychology technology", "early childhood vocational education", "learning methods evaluation"] },
  { id: "15", slug: "informasi-dokumentasi", label: "15. Ilmu Informasi & Dokumentasi", queries: ["library science archival science", "information management metadata", "bibliography cataloging digital archive", "knowledge management publishing"] },
  { id: "16", slug: "seni-rupa-desain", label: "16. Seni Rupa & Desain", queries: ["painting sculpture graphic design", "illustration photography architecture", "animation typography concept art", "character design visual art"] },
  { id: "17", slug: "pertunjukan-media", label: "17. Seni Pertunjukan & Media", queries: ["music composition theater drama", "film cinematography directing", "screenwriting television radio", "sound design 2d 3d animation"] },
  { id: "18", slug: "budaya-peradaban", label: "18. Budaya & Peradaban", queries: ["cultural anthropology ethnography", "mythology folklore traditions", "cultural heritage indigenous culture", "popular culture digital culture"] },
  { id: "19", slug: "agama-teologi", label: "19. Agama & Teologi", queries: ["islamic studies quran tafsir fiqh", "comparative religion theology", "history of religions philosophy of religion", "religious studies scripture"] },
  { id: "20", slug: "bisnis-manajemen", label: "20. Bisnis & Manajemen", queries: ["strategic management operations", "entrepreneurship marketing branding", "supply chain logistics project management", "human resources ecommerce corporate"] },
  { id: "21", slug: "militer-pertahanan", label: "21. Militer & Pertahanan", queries: ["military strategy tactics warfare", "defense technology national security", "intelligence studies conflict peace", "military history humanitarian law"] },
  { id: "22", slug: "olahraga-ilmu-gerak", label: "22. Olahraga & Ilmu Gerak", queries: ["sports science biomechanics physiology", "coaching sports psychology nutrition", "football basketball badminton athletics", "martial arts swimming sports"] },
  { id: "23", slug: "transportasi-pariwisata", label: "23. Transportasi & Pariwisata", queries: ["transportation aviation maritime rail", "tourism hospitality destination management", "ecotourism tourism economics", "transport logistics safety"] },
  { id: "24", slug: "arsitektur-pembangunan", label: "24. Arsitektur & Pembangunan", queries: ["urban planning regional planning", "landscape architecture construction", "infrastructure spatial planning", "sustainable building conservation"] },
  { id: "25", slug: "ilmu-interdisipliner", label: "25. Ilmu Interdisipliner", queries: ["neuroscience bioinformatics nanotechnology", "cognitive science complex systems", "forensic science data science", "sustainability disaster science"] },
  { id: "26", slug: "jenis-buku-karya", label: "26. Jenis Buku & Karya Tulis", queries: ["encyclopedia dictionary atlas almanac", "biography autobiography memoir", "reference book textbook guide", "self help finance cooking book"] },
  { id: "27", slug: "sastra-fiksi", label: "27. Sastra & Fiksi", queries: ["novel poetry drama literature", "science fiction fantasy thriller", "mystery detective romance adventure", "mythology folklore fairy tale"] },
  { id: "28", slug: "komik-bergambar", label: "28. Komik & Karya Bergambar", queries: ["manga manhwa manhua comics", "graphic novel webtoon comic strip", "superhero comic educational comic", "illustrated book sequential art"] },
  { id: "29", slug: "media-berita-jurnalistik", label: "29. Media Berita & Jurnalistik", queries: ["journalism investigative reporting", "newspaper magazine editorial", "data journalism media news", "press reporting opinion"] },
  { id: "30", slug: "dokumen-arsip-resmi", label: "30. Dokumen & Arsip Resmi", queries: ["constitution treaties international law", "patents technical manual standards", "financial report corporate governance", "public policy legal documents"] },
  { id: "31", slug: "penelitian-publikasi", label: "31. Penelitian & Publikasi Ilmiah", queries: ["scientific journal research methodology", "thesis dissertation conference proceedings", "literature review meta analysis", "research dataset academic"] },
  { id: "32", slug: "media-digital-audiovisual", label: "32. Media Digital & Audiovisual", queries: ["documentary film podcast audiobook", "virtual reality augmented reality", "educational video tutorial webinar", "interactive simulation digital museum"] },
  { id: "33", slug: "game-hiburan-interaktif", label: "33. Game & Hiburan Interaktif", queries: ["video game history game design", "game engine developer studio", "esports gaming culture lore", "game soundtrack art interactive"] },
  { id: "34", slug: "profesi-keterampilan", label: "34. Profesi & Keterampilan", queries: ["career skills vocational training", "professional ethics leadership", "technical skills trades craft", "workplace skills management"] },
  { id: "35", slug: "arsip-objek-sumber-daya", label: "35. Arsip Objek & Sumber Daya Dunia", queries: ["animals plants fungi microorganisms", "minerals rocks chemical elements", "planets stars galaxies solar system", "countries geography natural resources"] }
];

function buildQueryQueue() {
  const queue = [];
  for (const sec of ENCYCLOPEDIA_SECTORS) {
    for (const q of sec.queries) {
      queue.push({
        sectorId: sec.id,
        theme: sec.slug,
        themeLabel: sec.label,
        query: q
      });
    }
  }
  return queue;
}

function cleanText(text = "") {
  if (!text) return "";
  return String(text)
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function toHttpsCover(url = "") {
  if (!url) return "";
  return String(url).replace(/^http:\/\//i, "https://");
}

function buildRichBookDescription(meta) {
  const rawDesc = cleanText(meta.description || "");
  const authorsStr = Array.isArray(meta.authors) && meta.authors.length > 0
    ? meta.authors.join(", ")
    : "Penulis Tidak Tercatat";
  const subtitlePart = meta.subtitle ? ` dengan subjudul "${meta.subtitle}"` : "";
  const yearPart = meta.published_date ? ` yang diterbitkan pada tahun ${meta.published_date}` : "";
  const publisherPart = meta.publisher && meta.publisher !== "Penerbit Resmi"
    ? ` oleh ${meta.publisher}`
    : "";
  const pagesPart = Number(meta.page_count) > 0
    ? ` Buku ini memiliki sekitar ${Number(meta.page_count).toLocaleString("id-ID")} halaman.`
    : "";
  const catsPart = Array.isArray(meta.categories) && meta.categories.length > 0
    ? ` Klasifikasi subjeknya mencakup ${meta.categories.join(", ")}.`
    : "";
  const isbnPart = meta.isbn ? ` Nomor identifikasi ISBN tercatat sebagai ${meta.isbn}.` : "";

  const introSentence = `Karya berjudul "${meta.title}"${subtitlePart} disusun oleh ${authorsStr}${publisherPart}${yearPart} dan dikelompokkan ke dalam rak ${meta.theme_label} (topik indeks: ${meta.topic_query}).`;
  const contextSentence = `Di dalam Master Ensiklopedia Pengetahuan Dunia, entri ini berfungsi sebagai referensi katalog untuk membantu pembaca menelusuri topik ${meta.topic_query} pada bidang ${meta.theme_label}, memeriksa detail penerbitan, serta mengakses halaman katalog atau pratinjau resminya.${pagesPart}${catsPart}${isbnPart}`;

  if (rawDesc.length >= 160) {
    return `${rawDesc} ${contextSentence}`.trim();
  }
  if (rawDesc.length > 0) {
    return `${introSentence} Ringkasan katalog mencatat: ${rawDesc}. ${contextSentence}`.trim();
  }
  return `${introSentence} ${contextSentence}`.trim();
}

function readJsonSafe(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function loadExistingBooks() {
  const collected = [];
  const loadedFiles = new Set();
  const indexData = readJsonSafe(INDEX_PATH, null);

  if (indexData && Array.isArray(indexData.shards)) {
    for (const shardFile of indexData.shards) {
      const fullPath = path.join(ROOT_DIR, shardFile);
      if (loadedFiles.has(fullPath)) continue;
      loadedFiles.add(fullPath);
      const list = readJsonSafe(fullPath, []);
      if (Array.isArray(list)) collected.push(...list);
    }
  }

  for (const fname of fs.readdirSync(ROOT_DIR)) {
    if (/^books-\d+\.json$/.test(fname)) {
      const fullPath = path.join(ROOT_DIR, fname);
      if (loadedFiles.has(fullPath)) continue;
      loadedFiles.add(fullPath);
      const list = readJsonSafe(fullPath, []);
      if (Array.isArray(list)) collected.push(...list);
    }
  }

  const legacyList = readJsonSafe(LEGACY_DATA_PATH, []);
  if (Array.isArray(legacyList)) collected.push(...legacyList);
  return collected;
}

function sortBooksNewestFirst(books) {
  return [...books].sort((a, b) => {
    const timeA = Date.parse((a && (a.updated_at || a.added_at)) || 0) || 0;
    const timeB = Date.parse((b && (b.updated_at || b.added_at)) || 0) || 0;
    return timeB - timeA;
  });
}

function writeShards(allBooks) {
  const shardNames = [];
  const totalShards = Math.max(1, Math.ceil(allBooks.length / SHARD_SIZE));

  for (let i = 0; i < totalShards; i++) {
    const start = i * SHARD_SIZE;
    const chunk = allBooks.slice(start, start + SHARD_SIZE);
    const shardName = `books-${i + 1}.json`;
    fs.writeFileSync(path.join(ROOT_DIR, shardName), JSON.stringify(chunk, null, 2) + "\n", "utf8");
    shardNames.push(shardName);
  }

  for (const fname of fs.readdirSync(ROOT_DIR)) {
    if (/^books-\d+\.json$/.test(fname) && !shardNames.includes(fname)) {
      fs.unlinkSync(path.join(ROOT_DIR, fname));
    }
  }

  const themeCounts = {};
  for (const b of allBooks) {
    const t = b.theme || "other";
    themeCounts[t] = (themeCounts[t] || 0) + 1;
  }

  fs.writeFileSync(
    INDEX_PATH,
    JSON.stringify(
      {
        title: "Master Ensiklopedia Pengetahuan Dunia",
        total_books: allBooks.length,
        shard_size: SHARD_SIZE,
        shards: shardNames,
        themes: themeCounts,
        updated_at: new Date().toISOString()
      },
      null,
      2
    ) + "\n",
    "utf8"
  );
  return shardNames;
}

function normalizeGoogleVolume(volume, qItem) {
  if (!volume || !volume.id || !volume.volumeInfo) return null;
  const info = volume.volumeInfo;
  const title = cleanText(info.title);
  if (!title) return null;

  const authors = Array.isArray(info.authors) && info.authors.length > 0
    ? info.authors.map((a) => cleanText(a)).filter(Boolean)
    : ["Penulis Tidak Tercatat"];

  const categories = Array.isArray(info.categories) && info.categories.length > 0
    ? info.categories.map((c) => cleanText(c)).filter(Boolean)
    : [qItem.themeLabel];

  const imgs = info.imageLinks || {};
  const thumbnail = toHttpsCover(imgs.thumbnail || imgs.smallThumbnail || imgs.medium || imgs.large || "");

  const identifiers = Array.isArray(info.industryIdentifiers) ? info.industryIdentifiers : [];
  const isbnObj = identifiers.find((x) => x.type === "ISBN_13") ||
    identifiers.find((x) => x.type === "ISBN_10") ||
    identifiers[0];

  const base = {
    id: `gb_${volume.id}`,
    google_id: volume.id,
    ia_identifier: "",
    embed_url: "",
    title,
    subtitle: cleanText(info.subtitle || ""),
    authors,
    publisher: cleanText(info.publisher || "Penerbit Resmi"),
    published_date: cleanText(info.publishedDate || ""),
    page_count: Number(info.pageCount || 0),
    language: cleanText(info.language || ""),
    sector_id: qItem.sectorId,
    theme: qItem.theme,
    theme_label: qItem.themeLabel,
    topic_query: qItem.query,
    categories,
    isbn: isbnObj ? cleanText(isbnObj.identifier) : "",
    thumbnail,
    description: cleanText(info.description || ""),
    info_url: toHttpsCover(info.infoLink || info.canonicalVolumeLink || info.previewLink || ""),
    preview_link: toHttpsCover(info.previewLink || "")
  };

  base.description = buildRichBookDescription(base);
  return base;
}

async function fetchFromGoogleBooks(qItem, startIndex) {
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY ? `&key=${encodeURIComponent(process.env.GOOGLE_BOOKS_API_KEY)}` : "";
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(qItem.query)}&startIndex=${startIndex}&maxResults=${MAX_RESULTS_PER_CALL}${apiKey}`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; KialdevaroEncyclopediaBot/1.0)" },
      signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) return [];
    const json = await res.json();
    if (!json || !Array.isArray(json.items)) return [];
    return json.items.map((item) => normalizeGoogleVolume(item, qItem)).filter(Boolean);
  } catch {
    return [];
  }
}

async function fetchFromInternetArchive(qItem, pageNum) {
  const q = `(${qItem.query}) AND mediatype:texts`;
  const url = `https://archive.org/services/search/v1/scrape?q=${encodeURIComponent(q)}&fields=identifier,title,creator,date,language,description,subject&count=25&page=${pageNum}`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; KialdevaroEncyclopediaBot/1.0)" },
      signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) return [];
    const json = await res.json();
    const docs = Array.isArray(json && json.items) ? json.items : [];

    return docs
      .filter((d) => d && d.identifier && d.title)
      .map((d) => {
        const identifier = String(d.identifier).trim();
        const rawCreator = Array.isArray(d.creator) ? d.creator.join(", ") : (d.creator || "");
        const authors = rawCreator
          ? String(rawCreator).split(",").map((a) => cleanText(a)).filter(Boolean).slice(0, 4)
          : ["Penulis Tidak Tercatat"];
        const subjects = Array.isArray(d.subject)
          ? d.subject.map((s) => cleanText(s)).filter(Boolean).slice(0, 5)
          : (d.subject ? [cleanText(String(d.subject))] : [qItem.themeLabel]);

        const base = {
          id: `ia_${identifier}`,
          google_id: "",
          ia_identifier: identifier,
          embed_url: `https://archive.org/embed/${encodeURIComponent(identifier)}`,
          title: cleanText(Array.isArray(d.title) ? d.title[0] : d.title),
          subtitle: "",
          authors: authors.length > 0 ? authors : ["Penulis Tidak Tercatat"],
          publisher: "Internet Archive",
          published_date: d.date ? cleanText(String(d.date)).slice(0, 10) : "",
          page_count: 0,
          language: Array.isArray(d.language) ? cleanText(String(d.language[0] || "")) : cleanText(String(d.language || "")),
          sector_id: qItem.sectorId,
          theme: qItem.theme,
          theme_label: qItem.themeLabel,
          topic_query: qItem.query,
          categories: subjects.length > 0 ? subjects : [qItem.themeLabel],
          isbn: "",
          thumbnail: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
          description: cleanText(Array.isArray(d.description) ? d.description.join(" ") : (d.description || "")),
          info_url: `https://archive.org/details/${encodeURIComponent(identifier)}`,
          preview_link: `https://archive.org/embed/${encodeURIComponent(identifier)}`
        };
        base.description = buildRichBookDescription(base);
        return base;
      });
  } catch {
    return [];
  }
}

async function fetchFromOpenLibraryFallback(qItem, pageNum) {
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(qItem.query)}&page=${pageNum}&limit=30`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; KialdevaroEncyclopediaBot/1.0)" },
      signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) return [];
    const json = await res.json();
    if (!json || !Array.isArray(json.docs)) return [];

    return json.docs
      .filter((d) => d && d.key && d.title)
      .map((d) => {
        const cleanKey = String(d.key).replace(/[^a-zA-Z0-9_-]/g, "_");
        const coverId = d.cover_i;
        const isbn = Array.isArray(d.isbn) && d.isbn.length > 0 ? String(d.isbn[0]) : "";
        const base = {
          id: `ol_${cleanKey}`,
          google_id: "",
          ia_identifier: "",
          embed_url: "",
          title: cleanText(d.title),
          subtitle: cleanText(d.subtitle || ""),
          authors: Array.isArray(d.author_name) && d.author_name.length > 0
            ? d.author_name.slice(0, 4).map((a) => cleanText(a))
            : ["Penulis Tidak Tercatat"],
          publisher: Array.isArray(d.publisher) && d.publisher.length > 0 ? cleanText(d.publisher[0]) : "Penerbit Resmi",
          published_date: d.first_publish_year ? String(d.first_publish_year) : "",
          page_count: Number(d.number_of_pages_median || 0),
          language: Array.isArray(d.language) && d.language.length > 0 ? cleanText(d.language[0]) : "",
          sector_id: qItem.sectorId,
          theme: qItem.theme,
          theme_label: qItem.themeLabel,
          topic_query: qItem.query,
          categories: [qItem.themeLabel],
          isbn,
          thumbnail: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg` : "",
          description: "",
          info_url: `https://openlibrary.org${d.key}`,
          preview_link: `https://openlibrary.org${d.key}`
        };
        base.description = buildRichBookDescription(base);
        return base;
      });
  } catch {
    return [];
  }
}

async function run() {
  const queue = buildQueryQueue();
  const existing = loadExistingBooks();
  const mapById = new Map();
  const runTimestamp = new Date().toISOString();

  existing.forEach((b, idx) => {
    if (!b || !b.id) return;
    const key = String(b.id);
    if (!mapById.has(key)) {
      const fallbackMs = Date.now() - ((existing.length - idx) * 1000);
      const fallbackIso = new Date(fallbackMs).toISOString();
      mapById.set(key, {
        ...b,
        added_at: b.added_at || fallbackIso,
        updated_at: b.updated_at || b.added_at || fallbackIso
      });
    }
  });

  const state = readJsonSafe(STATE_PATH, { queryCursor: 0, offsets: {} });
  let queryCursor = typeof state.queryCursor === "number" ? state.queryCursor : 0;
  const offsets = state.offsets && typeof state.offsets === "object" ? state.offsets : {};

  let addedCount = 0;
  let updatedCount = 0;

  for (let step = 0; step < QUERIES_PER_RUN; step++) {
    const qItem = queue[queryCursor % queue.length];
    const slotKey = `${qItem.theme}::${qItem.query}`;
    const currentOffset = Number(offsets[slotKey] || 0);
    const pageNum = Math.floor(currentOffset / 30) + 1;

    const gbItems = await fetchFromGoogleBooks(qItem, currentOffset);
    const iaItems = await fetchFromInternetArchive(qItem, pageNum);
    let items = [...gbItems, ...iaItems];

    if (items.length === 0) {
      items = await fetchFromOpenLibraryFallback(qItem, pageNum);
    }

    if (items.length > 0) {
      for (const book of items) {
        const key = String(book.id);
        const itemStamp = new Date().toISOString();
        if (!mapById.has(key)) {
          mapById.set(key, {
            ...book,
            added_at: itemStamp,
            updated_at: itemStamp
          });
          addedCount++;
        } else {
          const prev = mapById.get(key);
          const mergedMeta = {
            ...prev,
            ia_identifier: book.ia_identifier || prev.ia_identifier || "",
            embed_url: book.embed_url || prev.embed_url || "",
            thumbnail: book.thumbnail || prev.thumbnail,
            info_url: book.info_url || prev.info_url,
            added_at: prev.added_at || itemStamp,
            updated_at: itemStamp
          };
          mergedMeta.description = buildRichBookDescription({
            ...mergedMeta,
            description: (book.description && book.description.length > (prev.description || "").length)
              ? book.description
              : prev.description
          });
          mapById.set(key, mergedMeta);
          updatedCount++;
        }
      }

      const nextOffset = currentOffset + MAX_RESULTS_PER_CALL;
      offsets[slotKey] = nextOffset >= 600 ? 0 : nextOffset;
    } else {
      offsets[slotKey] = 0;
    }

    queryCursor = (queryCursor + 1) % queue.length;
    await new Promise((r) => setTimeout(r, 700));
  }

  const allBooks = sortBooksNewestFirst(Array.from(mapById.values()));
  fs.writeFileSync(STATE_PATH, JSON.stringify({ queryCursor, offsets, last_run: runTimestamp }, null, 2) + "\n", "utf8");
  const shardNames = writeShards(allBooks);

  console.log(
    `Selesai. Total: ${allBooks.length} buku, Baru: ${addedCount}, Diperbarui: ${updatedCount}, Shards: ${shardNames.join(", ")}`
  );
}

run().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
