// Kagi Provenance CSS: generator
// Turns your lists of trusted and untrusted sites into custom CSS for Kagi search.
// https://github.com/dantrimble/kagi-provenance-css
// SPDX-License-Identifier: CC0-1.0
// Public domain: no rights reserved.
//
// Pure functions. Loaded as a classic script (window.KagiProvenance) so the builder works from a
// double-clicked file, and exported for Node so the tests can require it.
//
// Tier precedence: PRIMARY > SLOP > AFFILIATE > SOCIAL (enforced by cascade order).

(function () {
"use strict";

const LIST_KEYS = [
  "primarySuffixes", "primaryDomains", "primaryPatterns",
  "slopDomains", "slopPatterns",
  "affiliateDomains", "affiliatePatterns",
  "socialDomains", "socialPatterns",
];

const LIGHT = {
  gold: "#8a5d00", visited: "#6a4c9c",
  chip_primary_bg: "#f6e7b8", chip_primary_fg: "#6b4700",
  chip_aff_bg: "#ececec", chip_aff_fg: "#777",
  chip_slop_bg: "#f1e3e3", chip_slop_fg: "#9b6b6b",
  chip_social_bg: "#e9eaed", chip_social_fg: "#6b6e76", social_fg: "#7b7e86",
  card_bg: "#f6f8fb", card_border: "#d5deea", card_accent: "#2b4c7e", card_wash: ".18",
  group_rule: "#d9d6cf", muted: "#6b6b6b",
  mast_bg: "#e8edf4", mast_border: "#000",
  panel_bg: "#f6f8fb", panel_border: "#dde3ec", menu_border: "#e6e6e8", menu_hover: "#dde3ec",
  tab_fg: "#3a3f48", sep: "#b9c2cf",
};
const DARK = {
  gold: "#e8bc52", visited: "#b8a1e0",
  chip_primary_bg: "#4a3a10", chip_primary_fg: "#f3d27a",
  chip_aff_bg: "#333", chip_aff_fg: "#999",
  chip_slop_bg: "#3d2a2a", chip_slop_fg: "#c49a9a",
  chip_social_bg: "#2c2e33", chip_social_fg: "#9da1a9", social_fg: "#8d9098",
  card_bg: "#161d29", card_border: "#28344a", card_accent: "#6f9be0", card_wash: ".2",
  group_rule: "#3a3a40", muted: "#9a9aa0",
  mast_bg: "#1a2130", mast_border: "#4b5568",
  panel_bg: "#151b26", panel_border: "#273041", menu_border: "#2a3446", menu_hover: "#232c3d",
  tab_fg: "#c9ced8", sep: "#3b4558",
};

// ------------------------------------------------------------ normalising

/** Clean one entry. Domains lose scheme, "www." and trailing path. */
function normalizeEntry(key, raw) {
  let v = String(raw).trim();
  if (!v || v.startsWith("#")) return "";
  if (key.endsWith("Domains")) {
    v = v.toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/^www\./, "").split("/")[0];
  } else if (key === "primarySuffixes") {
    v = v.toLowerCase();
    if (!v.startsWith(".")) v = "." + v;
  }
  return v;
}

/** Parse textarea text (one entry per line, # comments) into a clean, de-duplicated list. */
function parseList(key, text) {
  const seen = new Set();
  const out = [];
  for (const line of String(text).split("\n")) {
    const v = normalizeEntry(key, line);
    if (v && !seen.has(v)) { seen.add(v); out.push(v); }
  }
  return out;
}

// --------------------------------------------------------------- matchers

const q = (s) => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"'); // CSS string escape

const hostSel = (d) => [`[href*="://${q(d)}/"]`, `[href*=".${q(d)}/"]`];
const suffixSel = (s) => [`[href*="${q(s)}/"]`, `[href$="${q(s)}"]`];
const patternSel = (p) => [`[href*="${q(p)}"]`];
const NEVER = '[href="__dt_never__"]'; // keeps :is() valid when a tier is empty

function linkList(sels) {
  return ":has(a.__sri_title_link:is(" + (sels.length ? sels : [NEVER]).join(",") + "))";
}

function tierSelectors(L) {
  const g = (k) => L[k] || [];
  return {
    P: linkList([
      ...g("primarySuffixes").flatMap(suffixSel),
      ...g("primaryDomains").flatMap(hostSel),
      ...g("primaryPatterns").flatMap(patternSel),
    ]),
    S: linkList([
      ...g("slopDomains").flatMap(hostSel),
      ...g("slopPatterns").flatMap(patternSel),
    ]),
    A: linkList([
      ...g("affiliateDomains").flatMap(hostSel),
      ...g("affiliatePatterns").flatMap(patternSel),
    ]),
    X: linkList([
      ...g("socialDomains").flatMap(hostSel),
      ...g("socialPatterns").flatMap(patternSel),
    ]),
  };
}

// ---------------------------------------------------------------- tester

/**
 * Turn whatever was typed into the form Kagi's links take: scheme://host/path.
 * Input only; the matching in classifyUrl is unchanged. Returns null if not a URL,
 * "" if empty.
 */
function normalizeTestUrl(raw) {
  let v = String(raw).trim();
  if (!v) return "";
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) v = "https://" + v;
  let u;
  try { u = new URL(v); } catch { return null; }
  // URL() is lenient about hosts; require plain letters, digits, dots and hyphens (IDNs arrive as punycode).
  if (!/^(?:[a-z0-9_-]+\.)*[a-z0-9_-]+\.?$/.test(u.hostname)) return null;
  return `${u.protocol}//${u.hostname}${u.pathname}${u.search}`;
}

