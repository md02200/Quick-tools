(function () {
  var UI = window.QTToolUI;
  var run = document.getElementById("run");
  var status = document.getElementById("status");
  var input = document.getElementById("file");
  var panel = document.getElementById("drop-panel");
  var quality = document.getElementById("quality");
  var qualityVal = document.getElementById("qualityVal");
  var maxWidth = document.getElementById("maxWidth");
  var preview = document.getElementById("preview");
  var origSize = document.getElementById("origSize");
  var newSize = document.getElementById("newSize");
  var currentFile = null;
  var currentBlob = null;
  var compressJob = 0;
  var previewUrl = "";

  quality.addEventListener("input", function () {
    qualityVal.textContent = quality.value;
    if (currentFile) compress();
  });
  maxWidth.addEventListener("change", function () { if (currentFile) compress(); });
  document.querySelectorAll('input[name="fmt"]').forEach(function (el) {
    el.addEventListener("change", function () { if (currentFile) compress(); });
  });

  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("decode"));
      };
      img.src = url;
    });
  }

  async function compress() {
    if (!currentFile) return;
    var job = ++compressJob;
    var file = currentFile;
    UI.setStatus(status, "Working…", "working");
    run.disabled = true;
    try {
      var img = await loadImage(file);
      if (job !== compressJob) return;
      var max = Number(maxWidth.value);
      var w = img.naturalWidth || img.width;
      var h = img.naturalHeight || img.height;
      if (max > 0 && w > max) {
        h = Math.round(h * (max / w));
        w = max;
      }
      var canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext("2d");
      var fmt = document.querySelector('input[name="fmt"]:checked').value;
      if (fmt === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(img, 0, 0, w, h);
      var blob = await new Promise(function (resolve, reject) {
        canvas.toBlob(function (next) {
          if (!next) reject(new Error("canvas"));
          else resolve(next);
        }, fmt, Number(quality.value));
      });
      if (job !== compressJob) return;
      currentBlob = blob;
      origSize.textContent = UI.formatBytes(file.size);
      newSize.textContent = UI.formatBytes(currentBlob.size);
      preview.hidden = false;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(currentBlob);
      preview.src = previewUrl;
      run.disabled = false;
      if (currentBlob.size >= file.size) {
        UI.setStatus(status, "Compressed file is not smaller. You can still download it.", "idle");
      } else {
        UI.setStatus(status, "Ready to download.", "ok");
      }
    } catch (e) {
      if (job !== compressJob) return;
      currentBlob = null;
      UI.setStatus(status, "This file is too large for this browser. Try fewer or smaller files.", "error");
    }
  }

  var list = UI.createFileList({
    holder: document.getElementById("file-list"),
    multiple: false,
    acceptExt: [".jpg", ".jpeg", ".png", ".webp"],
    acceptMime: ["image/jpeg", "image/png", "image/webp"],
    onReject: function (name) {
      UI.setStatus(status, "Skipped " + name + ". Use JPG, PNG or WebP.", "error");
    },
    onChange: function (files) {
      compressJob += 1;
      currentFile = files[0] || null;
      currentBlob = null;
      preview.hidden = true;
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = "";
      }
      preview.removeAttribute("src");
      run.disabled = true;
      if (!currentFile) {
        origSize.textContent = "—";
        newSize.textContent = "—";
        UI.setStatus(status, "Choose an image.", "idle");
        return;
      }
      compress();
    }
  });

  input.addEventListener("change", function () {
    list.addFiles(input.files);
    input.value = "";
  });
  UI.bindDropZone(panel, function (files) { list.addFiles(files); });

  run.addEventListener("click", function () {
    if (!currentBlob) return;
    var fmt = document.querySelector('input[name="fmt"]:checked').value;
    var name = fmt === "image/webp" ? "compressed.webp" : fmt === "image/png" ? "compressed.png" : "compressed.jpg";
    UI.downloadBlob(currentBlob, name);
    UI.setStatus(status, "Download started.", "ok");
  });
})();
