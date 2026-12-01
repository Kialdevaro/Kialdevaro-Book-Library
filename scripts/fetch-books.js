const fs = require("fs");
const path = require("path");

const ROOT_DIR = path.join(__dirname, "..");
const INDEX_PATH = path.join(ROOT_DIR, "index.json");
const LEGACY_DATA_PATH = path.join(ROOT_DIR, "books.json");
const STATE_PATH = path.join(__dirname, "books-state.json");

const SHARD_SIZE = 1000;
const MAX_RESULTS_PER_CALL = 40;
const QUERIES_PER_RUN = 10;

// Rak tema perpustakaan super lengkap beserta kata kunci pencarian Google Books API
const LIBRARY_THEMES = [
  {
    theme: "anime",
    label: "Anime",
    queries: [
      "anime manga culture history",
      "japanese animation art guide",
      "manga illustration character design",
      "shonen shojo mecha anime"
    ]
  },
  {
    theme: "comics",
    label: "Komik",
    queries: [
      "comic books graphic novel",
      "superhero comics illustration",
      "indie comics sequential art",
      "manga comic anthology"
    ]
  },
  {
    theme: "education",
    label: "Pendidikan",
    queries: [
      "education pedagogy teaching learning",
      "study guide curriculum academic",
      "mathematics physics textbook learning",
      "language learning grammar guide"
    ]
  },
  {
    theme: "automotive",
    label: "Otomotif",
    queries: [
      "automotive engineering car mechanics",
      "motorsport racing cars history",
      "motorcycle design engineering",
      "electric vehicles car tuning"
    ]
  },
  {
    theme: "rockets-space",
    label: "Roket & Antariksa",
    queries: [
      "rocket propulsion aerospace engineering",
      "space exploration astronomy astrophysics",
      "satellites spacecraft orbital mechanics",
      "nasa rockets space mission"
    ]
  },
  {
    theme: "technology",
    label: "Teknologi",
    queries: [
      "programming software engineering",
      "artificial intelligence machine learning",
      "web development javascript python",
      "cybersecurity cloud computing"
    ]
  },
  {
    theme: "science",
    label: "Sains",
    queries: [
      "physics astronomy cosmology",
      "biology genetics neuroscience",
      "chemistry mathematics science",
      "earth science climate nature"
    ]
  },
  {
    theme: "gaming",
    label: "Gaming",
    queries: [
      "video game design development",
      "esports gaming history guide",
      "game engine unity unreal",
      "retro gaming console lore"
    ]
  },
  {
    theme: "business",
    label: "Bisnis",
    queries: [
      "business strategy entrepreneurship",
      "personal finance investing economics",
      "digital marketing startup management",
      "leadership productivity finance"
    ]
  },
  {
    theme: "history",
    label: "Sejarah",
    queries: [
      "world history civilization",
      "modern history military history",
      "ancient history archaeology",
      "asian history biography"
    ]
  },
  {
    theme: "fiction",
    label: "Fiksi",
    queries: [
      "science fiction fantasy novel",
      "mystery thriller adventure fiction",
      "classic literature novel",
      "literary fiction short stories"
    ]
  },
  {
    theme: "self-growth",
    label: "Pengembangan Diri",
    queries: [
      "self improvement habits psychology",
      "cognitive psychology mindset",
      "communication skills focus",
      "creative thinking learning"
    ]
  },
  {
    theme: "health",
    label: "Kesehatan",
    queries: [
      "nutrition health fitness wellness",
      "human anatomy physiology medicine",
      "mental health sleep wellbeing",
      "sports science exercise"
    ]
  },
  {
    theme: "art-design",
    label: "Seni & Desain",
    queries: [
      "graphic design visual art theory",
      "digital painting concept art",
      "architecture industrial design",
      "photography color composition"
    ]
  },
  {
    theme: "philosophy",
    label: "Filsafat",
    queries: [
      "philosophy ethics logic metaphysics",
      "stoicism eastern philosophy",
      "history of philosophy thinkers",
      "critical thinking philosophy"
    ]
  }
];

