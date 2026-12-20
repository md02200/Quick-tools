(function () {
  var UI = window.QTToolUI;
  var run = document.getElementById("run");
  var status = document.getElementById("status");
  var input = document.getElementById("file");
  var panel = document.getElementById("drop-panel");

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
        reject(new Error(file.name));
      };
      img.src = url;
    });
  }

  function rasterToPngBytes(img) {
    var canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    canvas.getContext("2d").drawImage(img, 0, 0);
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (!blob) return reject(new Error("canvas"));
        blob.arrayBuffer().then(resolve, reject);
      }, "image/png");
    });
  }

  var list = UI.createFileList({
    holder: document.getElementById("file-list"),
    multiple: true,
    acceptExt: [".jpg", ".jpeg", ".png", ".webp", ".gif"],
    acceptMime: ["image/jpeg", "image/png", "image/webp", "image/gif"],
    onReject: function (name) {
      UI.setStatus(status, "Skipped " + name + ". Use JPG, PNG, WebP or GIF.", "error");
    },
    onChange: function (files) {
      run.disabled = files.length < 1;
      if (!files.length) UI.setStatus(status, "Add at least one image.", "idle");
      else UI.setStatus(status, files.length + " image(s) ready.", "ok");
    }
  });

  input.addEventListener("change", function () {
    list.addFiles(input.files);
    input.value = "";
  });
  UI.bindDropZone(panel, function (files) { list.addFiles(files); });

  run.addEventListener("click", async function () {
    var files = list.getFiles();
    if (!files.length) return;
    UI.setBusy(run, true);
    UI.setStatus(status, "Working…", "working");
    var failed = [];
    try {
      var doc = await PDFLib.PDFDocument.create();
      for (var i = 0; i < files.length; i++) {
        try {
          var file = files[i];
          var type = (file.type || "").toLowerCase();
          var name = file.name.toLowerCase();
          var img = await loadImage(file);
          var embedded;
          if (type === "image/jpeg" || name.endsWith(".jpg") || name.endsWith(".jpeg")) {
            embedded = await doc.embedJpg(await file.arrayBuffer());
          } else if (type === "image/png" || name.endsWith(".png")) {
            embedded = await doc.embedPng(await file.arrayBuffer());
          } else {
            embedded = await doc.embedPng(await rasterToPngBytes(img));
          }
          var page = doc.addPage([embedded.width, embedded.height]);
          page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
        } catch (err) {
          failed.push(files[i].name);
          list.setError(files[i].name);
        }
      }
      if (doc.getPageCount() < 1) {
        UI.setStatus(status, "No images could be added.", "error");
        return;
      }
      var bytes = await doc.save();
      UI.downloadBlob(new Blob([bytes], { type: "application/pdf" }), "images.pdf");
      var extra = failed.length ? " Skipped: " + failed.join(", ") + "." : "";
      UI.setStatus(status, "Download started." + extra, "ok");
    } catch (e) {
      UI.setStatus(status, "This file is too large for this browser. Try fewer or smaller files.", "error");
    } finally {
      UI.setBusy(run, false);
      run.disabled = list.getFiles().length < 1;
    }
  });
})();
