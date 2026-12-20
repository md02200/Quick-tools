(function () {
  var file = document.getElementById("file");
  var paste = document.getElementById("paste");
  var canvas = document.getElementById("canvas");
  var preview = document.getElementById("preview");
  var status = document.getElementById("status");
  var pngBtn = document.getElementById("png");
  var webpBtn = document.getElementById("webp");
  var scale = document.getElementById("scale");
  var scaleVal = document.getElementById("scaleVal");
  var ctx = canvas.getContext("2d");
  var lastSvg = "";

  function setStatus(msg, ok) {
    status.textContent = msg;
    status.className = ok ? "status ok" : "status";
  }

  function loadSvg(svgText) {
    lastSvg = svgText.trim();
    if (!lastSvg) return setStatus("Paste SVG markup or choose an .svg file.");
    if (lastSvg.indexOf("<svg") === -1) return setStatus("That file is not valid SVG.");
    var blob = new Blob([lastSvg], { type: "image/svg+xml;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var img = new Image();
    img.onload = function () {
      var factor = Number(scale.value) || 1;
      var w = Math.max(1, Math.round((img.naturalWidth || 512) * factor));
      var h = Math.max(1, Math.round((img.naturalHeight || 512) * factor));
      canvas.width = w;
      canvas.height = h;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      preview.hidden = false;
      pngBtn.disabled = false;
      webpBtn.disabled = false;
      URL.revokeObjectURL(url);
      setStatus("Ready. Click PNG or WebP to download.", true);
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      setStatus("Could not render this SVG.");
    };
    img.src = url;
  }

  function download(type) {
    if (!canvas.width) return;
    canvas.toBlob(function (blob) {
      if (!blob) return setStatus("Export failed in this browser.");
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "quicktools-svg." + (type === "image/webp" ? "webp" : "png");
      a.click();
      URL.revokeObjectURL(a.href);
      setStatus("Download started.", true);
    }, type, 0.92);
  }

  file.addEventListener("change", function () {
    var f = file.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () { loadSvg(String(reader.result || "")); };
    reader.readAsText(f);
  });

  document.getElementById("render").addEventListener("click", function () {
    loadSvg(paste.value);
  });

  scale.addEventListener("input", function () {
    scaleVal.textContent = scale.value + "x";
    if (lastSvg) loadSvg(lastSvg);
  });

  pngBtn.addEventListener("click", function () { download("image/png"); });
  webpBtn.addEventListener("click", function () { download("image/webp"); });
})();
