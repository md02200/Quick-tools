var test = require("node:test");
var assert = require("node:assert/strict");
var fs = require("node:fs");
var path = require("node:path");
var vm = require("node:vm");

var root = path.join(__dirname, "..");
var sandbox = { window: {}, globalThis: {}, location: { pathname: "/" } };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync(path.join(root, "js", "tools-catalog.js"), "utf8"), sandbox);
var catalog = sandbox.QTCatalog;

test("catalog has existing plus 100 extra tools", function () {
  assert.equal(catalog.existing.length, 23);
  assert.ok(catalog.extra.length >= 100);
  assert.equal(catalog.all.length, catalog.existing.length + catalog.extra.length);
});

test("tool ids are unique and extra tools are not ready", function () {
  var seen = {};
  catalog.all.forEach(function (tool) {
    assert.ok(tool.id, "missing id");
    assert.equal(seen[tool.id], undefined, "duplicate id " + tool.id);
    seen[tool.id] = true;
  });
  catalog.extra.forEach(function (tool) {
    if (!tool.ready) assert.equal(tool.ready, false);
    assert.ok(fs.existsSync(path.join(root, "tools", tool.id + ".html")), tool.id);
  });
  catalog.existing.forEach(function (tool) {
    assert.equal(tool.ready, true);
    assert.ok(fs.existsSync(path.join(root, "tools", tool.id + ".html")), tool.id);
  });
});

test("fuzzy search finds core and extra tools", function () {
  var pdf = catalog.search("merge pdf", 5);
  assert.equal(pdf[0].id, "pdf-merge");
  var uuid = catalog.search("uuid", 5).map(function (t) { return t.id; });
  assert.ok(uuid.indexOf("uuid-generator") !== -1);
  var empty = catalog.search("zzzxnotatool", 5);
  assert.equal(empty.length, 0);
});

test("search matches tool names only, not descriptions", function () {
  assert.ok(catalog.matchName);
  assert.ok(catalog.matchName("Word Counter", "word"));
  assert.ok(catalog.matchName("Word Counter", "WORD counter"));
  assert.equal(catalog.matchName("Word Counter", "reading time"), 0);
  var byDesc = catalog.search("reading time", 20);
  assert.equal(byDesc.length, 0);
  var byBrowser = catalog.search("stays in your browser", 20);
  assert.equal(byBrowser.length, 0);
  var byName = catalog.search("word counter", 5);
  assert.equal(byName[0].id, "word-counter");
  assert.equal(catalog.search("asdfqwerty", 5).length, 0);
});

test("toolUrl is relative from homepage", function () {
  assert.equal(catalog.toolUrl("word-counter"), "tools/word-counter.html");
});

test("everyday tools are registered and searchable", function () {
  var ids = [
    "activation-code-extractor",
    "smart-auto-correct",
    "paragraph-formatter",
    "social-banner-resizer",
    "instagram-grid-splitter",
    "kitchen-recipe-converter",
    "baby-size-calculator",
    "water-intake-tracker",
    "quick-budgeter",
    "meal-planner",
    "study-timetable",
    "face-info-blur"
  ];
  ids.forEach(function (id) {
    assert.ok(catalog.byId[id], id);
    assert.equal(catalog.byId[id].ready, true);
    var html = fs.readFileSync(path.join(root, "tools", id + ".html"), "utf8");
    assert.equal(html.indexOf("data-placeholder"), -1, id + " still placeholder");
    assert.ok(html.indexOf("everyday-tools.js") !== -1, id);
    assert.ok(html.indexOf("ADMAVEN_POPUNDER_SRC=\"\"") !== -1, id);
  });
  assert.equal(catalog.search("instagram grid", 5)[0].id, "instagram-grid-splitter");
  assert.equal(catalog.search("water intake", 5)[0].id, "water-intake-tracker");
  assert.equal(catalog.search("meal planner", 5)[0].id, "meal-planner");
});

test("locale homepages use the English dashboard layout", function () {
  ["de", "fr", "es", "ar"].forEach(function (lang) {
    var html = fs.readFileSync(path.join(root, lang, "index.html"), "utf8");
    assert.ok(html.indexOf('id="new-tools"') !== -1, lang + " missing #new-tools");
    assert.ok(html.indexOf('id="categories"') !== -1, lang + " missing #categories");
    assert.ok(html.indexOf("dashboard.js") !== -1, lang + " missing dashboard.js");
    assert.ok(html.indexOf("tools-catalog.js") !== -1, lang + " missing catalog");
    assert.ok(html.indexOf("i18n.js") !== -1, lang + " missing i18n");
    assert.ok(html.indexOf('data-palette-open') !== -1, lang + " missing palette button");
  });
});

test("every tool sits in one of the nine homepage categories", function () {
  var ids = catalog.categories.map(function (c) { return String(c.id); });
  assert.equal(ids.join(","), "text,images,developer,calculators,files,creative,productivity,audio,security");
  catalog.all.forEach(function (tool) {
    assert.ok(ids.indexOf(tool.category) !== -1, tool.id + " has unknown category " + tool.category);
  });
  ids.forEach(function (id) {
    var n = catalog.all.filter(function (t) { return t.category === id; }).length;
    assert.ok(n > 0, "empty category " + id);
  });
});
