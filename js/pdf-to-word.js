(function () {
  var UI = window.QTToolUI;
  pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";

  var run = document.getElementById("run");
  var copy = document.getElementById("copy");
  var status = document.getElementById("status");
  var input = document.getElementById("file");
  var panel = document.getElementById("drop-panel");
  var preview = document.getElementById("preview");
  var extracted = "";
  var baseName = "document";
  var loadJob = 0;

  function basename(name) {
    return String(name || "document").replace(/\.pdf$/i, "") || "document";
  }

  async function extractText(bytes) {
    var pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
    var parts = [];
    for (var i = 1; i <= pdf.numPages; i++) {
      var page = await pdf.getPage(i);
      var content = await page.getTextContent();
      var line = content.items.map(function (item) { return item.str; }).join(" ");
      parts.push(line.replace(/\s+/g, " ").trim());
    }
    return parts.join("\n\n").trim();
  }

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
      extracted = "";
      preview.value = "";
      run.disabled = true;
      copy.disabled = true;
      if (!files.length) {
        UI.setStatus(status, "Choose a PDF.", "idle");
        return;
      }
      var file = files[0];
      baseName = basename(file.name);
      UI.setStatus(status, "Working…", "working");
      try {
        var text = await extractText(await file.arrayBuffer());
        if (job !== loadJob) return;
        extracted = text;
        preview.value = extracted;
        if (!extracted) {
          UI.setStatus(status, "No text found. Scanned pages and images are not converted.", "error");
          return;
        }
        run.disabled = false;
        copy.disabled = false;
        UI.setStatus(status, "Text extracted. Download or copy.", "ok");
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
    if (!extracted) return;
    UI.setBusy(run, true);
    UI.setStatus(status, "Working…", "working");
    try {
      var blob = await QTDocx.blobFromText(extracted);
      UI.downloadBlob(blob, baseName + ".docx");
      UI.setStatus(status, "Download started.", "ok");
    } catch (e) {
      UI.setStatus(status, "This file is too large for this browser. Try fewer or smaller files.", "error");
    } finally {
      UI.setBusy(run, false);
      run.disabled = !extracted;
    }
  });

  copy.addEventListener("click", function () {
    if (!extracted) return;
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      UI.setStatus(status, "Could not copy text.", "error");
      return;
    }
    navigator.clipboard.writeText(extracted).then(function () {
      copy.textContent = "Copied";
      setTimeout(function () { copy.textContent = "Copy text"; }, 1400);
    }).catch(function () {
      UI.setStatus(status, "Could not copy text.", "error");
    });
  });
})();
