var test = require("node:test");
var assert = require("node:assert/strict");
var fs = require("node:fs");
var path = require("node:path");
var vm = require("node:vm");

var src = fs.readFileSync(path.join(__dirname, "..", "js", "tool-ui.js"), "utf8");
function el() {
  return {
    className: "",
    textContent: "",
    disabled: false,
    appendChild: function () {},
    addEventListener: function () {},
    setAttribute: function () {},
    removeAttribute: function () {}
  };
}
var sandbox = { window: {}, document: { createElement: function () { return el(); } } };
sandbox.window = sandbox;
vm.runInNewContext(src, sandbox);
var UI = sandbox.window.QTToolUI;

test("formatBytes", function () {
  assert.equal(UI.formatBytes(0), "0 B");
  assert.equal(UI.formatBytes(1023), "1023 B");
  assert.equal(UI.formatBytes(1024), "1.0 KB");
  assert.equal(UI.formatBytes(1536), "1.5 KB");
  assert.equal(UI.formatBytes(1048576), "1.0 MB");
});

test("isAllowedFile by extension and mime", function () {
  var pdf = { acceptExt: [".pdf"], acceptMime: ["application/pdf"] };
  assert.equal(UI.isAllowedFile({ name: "a.pdf", type: "application/pdf" }, pdf), true);
  assert.equal(UI.isAllowedFile({ name: "a.PDF", type: "" }, pdf), true);
  assert.equal(UI.isAllowedFile({ name: "a.docx", type: "application/pdf" }, pdf), false);
  assert.equal(UI.isAllowedFile({ name: "a.txt", type: "text/plain" }, pdf), false);
  var img = { acceptExt: [".jpg", ".jpeg", ".png", ".webp", ".gif"], acceptMime: ["image/jpeg", "image/png", "image/webp", "image/gif"] };
  assert.equal(UI.isAllowedFile({ name: "x.webp", type: "image/webp" }, img), true);
  assert.equal(UI.isAllowedFile({ name: "x.bmp", type: "image/bmp" }, img), false);
});

test("addFiles reports rejects after onChange", function () {
  var calls = [];
  var holder = {
    innerHTML: "",
    appendChild: function () {}
  };
  var list = UI.createFileList({
    holder: holder,
    multiple: true,
    acceptExt: [".pdf"],
    acceptMime: ["application/pdf"],
    onReject: function (name) { calls.push("reject:" + name); },
    onChange: function (files) { calls.push("change:" + files.length); }
  });
  list.addFiles([
    { name: "a.pdf", type: "application/pdf", size: 10 },
    { name: "b.txt", type: "text/plain", size: 4 }
  ]);
  assert.deepEqual(calls, ["change:1", "reject:b.txt"]);
});