function buildQueryQueue() {
  const queue = [];
  for (const group of LIBRARY_THEMES) {
    for (const q of group.queries) {
      queue.push({
        theme: group.theme,
        themeLabel: group.label,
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

  const indexData = readJsonSafe(INDEX_PATH, null);
  if (indexData && Array.isArray(indexData.shards)) {
    for (const shardFile of indexData.shards) {
      const list = readJsonSafe(path.join(ROOT_DIR, shardFile), []);
      if (Array.isArray(list)) collected.push(...list);
    }
  }

  for (const fname of fs.readdirSync(ROOT_DIR)) {
    if (/^books-\d+\.json$/.test(fname)) {
      const list = readJsonSafe(path.join(ROOT_DIR, fname), []);
      if (Array.isArray(list)) collected.push(...list);
    }
  }

  const legacyList = readJsonSafe(LEGACY_DATA_PATH, []);
  if (Array.isArray(legacyList)) collected.push(...legacyList);

  return collected;
}

function writeShards(allBooks) {
  const shardNames = [];
  const totalShards = Math.max(1, Math.ceil(allBooks.length / SHARD_SIZE));

  for (let i = 0; i < totalShards; i++) {
    const start = i * SHARD_SIZE;
    const chunk = allBooks.slice(start, start + SHARD_SIZE);
    const shardName = `books-${i + 1}.json`;
    fs.writeFileSync(
      path.join(ROOT_DIR, shardName),
      JSON.stringify(chunk, null, 2) + "\n",
      "utf8"
    );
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

  const indexPayload = {
    total_books: allBooks.length,
    shard_size: SHARD_SIZE,
    shards: shardNames,
    themes: themeCounts,
    updated_at: new Date().toISOString()
  };

  fs.writeFileSync(INDEX_PATH, JSON.stringify(indexPayload, null, 2) + "\n", "utf8");
  return shardNames;
}

function normalizeBookItem(volume, fallbackTheme, fallbackThemeLabel) {
  if (!volume || !volume.id || !volume.volumeInfo) return null;
  const info = volume.volumeInfo;
  const title = cleanText(info.title);
  if (!title) return null;

  const authors = Array.isArray(info.authors) && info.authors.length > 0
    ? info.authors.map((a) => cleanText(a)).filter(Boolean)
    : ["Penulis Tidak Tercatat"];

  const categories = Array.isArray(info.categories) && info.categories.length > 0
    ? info.categories.map((c) => cleanText(c)).filter(Boolean)
    : [fallbackThemeLabel];

  const imgs = info.imageLinks || {};
  const thumbnail = toHttpsCover(
    imgs.thumbnail || imgs.smallThumbnail || imgs.medium || imgs.large || ""
  );

  const identifiers = Array.isArray(info.industryIdentifiers) ? info.industryIdentifiers : [];
  const isbnObj = identifiers.find((x) => x.type === "ISBN_13") ||
    identifiers.find((x) => x.type === "ISBN_10") ||
    identifiers[0];

  const description = cleanText(info.description || "");
  const infoUrl = toHttpsCover(info.infoLink || info.canonicalVolumeLink || info.previewLink || "");

  return {
    id: `gb_${volume.id}`,
    google_id: volume.id,
    title,
    subtitle: cleanText(info.subtitle || ""),
    authors,
    publisher: cleanText(info.publisher || "Penerbit Resmi"),
    published_date: cleanText(info.publishedDate || ""),
    page_count: Number(info.pageCount || 0),
    language: cleanText(info.language || ""),
    theme: fallbackTheme,
    theme_label: fallbackThemeLabel,
    categories,
    isbn: isbnObj ? cleanText(isbnObj.identifier) : "",
    thumbnail,
    description,
    info_url: infoUrl,
    preview_link: toHttpsCover(info.previewLink || "")
  };
}

async function fetchBooksBatch(queryItem, startIndex) {
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY ? `&key=${encodeURIComponent(process.env.GOOGLE_BOOKS_API_KEY)}` : "";
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(queryItem.query)}&startIndex=${startIndex}&maxResults=${MAX_RESULTS_PER_CALL}&printType=books${apiKey}`;

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; KialdevaroLibraryBot/1.0)"
      }
    });
    if (!res.ok) return [];
    const json = await res.json();
    if (!json || !Array.isArray(json.items)) return [];

    return json.items
      .map((item) => normalizeBookItem(item, queryItem.theme, queryItem.themeLabel))
      .filter(Boolean);
  } catch {
    return [];
  }
}

async function run() {
  const queue = buildQueryQueue();
  const existing = loadExistingBooks();
  const mapById = new Map();

  for (const b of existing) {
    if (!b || !b.id) continue;
    const key = String(b.id);
    if (!mapById.has(key)) {
      mapById.set(key, b);
    }
  }

  const state = readJsonSafe(STATE_PATH, { queryCursor: 0, offsets: {} });
  let queryCursor = typeof state.queryCursor === "number" ? state.queryCursor : 0;
  const offsets = state.offsets && typeof state.offsets === "object" ? state.offsets : {};

  let addedCount = 0;
  let updatedCount = 0;

  for (let step = 0; step < QUERIES_PER_RUN; step++) {
    const qItem = queue[queryCursor % queue.length];
    const slotKey = `${qItem.theme}::${qItem.query}`;
    const currentOffset = Number(offsets[slotKey] || 0);

    const items = await fetchBooksBatch(qItem, currentOffset);

    if (items.length > 0) {
      for (const book of items) {
        const key = String(book.id);
        if (!mapById.has(key)) {
          mapById.set(key, book);
          addedCount++;
        } else {
          const prev = mapById.get(key);
          mapById.set(key, {
            ...prev,
            thumbnail: book.thumbnail || prev.thumbnail,
            description: book.description && book.description.length > (prev.description || "").length
              ? book.description
              : prev.description,
            info_url: book.info_url || prev.info_url
          });
          updatedCount++;
        }
      }

      const nextOffset = currentOffset + MAX_RESULTS_PER_CALL;
      offsets[slotKey] = nextOffset >= 600 ? 0 : nextOffset;
    } else {
      offsets[slotKey] = 0;
    }

    queryCursor = (queryCursor + 1) % queue.length;
    await new Promise((r) => setTimeout(r, 800));
  }

  const allBooks = Array.from(mapById.values());

  fs.writeFileSync(
    STATE_PATH,
    JSON.stringify({ queryCursor, offsets }, null, 2) + "\n",
    "utf8"
  );

  const shardNames = writeShards(allBooks);

  console.log(
    `Selesai. Total: ${allBooks.length} buku, Baru: ${addedCount}, Diperbarui: ${updatedCount}, Shards: ${shardNames.join(", ")}`
  );
}

run().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
