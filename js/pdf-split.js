(function () {
  var UI = window.QTToolUI;
  var run = document.getElementById("run");
  var status = document.getElementById("status");
  var input = document.getElementById("file");
  var panel = document.getElementById("drop-panel");
  var pageCountEl = document.getElementById("page-count");
  var startEl = document.getElementById("start");
  var endEl = document.getElementById("end");
  var rangeFields = document.getElementById("range-fields");
  var pageCount = 0;
  var loadedBytes = null;
  var loadJob = 0;

  document.querySelectorAll('input[name="mode"]').forEach(function (el) {
    el.addEventListener("change", function () {
      rangeFields.hidden = document.querySelector('input[name="mode"]:checked').value !== "range";
    });
  });

  var list = UI.createFileList({
    holder: document.getElementById("file-list"),
    multiple: false,
    acceptExt: [".pdf"],
    acceptMime: ["application/pdf"],
    onReject: function (name) {
      UI.setStatus(status, "Skipped " + name + ". Use a PDF.", "error");
    },
    onChange: async function (files) {
      var job = ++loadJob;
      pageCount = 0;
      loadedBytes = null;
      run.disabled = true;
      pageCountEl.hidden = true;
      if (!files.length) {
        UI.setStatus(status, "Choose a PDF.", "idle");
        return;
      }
      var file = files[0];
      UI.setStatus(status, "Working…", "working");
      try {
        var bytes = await file.arrayBuffer();
        if (job !== loadJob) return;
        var src = await PDFLib.PDFDocument.load(bytes.slice(0));
        if (job !== loadJob) return;
        loadedBytes = bytes;
        pageCount = src.getPageCount();
        pageCountEl.hidden = false;
        pageCountEl.textContent = "This PDF has " + pageCount + " pages.";
        startEl.value = "1";
        endEl.value = String(pageCount);
        startEl.max = pageCount;
        endEl.max = pageCount;
        run.disabled = false;
        UI.setStatus(status, "Ready to split.", "ok");
      } catch (e) {
        if (job !== loadJob) return;
        list.setError(file.name);
        UI.setStatus(status, "Could not read " + file.name + ". Use a valid PDF.", "error");
      }
    }
  });

  input.addEventListener("change", function () {
    list.addFiles(input.files);
    input.value = "";
  });
  UI.bindDropZone(panel, function (files) { list.addFiles(files); });

  run.addEventListener("click", async function () {
    if (!loadedBytes || pageCount < 1) return;
    var mode = document.querySelector('input[name="mode"]:checked').value;
    UI.setBusy(run, true);
    UI.setStatus(status, "Working…", "working");
    try {
      var src = await PDFLib.PDFDocument.load(loadedBytes.slice(0));
      if (mode === "range") {
        var start = Number(startEl.value);
        var end = Number(endEl.value);
        if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end > pageCount || start > end) {
          UI.setStatus(status, "Use a start and end between 1 and " + pageCount + ".", "error");
          return;
        }
        var outDoc = await PDFLib.PDFDocument.create();
        var indices = [];
        for (var i = start - 1; i <= end - 1; i++) indices.push(i);
        var pages = await outDoc.copyPages(src, indices);
        pages.forEach(function (p) { outDoc.addPage(p); });
        var bytes = await outDoc.save();
        UI.downloadBlob(new Blob([bytes], { type: "application/pdf" }), "pages-" + start + "-" + end + ".pdf");
      } else {
        var zip = new JSZip();
        for (var p = 0; p < pageCount; p++) {
          var doc = await PDFLib.PDFDocument.create();
          var copied = await doc.copyPages(src, [p]);
          doc.addPage(copied[0]);
          zip.file("page-" + (p + 1) + ".pdf", await doc.save());
        }
        var zipBlob = await zip.generateAsync({ type: "blob" });
        UI.downloadBlob(zipBlob, "pages.zip");
      }
      UI.setStatus(status, "Download started.", "ok");
    } catch (e) {
      UI.setStatus(status, "This file is too large for this browser. Try fewer or smaller files.", "error");
    } finally {
      UI.setBusy(run, false);
      run.disabled = !loadedBytes;
    }
  });
})();
