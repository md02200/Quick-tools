var test = require("node:test");
var assert = require("node:assert/strict");
var fs = require("node:fs");
var path = require("node:path");
var vm = require("node:vm");

var sandbox = { window: {}, globalThis: {} };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "js", "everyday-lib.js"), "utf8"), sandbox);
var lib = sandbox.QTEveryday;

test("extracts hyphenated activation codes, coupons and urls from promo clutter", function () {
  var src = "CONGRATS!!! Click https://shop.example/deal NOW.\nYour activation code is: ABCD-EFGH-IJKL-MNOP\nUse coupon SAVE20 at checkout www.brand.test/go\nLicense key XXXX-YYYY-ZZZZ";
  var res = lib.extractActivation(src);
  assert.ok(res.codes.indexOf("ABCD-EFGH-IJKL-MNOP") !== -1);
  assert.ok(res.codes.indexOf("XXXX-YYYY-ZZZZ") !== -1);
  assert.ok(res.coupons.indexOf("SAVE20") !== -1);
  assert.ok(res.urls.some(function (u) { return /shop\.example/.test(u); }));
  assert.ok(res.count >= 4);
  assert.equal(res.text.indexOf("No codes") === -1, true);
});

test("extractor ignores empty input", function () {
  var res = lib.extractActivation("   ");
  assert.equal(res.count, 0);
  assert.match(res.text, /No codes/);
});

test("smart auto-correct fixes comma and period spacing", function () {
  var out = lib.smartAutoCorrect("Hello ,world .How are you ?Fine !");
  assert.equal(out, "Hello, world. How are you? Fine!");
});

test("smart auto-correct leaves urls and decimals alone", function () {
  var src = "See https://ex.com/a,b and 3.14 vs 2.0.";
  var out = lib.smartAutoCorrect(src);
  assert.match(out, /https:\/\/ex\.com\/a,b/);
  assert.match(out, /3\.14/);
});

test("paragraph formatter groups a wall of text", function () {
  var src = "One sentence. Two sentence. Three sentence. Four sentence. Five sentence. Six sentence.";
  var out = lib.formatParagraphs(src, { sentencesPerParagraph: 2 });
  var paras = out.split("\n\n");
  assert.equal(paras.length, 3);
  assert.equal(paras[0], "One sentence. Two sentence.");
});

test("paragraph formatter keeps existing blank-line blocks", function () {
  var src = "First block still one para.\nStill same.\n\nSecond block.";
  var out = lib.formatParagraphs(src);
  assert.equal(out.split("\n\n").length, 2);
});

test("cooking volume conversion cup to ml", function () {
  var res = lib.convertCooking(1, "cup", "ml");
  assert.equal(res.ok, true);
  assert.ok(Math.abs(res.value - 240) < 0.01);
});

test("cooking weight conversion grams to ounces", function () {
  var res = lib.convertCooking(28.3495, "g", "oz");
  assert.equal(res.ok, true);
  assert.ok(Math.abs(res.value - 1) < 0.01);
});

test("cooking volume to weight uses density", function () {
  var water = lib.convertCooking(1, "cup", "g", "water");
  var flour = lib.convertCooking(1, "cup", "g", "flour");
  assert.ok(water.value > 230);
  assert.ok(flour.value < water.value);
});

test("scale recipe doubles mixed fractions", function () {
  var res = lib.scaleRecipe("1 1/2 cups flour\n2 eggs", 2, 4);
  assert.equal(res.ok, true);
  assert.match(res.text, /3 cups flour/);
  assert.match(res.text, /4 eggs/);
});

test("baby size maps newborn weight to newborn diaper", function () {
  var res = lib.babySize(0.5, 3.5, "kg");
  assert.equal(res.ok, true);
  assert.equal(res.diaper, "Newborn");
  assert.match(res.clothes, /Newborn|0-3/);
});

test("baby size uses pounds", function () {
  var res = lib.babySize(8, 18, "lb");
  assert.equal(res.ok, true);
  assert.ok(res.diaper.indexOf("Size") !== -1);
});

test("water intake scales with weight and activity", function () {
  var light = lib.waterIntake(70, "kg", "light", 250);
  var active = lib.waterIntake(70, "kg", "active", 250);
  assert.equal(light.ok, true);
  assert.equal(light.ml, 2450);
  assert.ok(active.ml > light.ml);
  assert.equal(light.glasses, 10);
});

test("budget remaining subtracts expenses", function () {
  var res = lib.budgetRemaining(100, [{ amount: 12.5 }, { amount: 7.5 }]);
  assert.equal(res.spent, 20);
  assert.equal(res.remaining, 80);
  assert.equal(res.over, false);
});

test("budget remaining flags overspend", function () {
  var res = lib.budgetRemaining(10, [{ amount: 12 }]);
  assert.equal(res.over, true);
  assert.equal(res.remaining, -2);
});

test("cover crop keeps dest aspect", function () {
  var r = lib.coverSourceRect(2000, 1000, 1500, 500, 0.5, 0.5);
  assert.ok(Math.abs(r.sw / r.sh - 1500 / 500) < 0.01);
  assert.ok(r.sw <= 2000 && r.sh <= 1000);
});

test("instagram 3x3 tiles and reverse post order", function () {
  var tiles = lib.gridTiles(900, 900, 3, 3);
  assert.equal(tiles.length, 9);
  assert.equal(tiles[0].w, 300);
  var order = lib.instagramPostOrder(tiles);
  assert.equal(order[0].index, 8);
  assert.equal(order[8].index, 0);
});

test("pixelate averages a block", function () {
  var w = 4, h = 4;
  var data = new Uint8ClampedArray(w * h * 4);
  for (var i = 0; i < data.length; i += 4) {
    data[i] = i === 0 ? 255 : 0;
    data[i + 3] = 255;
  }
  lib.pixelateImageData(data, w, h, { x: 0, y: 0, w: 4, h: 4 }, 4);
  assert.equal(data[0], data[4]);
  assert.equal(data[1], 0);
});

test("grocery list unique from meal plan", function () {
  var plan = { Mon: { Breakfast: "Oats, Milk", Lunch: "Rice" }, Tue: { Breakfast: "oats" } };
  var items = lib.groceryFromMeals(plan);
  assert.equal(items.join("|"), "Oats|Milk|Rice");
});