/** Mirror of the CSS matching, for the URL tester. Returns {tier, rule}. */
function classifyUrl(url, L) {
  const href = String(url).trim();
  const g = (k) => L[k] || [];
  const find = (checks) => {
    for (const [key, list, test] of checks) {
      for (const e of list) if (test(e)) return `${key}: ${e}`;
    }
    return null;
  };
  const host = (d) => href.includes(`://${d}/`) || href.includes(`.${d}/`);
  const suffix = (s) => href.includes(`${s}/`) || href.endsWith(s);
  const pat = (p) => href.includes(p);

  const p = find([
    ["primarySuffixes", g("primarySuffixes"), suffix],
    ["primaryDomains", g("primaryDomains"), host],
    ["primaryPatterns", g("primaryPatterns"), pat],
  ]);
  if (p) return { tier: "PRIMARY", rule: p };
  const s = find([
    ["slopDomains", g("slopDomains"), host],
    ["slopPatterns", g("slopPatterns"), pat],
  ]);
  if (s) return { tier: "SLOP", rule: s };
  const a = find([
    ["affiliateDomains", g("affiliateDomains"), host],
    ["affiliatePatterns", g("affiliatePatterns"), pat],
  ]);
  if (a) return { tier: "AFFILIATE", rule: a };
  const x = find([
    ["socialDomains", g("socialDomains"), host],
    ["socialPatterns", g("socialPatterns"), pat],
  ]);
  if (x) return { tier: "SOCIAL", rule: x };
  return { tier: "NONE", rule: "no rule matched" };
}

// ------------------------------------------------------------- generator

const KAGI_LIMIT = 40000;             // Kagi's custom CSS limit, in characters
const SIZE_WARN = 36000;              // warn here: the slop list is the main cost
const CARD_COUNT = 3;                        // top results shown as cards
const RESULT_GAP = 30;                       // px between normal results
const CARD_TOP_GAP = RESULT_GAP * 1.5;       // px above the card row
const MOBILE_MAX = 640;                      // px; phone rules apply at this width and below

// Layout values that change on phones. Set once on :root, overridden in the media query,
// so the long tier selectors are never repeated there.
const LAYOUT = {
  card_cols: String(CARD_COUNT), card_mt: `${CARD_TOP_GAP}px`, card_mb: "34px",
  card_title_lines: "3", card_desc: "-webkit-box", card_pad: "14px 16px 14px",
  dim: ".42", tab_fs: "17px", tab_h: "40px", more_w: "92px", adv_w: "150px", share_w: "40px", home_adv_w: "120px",
};
const MOBILE = {
  card_cols: "1", card_mt: "0", card_mb: "10px",
  card_title_lines: "2", card_desc: "none", card_pad: "10px 12px",
  dim: ".62",
};

const HEADER = "/* Kagi Provenance theme. Generated by Kagi Provenance CSS (github.com/dantrimble/kagi-provenance-css); edit your lists there. Public domain (CC0 1.0). */";

const tokens = (c) =>
  Object.entries(c).map(([k, v]) => `  --dt-${k.replace(/_/g, "-")}: ${v};`).join("\n");

/** The generated CSS has no comments except its one header line. The notes in this source are removed from the output, along with the blank space they leave. */
const stripComments = (css) => css
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/[ \t]+$/gm, "")
  .replace(/\n{2,}/g, "\n")
  .replace(/^\n+/, "");

