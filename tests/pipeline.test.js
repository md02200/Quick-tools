var test = require("node:test");
var assert = require("node:assert/strict");
var fs = require("node:fs");
var path = require("node:path");
var vm = require("node:vm");

function load() {
  var store = {};
  var href = "about:blank";
  var sandbox = {
    window: {},
    globalThis: {},
    sessionStorage: {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
      setItem: function (k, v) { store[k] = String(v); },
      removeItem: function (k) { delete store[k]; }
    },
    location: {
      get href() { return href; },
      set href(v) { href = v; }
    }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "js", "tools-catalog.js"), "utf8"), sandbox);
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "js", "pipeline.js"), "utf8"), sandbox);
  return { sandbox: sandbox, store: store };
}

test("pipeline send stores payload and navigates", function () {
  var ctx = load();
  ctx.sandbox.QTPipeline.send("word-counter", "hello chain", { from: "case-converter" });
  var data = JSON.parse(ctx.store["qt-pipeline"]);
  assert.equal(data.to, "word-counter");
  assert.equal(data.text, "hello chain");
  assert.equal(data.from, "case-converter");
  assert.equal(ctx.sandbox.location.href, "tools/word-counter.html");
});

test("pipeline consume matches target and clears", function () {
  var ctx = load();
  ctx.sandbox.QTPipeline.send("slugify", "Hello World", { from: "case-converter" });
  assert.equal(ctx.sandbox.QTPipeline.consume("other"), null);
  var got = ctx.sandbox.QTPipeline.consume("slugify");
  assert.equal(got.text, "Hello World");
  assert.equal(ctx.sandbox.QTPipeline.peek(), null);
});
