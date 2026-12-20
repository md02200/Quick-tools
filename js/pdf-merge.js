(function () {
  var UI = window.QTToolUI;
  var run = document.getElementById("run");
  var status = document.getElementById("status");
  var input = document.getElementById("file");
  var panel = document.getElementById("drop-panel");

  var list = UI.createFileList({
    holder: document.getElementById("file-list"),
    multiple: true,
    acceptExt: [".pdf"],
    acceptMime: ["application/pdf"],
    onReject: function (name) {
      UI.setStatus(status, "Skipped " + name + ". Use a PDF.", "error");
    },
    onChange: function (files) {
      run.disabled = files.length < 2;
      if (files.length < 2) UI.setStatus(status, "Add at least two PDF files.", "idle");
      else UI.setStatus(status, files.length + " files ready.", "ok");
    }
  });

  input.addEventListener("change", function () {
    list.addFiles(input.files);
    input.value = "";
  });
  UI.bindDropZone(panel, function (files) { list.addFiles(files); });

  run.addEventListener("click", async function () {
    var files = list.getFiles();
    if (files.length < 2) return;
    UI.setBusy(run, true);
    UI.setStatus(status, "Working…", "working");
    try {
      var outDoc = await PDFLib.PDFDocument.create();
      for (var i = 0; i < files.length; i++) {
        var bytes = await files[i].arrayBuffer();
        var src;
        try {
          src = await PDFLib.PDFDocument.load(bytes);
        } catch (err) {
          list.setError(files[i].name);
          throw new Error("Could not read " + files[i].name + ". Use a valid PDF.");
        }
        var pages = await outDoc.copyPages(src, src.getPageIndices());
        pages.forEach(function (p) { outDoc.addPage(p); });
      }
      var pdfBytes = await outDoc.save();
      UI.downloadBlob(new Blob([pdfBytes], { type: "application/pdf" }), "merged.pdf");
      UI.setStatus(status, "Download started.", "ok");
    } catch (e) {
      var msg = e && e.message ? e.message : "This file is too large for this browser. Try fewer or smaller files.";
      UI.setStatus(status, msg, "error");
    } finally {
      UI.setBusy(run, false);
      run.disabled = list.getFiles().length < 2;
    }
  });
})();