function generateCss(L) {
  const { P, S, A, X } = tierSelectors(L);
  // Page 1 results sit in #layout-v2; "More Results" adds #page2, #page3... beside #page0.
  const SCOPE = ":is(#layout-v2, #main > ._0_main-search-results:not(#page0))";
  const ITEM = `${SCOPE} > ._ext_ub_r`;
  // Search types that live in More ▾ (everything but Web, Images, Videos and Maps).
  const MORE_ONE = ".nav_item:not(.n_se, .n_im, .n_vi, .n_ma)";
  const MORE = `.serp-nav > ${MORE_ONE}`;
  const HOME_MORE_ONE = ".nav-item:not(.n_se, .n_im, .n_vi, .n_ma, .dd)";
  const dropRows = (row, one) => [1, 2, 3, 4, 5, 6, 7, 8].map((k) =>
    `  ${row} > :nth-child(${k} of ${one}) { top: calc(100% + ${(k - 1) * 36}px);${k === 1 ? " border-top-width: 1px; border-radius: 10px 10px 0 0;" : ""} }`
  ).join("\n") + `\n  ${row} > :nth-last-child(1 of ${one}) { border-bottom-width: 1px; border-bottom-left-radius: 10px; border-bottom-right-radius: 10px; }`;
  const DROP_ROWS = dropRows(".serp-nav", MORE_ONE);
  const HOME_DROP_ROWS = dropRows(".landing_cat_buttons", HOME_MORE_ONE);
  const CAROUSEL = `#page0 #layout-v2 > :nth-child(-n+${CARD_COUNT} of ._ext_ub_r:is(${P}, :not(${S}, ${A}, ${X})))`;

  const raw = `

/* ---------- tokens (light; dark below) ---------- */
:root {
${tokens(LIGHT)}
${tokens(LAYOUT)}
  --center_content_width: min(1240px, calc(100vw - 64px));
}
@media (prefers-color-scheme: dark) {
  :root.theme_moon_dark_conditional, :root.theme_dark_conditional {
${tokens(DARK)}
  }
}
:root.theme_dark, :root.theme_moon_dark {
${tokens(DARK)}
}
html { overflow-x: clip; }

/* ---------- masthead band ---------- */
header.app-header {
  background: var(--dt-mast-bg);
  border-bottom: 1px solid var(--dt-mast-border);
}
header.app-header :is(#tonav, .app-nav, .serp-nav, ._0_nav-items) { border-bottom: 0 !important; box-shadow: none !important; }   /* Kagi's own content-width rule (dark theme); ours is the header's full-width border */

/* ---------- tabs ---------- */
.serp-nav { align-items: center; position: relative; }
.serp-nav > .nav_item, .serp-nav::after {   /* every tab, More included, gets the same box and type */
  box-sizing: border-box; height: var(--dt-tab-h); line-height: var(--dt-tab-h); padding: 0 12px;
  font-size: var(--dt-tab-fs) !important; font-weight: 500; color: var(--dt-tab-fg);
}
.serp-nav > .nav_item > * { font-size: inherit; line-height: inherit; }
.serp-nav > .serp_nav_end { order: -1; margin-left: 0; margin-right: 16px; }
._0_quick_answer_trigger_btn .box_inner { font-size: 0; }
._0_quick_answer_trigger_btn svg { margin-right: 0; }
.serp-nav > .n_se { order: 1; font-size: 0 !important; }
.serp-nav > .n_se::before { content: "Web"; font-size: var(--dt-tab-fs); }
.serp-nav::before {                       /* separator after Web */
  content: ""; order: 2; align-self: center;
  width: 1px; height: 18px; margin: 0 8px; background: var(--dt-sep);
}
.serp-nav > .n_im { order: 3; }
.serp-nav > .n_vi { order: 4; }
.serp-nav > .n_ma { order: 5; }
.serp-nav::after { content: "More \\25BE"; order: 8; margin-left: auto; cursor: default; }
${MORE} { order: 9; }

/* ---------- filters: boxed panel; Lenses hidden ---------- */
#sidebarForm > .filter-lens-item { display: none; }
@media (min-width: ${MOBILE_MAX + 1}px) {
  #sidebarForm { display: flex; flex-wrap: wrap; }
  #sidebarForm > .filter-item:has(#dd_toggle_options) { order: 1; }
  #sidebarForm > .filter-item:has(#dd_toggle_dr)      { order: 2; }
  #sidebarForm > .filter-item:has(#dd_toggle_order)   { order: 3; }
  #sidebarForm > .filter-item:has(#dd_toggle_r)       { order: 4; }
  /* More ▾ dropdown: the empty row ignores the pointer; More and the menu catch it */
  .serp-nav { pointer-events: none; }
  .serp-nav > *, .serp-nav::after { pointer-events: auto; }
  .serp-nav::after { width: var(--dt-more-w); text-align: center; }
  ${MORE} {
    position: absolute; z-index: 1001;
    width: 190px; right: calc(var(--dt-adv-w) + var(--dt-more-w) - 190px);
    height: 36px; line-height: 36px; padding: 0 16px;
    font-size: 15px !important; font-weight: 400; justify-content: flex-start; text-align: left;
    background: var(--dt-mast-bg); border: 1px solid var(--dt-menu-border); border-width: 0 1px;
    box-shadow: 1px 8px 30px rgb(0 0 0 / .09);
    opacity: 0; pointer-events: none;
    &:hover { background: var(--dt-menu-hover); }
  }
  .serp-nav:hover:not(:has(> :is(.n_se, .n_im, .n_vi, .n_ma, .serp_nav_end):hover)) > ${MORE_ONE},
  .serp-nav:has(> ${MORE_ONE}:focus-visible) > ${MORE_ONE} { opacity: 1; pointer-events: auto; }
${DROP_ROWS}
  .top-panel-box .filters-box {
    margin-top: 14px; padding: 6px 12px;
    background: var(--dt-panel-bg); border: 1px solid var(--dt-panel-border); border-radius: 10px;
  }
  .serp-nav { padding-right: var(--dt-adv-w); }
  /* Advanced (⋮) and Share, anchored to the tab row */
  .serp-nav { anchor-name: --dt-tabs; }
  .top-panel-box ._0_more_search_dropdown, a.share_url_footer_content {
    position: fixed; z-index: 1000; position-anchor: --dt-tabs;
    top: calc(anchor(bottom) - var(--dt-tab-h)); height: var(--dt-tab-h);
    display: flex; align-items: center; padding: 0 12px; cursor: pointer;
    font-size: var(--dt-tab-fs); font-weight: 500; color: var(--dt-tab-fg);
  }
  .top-panel-box ._0_more_search_dropdown { right: calc(anchor(right) + var(--dt-share-w)); }
  ._0_more_search_dropdown > .k_ui_dropdown_first_item > i { display: none; }
  ._0_more_search_dropdown > .k_ui_dropdown_first_item::after { content: "Advanced \\25BE"; font-size: var(--dt-tab-fs) !important; font-weight: 500; }
  a.share_url_footer_content { right: anchor(right); width: var(--dt-share-w); justify-content: center; font-size: 0; }
  a.share_url_footer_content svg { width: 16px; height: 16px; }
  ._0_more_search_dropdown:is(:hover, :focus-within) > ._0_k_ui_dropdown_data_list {
    display: block !important; visibility: visible !important; opacity: 1 !important; pointer-events: auto !important;
  }
  ._0_more_search_dropdown > ._0_k_ui_dropdown_data_list {
    background: var(--dt-mast-bg) !important; border-color: var(--dt-menu-border) !important;
  }
  a.share_url_footer_content { border-radius: 8px; }
  a.share_url_footer_content:hover { background: var(--dt-menu-hover); }
  a.share_url_footer_content:hover::after {
    content: "Copy search link"; position: absolute; top: 100%; right: 0; margin-top: 4px;
    padding: 4px 8px; border-radius: 6px; white-space: nowrap;
    font-size: 12px; font-weight: 400; color: var(--dt-tab-fg);
    background: var(--dt-mast-bg); border: 1px solid var(--dt-menu-border); box-shadow: 1px 8px 30px rgb(0 0 0 / .09);
  }
  .landing_cat_buttons { position: relative; pointer-events: none; }
  .landing_cat_buttons > *, .landing_cat_buttons::after { pointer-events: auto; }
  /* doubled class: this must beat the shared homepage rule below, which is also !important and comes later */
  .landing_cat_buttons.landing_cat_buttons::after { content: "More \\25BE"; order: 8; margin-left: auto !important; width: var(--dt-more-w); text-align: center; cursor: default; }
  .landing_cat_buttons > .dd { width: var(--dt-home-adv-w); }
  .landing_cat_buttons > ${HOME_MORE_ONE} {
    position: absolute; z-index: 1001;
    width: 190px; right: calc(var(--dt-home-adv-w) + var(--dt-more-w) - 190px);
    height: 36px !important; line-height: 36px !important; padding: 0 16px !important; justify-content: flex-start; text-align: left;
    font-size: 15px !important; font-weight: 400;
    background: var(--dt-mast-bg); border: 1px solid var(--dt-menu-border); border-width: 0 1px;
    box-shadow: 1px 8px 30px rgb(0 0 0 / .09);
    opacity: 0; pointer-events: none;
    &:hover { background: var(--dt-menu-hover); }
  }
  .landing_cat_buttons:hover:not(:has(> :is(.n_se, .n_im, .n_vi, .n_ma, .dd):hover)) > ${HOME_MORE_ONE},
  .landing_cat_buttons:has(> ${HOME_MORE_ONE}:focus-visible) > ${HOME_MORE_ONE} { opacity: 1; pointer-events: auto; }
${HOME_DROP_ROWS}
  ._0_landing_filters {
    display: flex; align-items: center; min-height: 48px;
    margin-top: 14px; padding: 0 12px;
    background: var(--dt-panel-bg); border: 1px solid var(--dt-panel-border); border-radius: 10px;
  }
}

/* ---------- homepage (kagi.com): options always open; same tabs and menus ---------- */
.land_adv_search_btn { display: none !important; }
._0_land_cat_box {
  display: block !important; visibility: visible !important; opacity: 1 !important; height: auto !important;
  position: static !important; transform: none !important; top: auto !important; inset: auto !important; margin-top: 8px;
  overflow: visible !important; clip-path: none !important; contain: none !important; pointer-events: auto !important;
}
._0_land_cat_box ._0_landing_filters, ._0_land_cat_box .main_filters_box { overflow: visible !important; clip-path: none !important; pointer-events: auto !important; }
._0_landing_filters .main_filters_box { display: flex; flex-direction: row-reverse; justify-content: flex-end; align-items: center; margin: 0; }   /* Kagi's order reversed = Options, Time, Order By, Country */
._0_landing_filters .main_filters_box > * { margin-top: 0; margin-bottom: 0; }
.landing_cat_buttons { align-items: center; anchor-name: --dt-hometabs; border-bottom: 0; padding: 0 !important; margin-top: 12px; justify-content: flex-start !important; gap: 0 !important; }
body:has(.landing_cat_buttons)::before {   /* homepage masthead: gray band from the top of the page to the tab row, black rule under it */
  content: ""; position: absolute; left: 0; right: 0; top: 0;
  bottom: anchor(--dt-hometabs bottom);
  background: var(--dt-mast-bg); border-bottom: 1px solid var(--dt-mast-border);
  pointer-events: none;
}
.landing_cat_buttons > .nav-item, .landing_cat_buttons::after {
  box-sizing: border-box; height: var(--dt-tab-h) !important; padding: 0 12px !important; margin: 0 !important;
  display: inline-flex; align-items: center; align-self: center; line-height: 1 !important; flex: 0 0 auto !important;
  font-size: var(--dt-tab-fs) !important; font-weight: 500; color: var(--dt-tab-fg) !important;
}
.landing_cat_buttons > .n_se { font-weight: 700; }
.landing_cat_buttons > .dd { justify-content: flex-end; }
.landing_cat_buttons > .dd ._0_more_search_dropdown { align-self: center !important; }
.landing_cat_buttons > .dd .k_ui_dropdown_first_item::after { color: var(--dt-tab-fg) !important; }
.landing_cat_buttons > .dd ._0_more_search_dropdown,
.landing_cat_buttons > .dd .k_ui_dropdown_first_item { display: flex; align-items: center; height: var(--dt-tab-h); padding: 0; margin: 0; line-height: 1; }
.landing_cat_buttons > .n_se > span { display: none; }
.landing_cat_buttons > .n_se::before { content: "Web"; }
.landing_cat_buttons > .n_se { order: 1; }
.landing_cat_buttons::before { content: ""; order: 2; align-self: center; width: 1px; height: 18px; margin: 0 8px; background: var(--dt-sep); }
.landing_cat_buttons > .n_im { order: 3; }
.landing_cat_buttons > .n_vi { order: 4; }
.landing_cat_buttons > .n_ma { order: 5; }
.landing_cat_buttons > ${HOME_MORE_ONE} { order: 9; }
.landing_cat_buttons > .dd { order: 10; }
._0_landing_filters .filter-lens-item,
._0_landing_filters :is(div, li):has(input[name="lens"]):not(:has(input[name="r"])) { display: none; }

/* ---------- Web shows web results only ---------- */
${SCOPE} > .inline-content, #newsHeader { display: none; }

/* ---------- results: layout and spacing ---------- */
${SCOPE} > * { max-width: 880px; }
${ITEM} { margin-bottom: ${RESULT_GAP}px; }
.search-result { flex-direction: column; }
.__sri-desc { max-width: 80ch; font-size: 16px; line-height: 1.55; }
${SCOPE} a.summarize-link { display: none; }

/* URL above title (Qwant-style) */
.search-result > .__sri-url-box { order: -1; margin: 0 0 4px; }
.search-result > .__sri-url-box .host { font-size: 14px; font-weight: 600; }
.search-result > .__sri-url-box .path { font-size: 13px; color: var(--dt-muted); }

/* Titles: larger and bold */
a.__sri_title_link, .__srgi-title a { font-weight: 700; }
a.__sri_title_link { font-size: 22px; line-height: 1.3; }
.__srgi-title a { font-size: 17px; }

/* Same-domain sub-links: collapsed; hover or Tab in to expand */
.sri-group > .sr-group {
  display: flex; flex-direction: column;
  counter-reset: dtsub;
  margin: 8px 0 0 22px; padding-left: 14px;
  border-left: 2px solid var(--dt-group-rule);
  max-height: 22px; overflow: hidden;
  transition: max-height 0s linear .25s;
}
.sri-group > .sr-group > .__srgi { counter-increment: dtsub; margin-bottom: 10px; }
.sri-group > .sr-group::after {
  order: -1;
  content: "\\25B8  " counter(dtsub) " more from this site";
  font-size: 13px; line-height: 22px; min-height: 22px; color: var(--dt-muted); cursor: default;
}
.sri-group > .sr-group:is(:hover, :focus-within) { max-height: 4000px; transition-delay: .35s; }
.sri-group > .sr-group:is(:hover, :focus-within)::after {
  content: "\\25BE  " counter(dtsub) " more from this site"; margin-bottom: 6px;
}

/* ---------- tiers (cascade order: social < affiliate < slop < primary) ---------- */
.__sri-title-box { display: flex; align-items: baseline; gap: 8px; }
.__sri-title-box::before {
  flex: none;
  position: relative; top: -2px;
  padding: 2px 7px;
  border-radius: 4px;
  font: 700 10px/1.4 system-ui, sans-serif;
  letter-spacing: .08em;
}
${ITEM}${X} {
  & a.__sri_title_link, & .__sri-desc, & .__srgi-title a { color: var(--dt-social-fg); }
  & .__sri-title-box::before { content: "SOCIAL"; background: var(--dt-chip-social-bg); color: var(--dt-chip-social-fg); }
}
${ITEM}${A} {
  opacity: var(--dt-dim); transition: opacity .15s;
  &:hover { opacity: 1; }
  & .__sri-title-box::before { content: "AFFILIATE"; background: var(--dt-chip-aff-bg); color: var(--dt-chip-aff-fg); }
}
${ITEM}${S} {
  opacity: var(--dt-dim); transition: opacity .15s;
  &:hover { opacity: 1; }
  & .__sri-title-box::before { content: "SLOP"; background: var(--dt-chip-slop-bg); color: var(--dt-chip-slop-fg); }
}
${ITEM}${P} {
  opacity: 1;
  border-top-color: var(--dt-gold) !important; /* cards only; beats the card rule */
  border-bottom-color: var(--dt-gold) !important;
  & a.__sri_title_link { color: var(--dt-gold); }
  & .__sri-desc { color: inherit; }
  & .__sri-title-box::before { content: "PRIMARY"; background: var(--dt-chip-primary-bg); color: var(--dt-chip-primary-fg); }
}

/* Visited: colour only. !important beats the tier rules' specificity. */
${SCOPE} a.__sri_title_link:visited,
${SCOPE} .__srgi-title a:visited { color: var(--dt-visited) !important; }

/* ---------- top-${CARD_COUNT} cards ---------- */
#page0 #layout-v2 {
  display: grid;
  grid-template-columns: repeat(var(--dt-card-cols), minmax(0, 1fr));
  column-gap: 14px;
  max-width: none;
}
#page0 #layout-v2 > * { grid-column: 1 / -1; }
${CAROUSEL} {
  grid-column: auto;
  order: -1;
  position: relative; isolation: isolate;
  max-width: none;
  margin-top: var(--dt-card-mt);
  margin-bottom: var(--dt-card-mb);
  padding: var(--dt-card-pad);
  background: var(--dt-card-bg);
  border: 1px solid var(--dt-card-border);
  border-top: 3px solid var(--dt-card-accent);
  border-bottom: 3px solid var(--dt-card-accent);
  border-radius: 12px;
  opacity: 1;
  transition: box-shadow .15s, border-color .15s;
  &:is(:hover, :focus-within) { z-index: 5; }
  &:hover { box-shadow: 0 8px 24px rgb(15 30 60 / .16); border-color: var(--dt-card-accent); }   /* no transform: it would become the containing block for Kagi's domain popover and misplace it */
  & .search-result { height: 100%; }
  & :is(.sr-group, .__sri-time, .summarize-link, .__sri-url-box .path) { display: none; }
  & .__domain-favicon {                      /* blurred favicon wash, masked to stay in the card */
    position: absolute; z-index: -1; inset: 0; width: 100%; height: 100%; max-width: none; object-fit: cover;
    filter: blur(42px) saturate(1.8); opacity: var(--dt-card-wash); pointer-events: none;
    -webkit-mask-image: radial-gradient(circle at 85% 15%, #000, transparent 75%);
    mask-image: radial-gradient(circle at 85% 15%, #000, transparent 75%);
  }
  & .__sri-title { display: contents; }
  & .__sri_more_menu_box { order: 99; margin-top: auto; padding-top: 8px; align-self: flex-end; position: relative; z-index: 2; }
  & .__sri-url-box .host { font-size: 12px; letter-spacing: .06em; text-transform: uppercase; color: var(--dt-muted); }
  & .__sri-title-box { display: block; }
  & .__sri-title-box::before { display: table; top: 0; margin: 0 0 6px; }
  & a.__sri_title_link {
    font-size: 19px; border-bottom: none;
    display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: var(--dt-card-title-lines); overflow: hidden;
  }
  & a.__sri_title_link::after { content: ""; position: absolute; inset: 0; z-index: 1; }   /* whole card is the link */
  & .__sri-desc > div {
    font-size: 15px; line-height: 1.45;
    display: var(--dt-card-desc); -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
  }
}

/* ---------- phones (${MOBILE_MAX}px and narrower): variables and short selectors only ---------- */
@media (max-width: ${MOBILE_MAX}px) {
  :root {
${tokens(MOBILE)}
  }
  #page0 #layout-v2 { padding-top: 24px; }
  .serp-nav { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; }
  .serp-nav::-webkit-scrollbar { display: none; }
  ${MORE} { display: inline-flex; }
  .serp-nav::after { display: none; }
  html, body { overflow-x: clip; }
  a.__sri_title_link { font-size: 19px; }
  .__srgi-title a { font-size: 16px; }
  .__sri-desc { font-size: 15px; }
  .sri-group > .sr-group { margin-left: 6px; padding-left: 10px; }
}
`;
  return HEADER + "\n" + stripComments(raw);
}

