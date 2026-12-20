(function () {
  var preview = document.getElementById("glass-preview");
  var snippet = document.getElementById("snippet");
  var blur = document.getElementById("blur");
  var opacity = document.getElementById("opacity");
  var radius = document.getElementById("radius");
  var sat = document.getElementById("sat");
  var color = document.getElementById("tint");
  var copyBtn = document.getElementById("copy");

  function hexToRgb(hex) {
    return [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16)
    ];
  }

  function paint() {
    var rgb = hexToRgb(color.value);
    var a = Number(opacity.value);
    var b = Number(blur.value);
    var r = Number(radius.value);
    var s = Number(sat.value);
    document.getElementById("blurVal").textContent = b + "px";
    document.getElementById("opacityVal").textContent = a;
    document.getElementById("radiusVal").textContent = r + "px";
    document.getElementById("satVal").textContent = s + "%";
    var bg = "rgba(" + rgb[0] + ", " + rgb[1] + ", " + rgb[2] + ", " + a + ")";
    var css =
      "background: " + bg + ";\n" +
      "backdrop-filter: blur(" + b + "px) saturate(" + s + "%);\n" +
      "-webkit-backdrop-filter: blur(" + b + "px) saturate(" + s + "%);\n" +
      "border: 1px solid rgba(255, 255, 255, 0.28);\n" +
      "border-radius: " + r + "px;";
    preview.style.cssText = css + "padding:28px;color:#1e3a4c;min-height:140px;display:flex;align-items:center;justify-content:center;font-weight:700;";
    snippet.value = ".glass {\n  " + css.replace(/\n/g, "\n  ") + "\n}";
  }

  ["input", "change"].forEach(function (ev) {
    [blur, opacity, radius, sat, color].forEach(function (el) {
      el.addEventListener(ev, paint);
    });
  });

  copyBtn.addEventListener("click", function () {
    if (!navigator.clipboard || !navigator.clipboard.writeText) return;
    navigator.clipboard.writeText(snippet.value).then(function () {
      copyBtn.textContent = "Copied";
      setTimeout(function () { copyBtn.textContent = "Copy CSS"; }, 1400);
    }).catch(function () {});
  });

  paint();
})();
