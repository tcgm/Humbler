// Decoder for React Server Components "flight" payloads. Humble's 2026 site
// is a Next.js App Router app, so its page data arrives in this format
// rather than JSON:
//   - client navigations fetch `?_rsc=…` URLs (content-type text/x-component)
//   - server actions (mutations) POST with a `Next-Action` header and reply
//     in the same format
//   - the first page load embeds the payload in
//     self.__next_f.push([1, "…"]) script chunks
//
// A payload is a sequence of rows: `<hex id>:<payload>\n`. The payload is
// JSON, an optional tag letter plus JSON (I = module import, HL = hint,
// E = error…), or `T<hex byte length>,<raw text>` (a text chunk with no
// trailing newline). We only need the data, so this returns every row that
// parses as JSON, which is where props, and so page data, live.

export interface FlightRow {
  id: string;
  tag: string;
  value: any; // decoded row payload: arbitrary JSON from Humble's site
}

export function parseFlight(text: unknown): FlightRow[] {
  if (typeof text !== "string" || !text) return [];
  const buf = Buffer.from(text, "utf8"); // T-row lengths are in bytes
  const rows: FlightRow[] = [];
  let i = 0;
  while (i < buf.length) {
    // row id: hex digits up to ':'
    let j = i;
    while (j < buf.length && /[0-9a-fA-F]/.test(String.fromCharCode(buf[j]))) j++;
    if (j === i || buf[j] !== 0x3a /* : */) {
      // not a row start: skip to the next line
      const nl = buf.indexOf(0x0a, i);
      if (nl < 0) break;
      i = nl + 1;
      continue;
    }
    const id = buf.toString("utf8", i, j);
    let k = j + 1;
    // optional tag letters
    let tag = "";
    while (k < buf.length && /[A-Z]/.test(String.fromCharCode(buf[k]))) tag += String.fromCharCode(buf[k++]);
    if (tag === "T") {
      const comma = buf.indexOf(0x2c /* , */, k);
      const len = parseInt(buf.toString("utf8", k, comma), 16);
      if (comma < 0 || !Number.isFinite(len)) break;
      rows.push({ id, tag, value: buf.toString("utf8", comma + 1, comma + 1 + len) });
      i = comma + 1 + len;
      continue;
    }
    let nl = buf.indexOf(0x0a, k);
    if (nl < 0) nl = buf.length;
    const raw = buf.toString("utf8", k, nl);
    try {
      rows.push({ id, tag, value: JSON.parse(raw) });
    } catch {
      // not JSON (truncated payload, unknown tag): ignore
    }
    i = nl + 1;
  }
  return rows;
}

// Rows reference each other: a value like "$1f" means "the value of row
// 1f", "$1f:a:b" means a path inside it, "$@1f" a promise and "$L1f" a lazy
// chunk for that row. Big payloads (like the library's download details
// and signed URLs) live in their own rows, so without resolving, items
// just contain "$1f" placeholders. This returns every object row with its
// references substituted, following the React Flight client's
// parseModelString rules for the cases that carry data.
//
// A path can lead back into the row it's in, and through React elements: a
// bundle page sends an item once and lists it again in its other tiers as
// "$f:props:children:…:tiers:0:bundleItems:4". So paths are walked on the
// undecoded rows (an element is ["$", type, key, props] there), and each
// undecoded object is decoded once: every reference to it gives the same one.
// Returns untyped JSON objects/arrays (Humble's page data).
const ELEMENT_FIELDS: Record<string, number> = { type: 1, key: 2, props: 3 };
const REFERENCE = /^\$[@L]?([0-9a-f]+)(?::(.+))?$/; // plain / promise / lazy reference, optional path