// ------------------------------------------------------------- minifier

const SP_AFTER = "{};,>:(";      // no space needed after these
const SP_BEFORE = "{};,>)";      // no space needed before these (never before ":" , so "a :is(" keeps its meaning)

/**
 * Small minifier for the CSS above. Strings pass through untouched; comments go (except one at the very start);
 * whitespace outside strings collapses to one space, which is dropped where CSS doesn't need it.
 * Spaces around + - * in calc(), descendant combinators and "and" in @media are kept, because they are
 * single spaces between two tokens that are neither in SP_AFTER nor SP_BEFORE.
 */
function minifyCss(css) {
  let out = "";
  let pendingSpace = false;
  let started = false;
  const emit = (text) => {
    if (pendingSpace && out) {
      const prev = out[out.length - 1];
      const next = text[0];
      const bang = text.startsWith("!");
      if (!SP_AFTER.includes(prev) && !SP_BEFORE.includes(next) && !bang) out += " ";
    }
    pendingSpace = false;
    if (text[0] === "}" && out.endsWith(";")) out = out.slice(0, -1);
    out += text;
    started = true;
  };
  for (let i = 0; i < css.length;) {
    const c = css[i];
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== c) j += css[j] === "\\" ? 2 : 1;
      emit(css.slice(i, j + 1));
      i = j + 1;
    } else if (c === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      const stop = end < 0 ? css.length : end + 2;
      if (!started) emit(css.slice(i, stop));   // a header comment at the very start is kept
      else pendingSpace = true;
      i = stop;
    } else if (/\s/.test(c)) {
      pendingSpace = true;
      i++;
    } else {
      emit(c);
      i++;
    }
  }
  return out;
}

