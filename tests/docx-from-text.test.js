var test = require("node:test");
var assert = require("node:assert/strict");
var fs = require("node:fs");
var path = require("node:path");
var vm = require("node:vm");

var src = fs.readFileSync(path.join(__dirname, "..", "js", "docx-from-text.js"), "utf8");
var sandbox = { window: {} };
sandbox.window = sandbox;
vm.runInNewContext(src, sandbox);
var D = sandbox.window.QTDocx;

test("escapeXml", function () {
  assert.equal(D.escapeXml('A & B <C> "x"'), "A &amp; B &lt;C&gt; &quot;x&quot;");
});

test("documentXml wraps lines as paragraphs", function () {
  var xml = D.documentXml("Hello\nWorld");
  assert.match(xml, /<w:t xml:space="preserve">Hello<\/w:t>/);
  assert.match(xml, /<w:t xml:space="preserve">World<\/w:t>/);
  assert.match(xml, /w:document/);
});

test("office xml parts exist", function () {
  assert.match(D.contentTypesXml(), /document\.xml/);
  assert.match(D.relsXml(), /officeDocument/);
  assert.match(D.documentRelsXml(), /relationships/);
});
