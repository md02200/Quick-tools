var test = require("node:test");
var assert = require("node:assert/strict");

function ageFromDob(iso, now) {
  var parts = iso.split("-");
  var by = Number(parts[0]);
  var bm = Number(parts[1]);
  var bd = Number(parts[2]);
  var ny = now.getFullYear();
  var nm = now.getMonth() + 1;
  var nd = now.getDate();
  var y = ny - by;
  var m = nm - bm;
  var day = nd - bd;
  if (day < 0) {
    m--;
    var prevM = nm - 1;
    var prevY = ny;
    if (prevM < 1) { prevM = 12; prevY -= 1; }
    var dim = new Date(prevY, prevM, 0).getDate();
    day = nd + (dim - Math.min(bd, dim));
  }
  if (m < 0) { y--; m += 12; }
  return { y: y, m: m, day: day };
}

function textToBinary(t) {
  return Array.from(new TextEncoder().encode(t)).map(function (b) {
    return b.toString(2).padStart(8, "0");
  }).join(" ");
}

function binaryToText(t) {
  var bits = t.replace(/\s/g, "");
  var bytes = new Uint8Array(bits.length / 8);
  for (var i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  return new TextDecoder().decode(bytes);
}

test("age uses real month lengths", function () {
  var now = new Date(2026, 2, 1);
  var age = ageFromDob("2026-01-31", now);
  assert.equal(age.y, 0);
  assert.equal(age.m, 1);
  assert.equal(age.day, 1);
});

test("age from end of month to next day", function () {
  var now = new Date(2026, 1, 1);
  var age = ageFromDob("2026-01-31", now);
  assert.equal(age.y, 0);
  assert.equal(age.m, 0);
  assert.equal(age.day, 1);
});

test("age rejects future dates by negative years", function () {
  var now = new Date(2026, 0, 1);
  var age = ageFromDob("2027-01-01", now);
  assert.equal(age.y < 0, true);
});

test("binary round-trip supports unicode", function () {
  var src = "café";
  assert.equal(binaryToText(textToBinary(src)), src);
});