/** Kagi's count: a browser submits each line break as CR+LF, so each counts twice. */
const kagiCount = (css) => css.length + (css.match(/\n/g) || []).length;

// ------------------------------------------------------- defaults and import

/** The starting lists. Edit them in the builder; they are only used until you first save. */
const DEFAULT_LISTS = {
  primarySuffixes: [
    ".gov",
    ".mil",
    ".int",
    ".edu",
    ".gov.uk",
    ".gc.ca",
    ".gov.au",
    ".europa.eu",
  ],
  primaryDomains: [
    "ieee.org",
    "arxiv.org",
    "doi.org",
    "ssrn.com",
    "ietf.org",
    "rfc-editor.org",
    "w3.org",
    "iso.org",
    "whatwg.org",
    "courtlistener.com",
    "law.cornell.edu",
    "oyez.org",
    "un.org",
    "worldbank.org",
    "imf.org",
    "oecd.org",
    "bis.org",
    "developer.mozilla.org",
    "docs.python.org",
    "learn.microsoft.com",
    "docs.github.com",
    "developers.cloudflare.com",
    "docs.claude.com",
    "help.kagi.com",
  ],
  primaryPatterns: [],
  slopDomains: [
    "answers.com",
    "ehow.com",
    "ezinearticles.com",
    "hubpages.com",
    "reference.com",
    "ask.com",
    "slideshare.net",
    "pinterest.com",
    "allexperts.com",
    "answerbag.com",
    "articlesbase.com",
    "associatedcontent.com",
    "bizrate.com",
    "buzzle.com",
    "brothersoft.com",
    "bytes.com",
    "chacha.com",
    "efreedom.com",
    "essortment.com",
    "examiner.com",
    "expertvillage.com",
    "experts-exchange.com",
    "findarticles.com",
    "fixya.com",
    "helium.com",
    "infobarrel.com",
    "livestrong.com",
    "mahalo.com",
    "questionhub.com",
    "squidoo.com",
    "suite101.com",
    "twenga.com",
    "wisegeek.com",
    "wonderhowto.com",
    "answers.yahoo.com",
    "xomba.com",
    "about.com",
    "technorati.com",
    "thefreelibrary.com",
    "sooperarticles.com",
    "brighthub.com",
    "allvoices.com",
    "demandmedia.com",
    "australiannewstoday.com",
    "bbcnewstoday.com",
    "bloombergnewstoday.com",
    "bostonnewstoday.com",
    "britishnewstoday.com",
    "canadiannewstoday.com",
    "chinaworldnewstoday.com",
    "chroniclenewstoday.com",
    "cnbcnewstoday.com",
    "cnnworldtoday.com",
    "crunchbasenewstoday.com",
    "dailyexpressnewstoday.com",
    "dailyheraldnewstoday.com",
    "dailymirrornewstoday.com",
    "dailystarnewstoday.com",
    "dailytelegraphnewstoday.com",
    "dutchnewstoday.com",
    "dwnewstoday.com",
    "europeannewstoday.com",
    "forbesnewstoday.com",
    "frenchnewstoday.com",
    "germaynewstoday.com",
    "guardiannewstoday.com",
    "headlinesworldnews.com",
    "huffingtonposttoday.com",
    "irishnewstoday.com",
    "italiannewstoday.com",
    "livemintnewstoday.com",
    "maltanewstime.com",
    "mirrornewstoday.com",
    "nationalposttoday.com",
    "neatherlandnewstoday.com",
    "neweuropetoday.com",
    "norwaynewstoday.com",
    "oxfordnewstoday.com",
    "portugalnewstoday.com",
    "postgazettenewstoday.com",
    "republicofchinatoday.com",
    "reuterstoday.com",
    "russiannewstoday.com",
    "scotlandnewstoday.com",
    "spanenewstoday.com",
    "switzerlandnewstoday.com",
    "thedailymailnewstoday.com",
    "thedailytelegraphnewstoday.com",
    "theexpressnewstoday.com",
    "theheraldnewstoday.com",
    "theindependentnewstoday.com",
    "theirishtimesnewstoday.com",
    "theirishtimestoday.com",
    "themetronewstoday.com",
    "themirrornewstoday.com",
    "thequintnewstoday.com",
    "thestarnewstoday.com",
    "thesunnewstoday.com",
    "thetelegraphnewstoday.com",
    "timesofnetherland.com",
    "timesofspanish.com",
    "topeuropenews.com",
    "topworldnewstoday.com",
    "turkeynewstoday.com",
    "walesnewstoday.com",
    "washingtonposttoday.com",
    "washingtontimesnewstoday.com",
  ],
  slopPatterns: [
    "newstoday.com/",
  ],
  affiliateDomains: [
    "bestreviews.com",
    "top10.com",
    "consumersadvocate.org",
    "bestproducts.com",
    "reviewed.com",
  ],
  affiliatePatterns: [
    "/best-",
    "-vs-",
    "/vs/",
    "/top-10",
    "/top-5",
    "/top-ten",
    "/deals/",
    "/shopping/",
    "/coupons",
    "/coupon-codes",
    "/cnn-underscored",
    "/select/shopping",
    "/vetted/",
    "/advisor/",
    "?tag=",
    "&tag=",
  ],
  socialDomains: [
    "facebook.com",
    "instagram.com",
    "x.com",
    "twitter.com",
    "linkedin.com",
    "tiktok.com",
    "threads.net",
    "threads.com",
    "bsky.app",
    "mastodon.social",
    "tumblr.com",
    "snapchat.com",
  ],
  socialPatterns: [],
};

