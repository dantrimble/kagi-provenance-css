// Kagi Provenance CSS: builder page
// https://github.com/dantrimble/kagi-provenance-css
// SPDX-License-Identifier: CC0-1.0
// Public domain: no rights reserved.
//
// Classic script (not a module) so the page works when opened straight from disk.
// Lists and the Minify choice live in this browser's localStorage; nothing is sent anywhere.

(function () {
"use strict";

const { LIST_KEYS, DEFAULT_LISTS, KAGI_LIMIT, SIZE_WARN, parseList, validateImport, classifyUrl, normalizeTestUrl, generateCss, minifyCss, kagiCount, minifyDefault } = window.KagiProvenance;

const LISTS_KEY = "kagi-provenance:lists";
const MINIFY_KEY = "kagi-provenance:minify";

const $ = (s) => document.querySelector(s);
const areas = Object.fromEntries([...document.querySelectorAll("textarea[data-key]")].map((t) => [t.dataset.key, t]));

let saved = null;   // {lists, everSaved}: what Revert returns to
let dirty = false;

// ----------------------------------------------------------------- storage

function store(key, value) {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}
function recall(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function loadSaved() {
  const raw = recall(LISTS_KEY);
  if (raw) {
    try {
      const r = validateImport(JSON.parse(raw));
      if (r.ok) return { lists: r.lists, everSaved: true };
    } catch { /* fall through to the defaults */ }
  }
  return { lists: structuredCloneLists(DEFAULT_LISTS), everSaved: false };
}

const structuredCloneLists = (L) => Object.fromEntries(LIST_KEYS.map((k) => [k, [...(L[k] || [])]]));

// ------------------------------------------------------------------- state

function currentLists() {
  return Object.fromEntries(LIST_KEYS.map((k) => [k, parseList(k, areas[k].value)]));
}

function fill(lists) {
  for (const k of LIST_KEYS) areas[k].value = (lists[k] || []).join("\n");
}

function status(text, kind = "") {
  const el = $("#status");
  el.textContent = text;
  el.className = "status " + kind;
}

function setDirty(v) {
  dirty = v;
  $("#save").disabled = !v;
  $("#revert").disabled = !v;
  if (v) status("Unsaved changes", "warn");
  else if (saved) status(saved.everSaved ? "Saved in this browser" : "Defaults (never saved)", "ok");
}

// --------------------------------------------------------------- rendering

function render() {
  const lists = currentLists();
  for (const k of LIST_KEYS) document.querySelector(`[data-count="${k}"]`).textContent = lists[k].length;

  const readable = generateCss(lists);
  const css = $("#minify").checked ? minifyCss(readable) : readable;   // the box, the meter and Copy all use this one string
  const n = kagiCount(css);
  $("#css").value = css;

  const pct = Math.min(100, (n / KAGI_LIMIT) * 100);
  $("#meterFill").style.width = pct + "%";
  $("#meterFill").className = pct > 90 ? "bad" : pct > 75 ? "warn" : "";
  $("#size").textContent = `${n.toLocaleString()} / ${KAGI_LIMIT.toLocaleString()} characters`;
  const warn = $("#sizeWarn");
  if (n > KAGI_LIMIT) {
    warn.textContent = "Over Kagi's 40,000-character limit. Tick Minify, or trim the slop list (each slop domain costs about 100 characters).";
    warn.hidden = false;
  } else if (n >= SIZE_WARN) {
    warn.textContent = "Getting long: the slop list is the main cost (about 100 characters per slop domain).";
    warn.hidden = false;
  } else {
    warn.hidden = true;
  }
  $("#copy").disabled = n > KAGI_LIMIT;
  runTest();
}

function runTest() {
  const out = $("#testOut");
  const url = normalizeTestUrl($("#testUrl").value);
  out.replaceChildren();
  if (url === "") return;
  if (url === null) { out.textContent = "Not a valid URL"; return; }
  const { tier, rule } = classifyUrl(url, currentLists());
  const cls = { PRIMARY: "chip-primary", SLOP: "chip-slop", AFFILIATE: "chip-aff", SOCIAL: "chip-social", NONE: "chip-none" }[tier];
  const chip = document.createElement("span");
  chip.className = "chip " + cls;
  chip.textContent = tier === "NONE" ? "UNTIERED" : tier;
  const why = document.createElement("span");
  why.className = "small";
  why.textContent = rule;
  out.append(chip, why);
}

// ------------------------------------------------------------ save / revert

function save() {
  if (!dirty) return;
  const lists = currentLists();
  if (!store(LISTS_KEY, JSON.stringify(lists))) { status("Couldn't save: this browser blocks local storage. Use Export instead.", "bad"); return; }
  saved = { lists, everSaved: true };
  fill(lists);   // show the cleaned-up entries
  setDirty(false);
  render();
}

function revert() {
  fill(saved.lists);
  setDirty(false);
  render();
}

// --------------------------------------------------------- export / import

function exportLists() {
  const blob = new Blob([JSON.stringify(currentLists(), null, 2) + "\n"], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "kagi-provenance-lists.json";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function importLists(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { status("Import failed: not valid JSON", "bad"); return; }
  const r = validateImport(data);
  if (!r.ok) { status("Import failed: " + r.error, "bad"); return; }
  if (!window.confirm("Importing will replace all the lists you have now. Continue?")) return;
  fill(r.lists);
  setDirty(true);
  render();
  status("Imported. Unsaved changes", "warn");
}

// ---------------------------------------------------------------- events

for (const t of Object.values(areas)) {
  t.addEventListener("input", () => { setDirty(true); render(); });
}

$("#save").addEventListener("click", save);
$("#revert").addEventListener("click", revert);
$("#testUrl").addEventListener("input", runTest);
$("#export").addEventListener("click", exportLists);
$("#import").addEventListener("click", () => $("#importFile").click());
$("#importFile").addEventListener("change", (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (f) importLists(f);
});

document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); }
});
window.addEventListener("beforeunload", (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

$("#minify").checked = minifyDefault(recall(MINIFY_KEY));
$("#minify").addEventListener("change", () => { store(MINIFY_KEY, $("#minify").checked ? "1" : "0"); render(); });

$("#addForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const key = $("#addKey").value;
  const [v] = parseList(key, $("#addValue").value);
  if (!v) return;
  const existing = parseList(key, areas[key].value);
  if (!existing.includes(v)) {
    areas[key].value = (areas[key].value.trimEnd() + "\n" + v).trimStart();
    setDirty(true);
    render();
    status(`Added ${v}. Unsaved changes`, "warn");
  } else {
    status(`${v} is already in that list`, "");
  }
  $("#addValue").value = "";
  $("#addValue").focus();
});

// Copy exactly what's in the box. The clipboard API needs a secure context; from file:// fall back to selecting the text.
$("#copy").addEventListener("click", async () => {
  const box = $("#css");
  let ok = false;
  try { await navigator.clipboard.writeText(box.value); ok = true; } catch { /* use the fallback */ }
  if (!ok) {
    box.removeAttribute("readonly");
    box.select();
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    box.setAttribute("readonly", "");
    box.setSelectionRange(0, 0);
  }
  const b = $("#copy");
  b.textContent = ok ? "Copied ✓" : "Copy failed: select the text and copy it";
  setTimeout(() => (b.textContent = "Copy"), ok ? 1500 : 3500);
});

// Bookmarklet: opens this page with the current site's domain ready to add. Browsers won't let a web page
// open a file:// address, so from a file the link is replaced by a note.
function setUpBookmarklet() {
  if (/^https?:$/.test(location.protocol)) {
    const here = (location.origin + location.pathname).replace(/'/g, "%27");
    $("#bookmarklet").href = `javascript:window.open('${here}?d='+encodeURIComponent(location.hostname))`;
    $("#bookmarklet").addEventListener("click", (e) => e.preventDefault());
  } else {
    $("#bmWrap").textContent = "The bookmarklet needs the builder served over http(s); it can't open a file on your disk. See “Running the builder” in HELP.md.";
  }
}

// ?d=example.com&list=slopDomains pre-fills Quick add. Never saves on its own.
function applyAddParams() {
  const p = new URLSearchParams(location.search);
  const d = p.get("d");
  if (!d) return;
  $("#addValue").value = d.replace(/^www\./, "");
  const list = p.get("list");
  if (list && LIST_KEYS.includes(list)) $("#addKey").value = list;
  $("#testUrl").value = `https://${d}/`;
  runTest();
  $("#addKey").focus();
  history.replaceState(null, "", location.pathname);
}

saved = loadSaved();
fill(saved.lists);
setDirty(false);
render();
setUpBookmarklet();
applyAddParams();
})();
