const { test } = require("node:test");
const assert = require("node:assert/strict");
const { generateCss, minifyCss, kagiCount, DEFAULT_LISTS } = require("../generator.js");

test("minify: strings survive unchanged", () => {
  assert.equal(minifyCss('a::before { content: "\\25B8  " counter(x) " more"; }'), 'a::before{content:"\\25B8  " counter(x) " more"}');
  assert.ok(minifyCss('a { content: "Copy search link"; }').includes('"Copy search link"'));
  assert.equal(minifyCss("a { content: 'it\\'s  here'; }"), "a{content:'it\\'s  here'}");
});

test("minify: descendant combinator, pseudo-class and calc spacing kept", () => {
  assert.equal(minifyCss(".a .b { x: 1; }"), ".a .b{x:1}");
  assert.equal(minifyCss(".a { & a.x { y: 2; } }"), ".a{& a.x{y:2}}");
  assert.equal(minifyCss("x :is(.y) { z: 3; }"), "x :is(.y){z:3}");
  assert.equal(minifyCss("x:is(.y) { z: 3; }"), "x:is(.y){z:3}");
  assert.ok(minifyCss("a { top: calc(100% + 36px); }").includes("calc(100% + 36px)"));
  assert.ok(minifyCss("a { top: calc(anchor(bottom) - var(--dt-tab-h)); }").includes("calc(anchor(bottom) - var(--dt-tab-h))"));
});

test("minify: child combinator, commas, !important, last semicolon", () => {
  assert.equal(minifyCss("a > b , c { color: red !important ; margin: 0 ; }"), "a>b,c{color:red!important;margin:0}");
});

test("minify: media query", () => {
  assert.equal(minifyCss("@media (min-width: 641px) {\n  a { b: c; }\n}"), "@media (min-width:641px){a{b:c}}");
  assert.ok(minifyCss("@media (min-width: 1px) and (max-width: 9px) { a { b: c; } }").includes(") and ("));
});

test("minify: comments go, except one at the very start", () => {
  assert.equal(minifyCss("/* header */ a { b: c; /* x */ d: e; }"), "/* header */ a{b:c;d:e}");
  assert.equal(minifyCss("a { b: c; } /* tail */"), "a{b:c}");
  assert.equal(minifyCss("a /* x */ b { c: d; }"), "a b{c:d}");
});

test("minify: idempotent", () => {
  const once = minifyCss(generateCss(DEFAULT_LISTS));
  assert.equal(minifyCss(once), once);
});

test("minify: the output has no line breaks; only the header comment remains, and it is first", () => {
  const css = minifyCss(generateCss(DEFAULT_LISTS));
  assert.ok(!css.includes("\n"));
  assert.ok(css.startsWith("/* Kagi Provenance theme."));
  assert.equal(css.indexOf("/*", 2), -1);
  assert.equal(kagiCount(css), css.length);
});

test("Kagi's count doubles line breaks", () => {
  assert.equal(kagiCount("a\nb\n"), 6);
});

test("minify: only whitespace, comments and the last semicolons change", () => {
  const norm = (css) => css
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '"S"')
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, "")
    .replace(/;\}/g, "}");
  const readable = generateCss(DEFAULT_LISTS);
  assert.equal(norm(minifyCss(readable)), norm(readable));
  assert.ok(readable.length - minifyCss(readable).length >= 2500);
});