const MAX_ENTRIES = 2000;      // per list
const MAX_ENTRY_LEN = 200;     // characters per entry

/** An entry is safe to put inside a CSS string: no control character (a form feed ends the string early), braces or angle brackets. */
function isCleanEntry(e) {
  return typeof e === "string" && e.length > 0 && e.length <= MAX_ENTRY_LEN && !/[\u0000-\u001f\u007f{}<>]/.test(e);
}

/**
 * Check a parsed export file and return clean lists.
 * Returns {ok: true, lists} (only the nine known keys, each run through parseList) or {ok: false, error}.
 */
function validateImport(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return { ok: false, error: "Not a lists file." };
  const lists = {};
  let found = 0;
  for (const k of LIST_KEYS) {
    const v = data[k];
    if (v === undefined) { lists[k] = []; continue; }
    if (!Array.isArray(v)) return { ok: false, error: k + " is not a list." };
    if (v.length > MAX_ENTRIES) return { ok: false, error: k + " has more than " + MAX_ENTRIES + " entries." };
    for (const e of v) {
      if (typeof e !== "string") return { ok: false, error: k + " has an entry that isn't text." };
      if (e.trim() !== "" && !isCleanEntry(e.trim())) return { ok: false, error: k + " has an invalid entry: " + JSON.stringify(e.slice(0, 40)) + "." };
    }
    lists[k] = parseList(k, v.join("\n"));
    found++;
  }
  if (!found) return { ok: false, error: "No lists found in this file." };
  return { ok: true, lists };
}

/** Should Minify start ticked? On unless the saved choice ("0") says otherwise. */
function minifyDefault(saved) {
  return saved !== "0";
}

const api = {
  minifyDefault,
  LIST_KEYS, DEFAULT_LISTS, KAGI_LIMIT, SIZE_WARN, MAX_ENTRIES, MAX_ENTRY_LEN,
  normalizeEntry, parseList, isCleanEntry, validateImport,
  normalizeTestUrl, classifyUrl, generateCss, minifyCss, kagiCount,
};
if (typeof window !== "undefined") window.KagiProvenance = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