export function resolvedFlightData(text: unknown): any[] {
  const rows = parseFlight(text);
  const byId = new Map<string, FlightRow>(rows.map((r) => [r.id, r]));
  const done = new Map<object, any>(); // undecoded object -> decoded (set before its fields are, so cycles end)

  /** The undecoded value a reference points at (undefined: nothing there). */
  const lookup = (id: string, path: string | undefined, hops = 0): any => {
    let v: any = byId.get(id)?.value;
    for (const seg of path ? path.split(":") : []) {
      v = follow(v, hops);
      if (!v || typeof v !== "object") return undefined;
      if (Array.isArray(v) && v[0] === "$" && seg in ELEMENT_FIELDS) v = v[ELEMENT_FIELDS[seg]];
      else v = Object.hasOwn(v, seg) ? v[seg] : undefined;
    }
    return v;
  };
  /** A reference met on the way along a path: what it points at. */
  const follow = (v: any, hops: number): any => {
    const m = typeof v === "string" && hops < 50 ? REFERENCE.exec(v) : null;
    return m ? follow(lookup(m[1], m[2], hops + 1), hops + 1) : v;
  };

  const resolveString = (s: string, depth: number): any => {
    if (s[0] !== "$") return s;
    if (s === "$undefined" || s === "$u") return null;
    if (s.startsWith("$$")) return s.slice(1); // escaped literal "$"
    if (s.startsWith("$D")) return s.slice(2); // date (ISO string)
    if (s === "$NaN" || s === "$Infinity" || s === "$-Infinity" || s === "$-0") return s;
    const m = REFERENCE.exec(s) || /^\$[QW]([0-9a-f]+)$/.exec(s); // (Q / W: Map / Set, the row holds an entries / values array)
    if (!m) return s; // other tags ($S symbol, $F server ref, $K formdata…) carry no data we need
    const row = byId.get(m[1]);
    if (!m[2] && row?.tag === "T") return row.value; // a text row is literal, even if it starts with "$"
    return resolveValue(lookup(m[1], m[2]), depth + 1) ?? null;
  };

  function resolveValue(v: any, depth: number): any {
    if (depth > 500) return null; // only a runaway chain gets this deep
    if (typeof v === "string") return resolveString(v, depth);
    if (!v || typeof v !== "object") return v;
    if (done.has(v)) return done.get(v);
    const out: any = Array.isArray(v) ? [] : {};
    done.set(v, out);
    if (Array.isArray(v)) for (const x of v) out.push(resolveValue(x, depth + 1));
    else for (const [k, x] of Object.entries(v)) out[k] = resolveValue(x, depth + 1);
    return out;
  }

  return rows.map((r) => (r.tag === "T" ? null : resolveValue(r.value, 0))).filter((v) => v && typeof v === "object");
}

// Just the JSON data (rows with object/array values), for shape-searching
// harvesters.
export function flightData(text: unknown): any[] {
  return parseFlight(text)
    .map((r) => r.value)
    .filter((v) => v && typeof v === "object");
}

// Runs in the page; returns the page's embedded flight payload. Next.js
// drains self.__next_f once it hydrates, so the array is usually empty by
// the time we look. The inline <script>self.__next_f.push([1,"…"])</script>
// tags that fed it stay in the DOM, so read those, and fall back to the
// array if it still has entries.
export const PAGE_FLIGHT_SCRIPT = `
(() => {
  const parts = [];
  for (const s of document.querySelectorAll("script:not([src])")) {
    const t = s.textContent;
    if (!t.includes("__next_f.push")) continue;
    const m = t.match(/__next_f\\.push\\((\\[[\\s\\S]*\\])\\)\\s*;?\\s*$/);
    if (!m) continue;
    try {
      const c = JSON.parse(m[1]);
      if (c[0] === 1 && typeof c[1] === "string") parts.push(c[1]);
    } catch {}
  }
  if (!parts.length) {
    for (const c of self.__next_f || []) if (Array.isArray(c) && c[0] === 1 && typeof c[1] === "string") parts.push(c[1]);
  }
  return parts.join("");
})()
`;

// The same embedded payload, from a page's raw HTML (for pages fetched
// rather than opened): every self.__next_f.push([1,"…"]) chunk, joined.
export function flightFromHtml(html: unknown): string {
  const parts: string[] = [];
  const re = /self\.__next_f\.push\((\[[\s\S]*?\])\)\s*;?\s*<\/script>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(String(html || "")))) {
    try {
      const c = JSON.parse(m[1]);
      if (c[0] === 1 && typeof c[1] === "string") parts.push(c[1]);
    } catch {
      // not a data chunk
    }
  }
  return parts.join("");
}
