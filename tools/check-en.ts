// Audit interface for English mode (cookie wdlang=en)
// Usage: bun tools/check-en.ts [url-or-port]
// Default URL: http://127.0.0.1:8782

const arg = process.argv[2] ?? "8782";
const base = /^https?:\/\//i.test(arg)
  ? arg
  : /^:\d+$/.test(arg)
  ? `http://127.0.0.1${arg}`
  : /^\d+$/.test(arg)
  ? `http://127.0.0.1:${arg}`
  : `http://${arg}`;
const targetUrl = new URL("/", base).href;

const res = await fetch(targetUrl, {
  headers: { cookie: "wdlang=en" },
});

if (!res.ok) {
  console.error(`FAIL: fetch ${targetUrl} returned ${res.status} ${res.statusText}`);
  process.exit(1);
}

const html = await res.text();

// Lexer to extract string literals & template literal fragments from JS <script>
function extractScriptStrings(code: string): { val: string; kind: string }[] {
  const strings: { val: string; kind: string }[] = [];
  let i = 0;
  const stack: ({ type: "code" } | { type: "template" } | { type: "expr"; braceDepth: number })[] = [
    { type: "code" },
  ];
  let lastToken = "";

  while (i < code.length) {
    const cur = stack[stack.length - 1];
    if (cur.type === "template") {
      let str = "";
      while (i < code.length) {
        if (code[i] === "\\") {
          str += code[i] + (code[i + 1] || "");
          i += 2;
        } else if (code[i] === "`") {
          i++;
          stack.pop();
          lastToken = "STRING";
          if (str) strings.push({ val: str, kind: "template-literal" });
          break;
        } else if (code[i] === "$" && code[i + 1] === "{") {
          i += 2;
          stack.push({ type: "expr", braceDepth: 1 });
          lastToken = "${";
          if (str) strings.push({ val: str, kind: "template-literal" });
          break;
        } else {
          str += code[i];
          i++;
        }
      }
    } else {
      const ch = code[i];
      if (/\s/.test(ch)) {
        i++;
        continue;
      }

      if (ch === '"' || ch === "'") {
        const quote = ch;
        let str = "";
        i++;
        while (i < code.length && code[i] !== quote) {
          if (code[i] === "\\") {
            str += code[i] + (code[i + 1] || "");
            i += 2;
          } else {
            str += code[i];
            i++;
          }
        }
        i++;
        lastToken = "STRING";
        strings.push({ val: str, kind: "string-literal" });
      } else if (ch === "`") {
        i++;
        stack.push({ type: "template" });
        lastToken = "`";
      } else if (ch === "/" && code[i + 1] === "/") {
        while (i < code.length && code[i] !== "\n") i++;
      } else if (ch === "/" && code[i + 1] === "*") {
        i += 2;
        while (i < code.length && !(code[i] === "*" && code[i + 1] === "/")) i++;
        i += 2;
      } else if (
        ch === "/" &&
        (!lastToken ||
          /^[=([{:;,!?&|~^+*%/<>]$/.test(lastToken) ||
          lastToken === "${" ||
          /^(return|case|delete|throw|typeof|void|in|instanceof)$/.test(lastToken))
      ) {
        // Regex literal
        i++;
        let inClass = false;
        while (i < code.length) {
          if (code[i] === "\\") {
            i += 2;
          } else if (code[i] === "[" && !inClass) {
            inClass = true;
            i++;
          } else if (code[i] === "]" && inClass) {
            inClass = false;
            i++;
          } else if (code[i] === "/" && !inClass) {
            i++;
            break;
          } else {
            i++;
          }
        }
        while (i < code.length && /[a-z]/i.test(code[i])) i++;
        lastToken = "REGEX";
      } else {
        if (cur.type === "expr") {
          if (ch === "{") cur.braceDepth++;
          else if (ch === "}") {
            cur.braceDepth--;
            if (cur.braceDepth === 0) {
              stack.pop();
              lastToken = "}";
              i++;
              continue;
            }
          }
        }
        if (/[a-zA-Z0-9_$]/.test(ch)) {
          let word = "";
          while (i < code.length && /[a-zA-Z0-9_$]/.test(code[i])) {
            word += code[i];
            i++;
          }
          lastToken = word;
        } else {
          lastToken = ch;
          i++;
        }
      }
    }
  }
  return strings;
}

// 1. Visible text from HTML markup (outside <style>, <script>, <!-- -->)
const noScript = html
  .replace(/<script[\s\S]*?<\/script>/gi, "")
  .replace(/<style[\s\S]*?<\/style>/gi, "")
  .replace(/<!--[\s\S]*?-->/g, "");
const textNodes = [...noScript.matchAll(/>([^<]+)</g)]
  .map((m) => m[1].trim())
  .filter(Boolean);

// 2. Attributes: title, placeholder, aria-label, data-tip
const attrMatches = [
  ...html.matchAll(/\b(title|placeholder|aria-label|data-tip)\s*=\s*(["'])([\s\S]*?)\2/gi),
].map((m) => ({ attr: m[1], val: m[3] }));

// 3. String literals in inline <script>
const scriptMatch = html.match(/<script>([\s\S]*)<\/script>/);
const sList = scriptMatch ? extractScriptStrings(scriptMatch[1]) : [];

type Target = { src: string; text: string };
const targets: Target[] = [];

for (const t of textNodes) targets.push({ src: "markup text", text: t });
for (const a of attrMatches) targets.push({ src: `attribute [${a.attr}]`, text: a.val });
for (const s of sList) targets.push({ src: `script ${s.kind}`, text: s.val });

// 160 Indonesian words from T5c task specification (all lowercase, matched as whole words)
const ID_WORDS: string[] = [
  "yang", "dan", "tidak", "ada", "sedang", "hari", "jam", "menit", "detik",
  "berjalan", "selesai", "gagal", "pantau", "kelola", "perbarui", "tampilkan",
  "semua", "cari", "lebih", "banyak", "dari", "untuk", "pada", "bisa",
  "belum", "sudah", "rentang", "tersaring", "simpan", "batalkan", "sisa",
  "pulih", "kuota", "ringkas", "lengkap", "peran", "berkas", "diubah",
  "bukan", "rantai", "catatan", "waktu", "kerja", "terakhir", "lalu",
  "baru", "saja", "dibaca", "tertulis", "balasan", "sesi", "proyek",
  "aktif", "mati", "dimatikan", "siap", "tambah", "hapus", "urutan",
  "naik", "turun", "salin", "muat", "memuat", "rincian", "folder",
  "sumber", "mulai", "gabungan", "dihitung", "sekali", "terbuang",
  "sukses", "termasuk", "katalog", "seret", "lepas", "dalam", "satu",
  "sendiri", "tersembunyi", "tabel", "sekarang", "dinding", "persentase",
  "penalaran", "dikerjakan", "kontribusi", "tugas", "juara", "umum",
  "skor", "peringkat", "papan", "klasemen", "terpakai", "dihabiskan",
  "dikirim", "proporsi", "jumlah", "dikurangi", "konteks", "terpisah",
  "sebagian", "besar", "deduplikasi", "percakapan", "bagian", "seksi",
  "laporan", "menulis", "terkena", "batas", "hanya", "bila", "atau",
  "jika", "dengan", "oleh", "karena", "itu", "ini", "yaitu", "adalah",
  "mengubah", "menyaring", "saring", "klik", "arahkan", "fokuskan",
  "lipat", "buka", "tutup", "kembali", "hilang", "muncul", "bersama",
  "tanpa", "lagi", "akan", "dapat", "harus", "perlu", "cukup",
  "nilai", "kolom", "baris", "judul", "kartu", "isi", "tombol",
  "panah", "bawaan", "ingat", "menempel", "ubah", "belum-disimpan",
  "jalankan", "perluas", "worker-dijalankan"
];

// Exclude technical identifiers, route constants, and CSS selectors in script
function isExcluded(text: string, src: string): boolean {
  if (!src.startsWith("script")) return false;
  const trimmed = text.trim();
  const low = trimmed.toLowerCase();
  // Code routes and internal state constants
  if (/^#?[a-z0-9_-]+$/i.test(trimmed)) {
    if (["pantau", "kelola", "leaderboard", "claude", "ringkas", "lengkap", "sukses", "v-pantau", "v-kelola"].includes(low)) {
      return true;
    }
  }
  if (/^#v-(pantau|kelola|leaderboard|claude)(\s+\.scroll)?$/.test(trimmed)) return true;
  if (/^\[data-tab=/.test(trimmed)) return true;
  if (/^[a-z0-9_.-]+:[a-z0-9_.-]+$/i.test(trimmed)) return true; // e.g. oc:glm or model:failed
  if (/^\.[\w-]+$/.test(trimmed)) return true; // CSS selector
  if (/^#[\w-]+$/.test(trimmed)) return true; // ID selector
  if (/^application\/json$/i.test(trimmed)) return true;
  return false;
}

type Finding = { word: string; snippet: string; src: string };
const findings: Finding[] = [];

for (const target of targets) {
  if (isExcluded(target.text, target.src)) continue;

  for (const w of ID_WORDS) {
    const re = new RegExp(`(^|[^a-zA-Z0-9_\u00C0-\u024F-])${w}([^a-zA-Z0-9_\u00C0-\u024F-]|$)`, "i");
    if (re.test(target.text)) {
      const idx = target.text.toLowerCase().indexOf(w);
      const start = Math.max(0, idx - 25);
      const end = Math.min(target.text.length, idx + w.length + 35);
      let snippet = target.text.slice(start, end).replace(/\s+/g, " ").trim();
      if (start > 0) snippet = "…" + snippet;
      if (end < target.text.length) snippet = snippet + "…";
      findings.push({ word: w, snippet, src: target.src });
    }
  }
}

console.log(`Audited: ${targetUrl} (cookie: wdlang=en)`);
console.log(`Inspected ${targets.length} targets (${textNodes.length} text nodes, ${attrMatches.length} attributes, ${sList.length} script literals)`);

if (findings.length > 0) {
  const freq: Record<string, number> = {};
  for (const f of findings) freq[f.word] = (freq[f.word] ?? 0) + 1;

  findings.sort((a, b) => {
    const diff = freq[b.word] - freq[a.word];
    if (diff !== 0) return diff;
    return a.word.localeCompare(b.word);
  });

  console.log(`\nFound ${findings.length} Indonesian word(s) remaining:\n`);
  for (const f of findings) {
    console.log(`${f.word}  | ${f.snippet}`);
  }
  console.log(`\nFAIL: ${findings.length} issue(s) detected.`);
  process.exit(1);
} else {
  console.log("\nOK: 0 Indonesian words detected.");
  process.exit(0);
}
