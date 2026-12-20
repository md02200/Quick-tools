# Working Client-Side Tools Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Merge PDF, Split PDF, PDF to Word, Image to PDF, and Image Compressor actually process files in the browser and download real output.

**Architecture:** Keep the static HTML site. Add `js/tool-ui.js` for picker/drop/status/download chrome, one script per tool, and `js/docx-from-text.js` for a minimal `.docx`. Load pdf-lib, PDF.js, and JSZip from pinned jsDelivr UMD URLs. Locale pages get the same scripts. Ads stay off.

**Tech Stack:** Static HTML/CSS/JS, pdf-lib 1.17.1, pdfjs-dist 3.11.174, JSZip 3.10.1, Node built-in `node:test` for pure helpers.

## Global Constraints

- `window.ADMAVEN_POPUNDER_SRC` stays `""` on every page. Do not enable ads.
- No backend, no bundler, no npm install. Classic `<script>` tags only (no `type="module"` on app files).
- User file bytes never leave the browser (`File.arrayBuffer()` / canvas only).
- CDN URLs are pinned:
  - `https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js` (`window.PDFLib`)
  - `https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js` (`window.pdfjsLib`)
  - `https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js`
  - `https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js` (`window.JSZip`)
- Five file tools stop loading `js/tool-stub.js`.
- Do not use `alert()`. Status goes in `#status`.
- Bump stylesheet query on touched pages from `style.css?v=6` to `style.css?v=7`.
- Follow existing IIFE style in `js/platform.js` (var, function, no modules).
- PDF to Word must show a visible warning: text only, no layout or images.

---

## File map

Create:

- `js/tool-ui.js` — drop zone, file list, status, download
- `js/pdf-merge.js`
- `js/pdf-split.js`
- `js/pdf-to-word.js`
- `js/image-to-pdf.js`
- `js/image-compressor.js`
- `js/docx-from-text.js`
- `tests/tool-ui.test.js`
- `tests/docx-from-text.test.js`

Modify:

- `css/style.css` — file list, drop zone, warning, range fields
- `tools/pdf-merge.html`
- `tools/pdf-split.html`
- `tools/pdf-to-word.html`
- `tools/image-to-pdf.html`
- `tools/image-compressor.html`
- Same five pages under `de/tools/`, `es/tools/`, `fr/tools/`, `ar/tools/` (script tags + main markup)

Do not modify `js/ads.js`, `js/tool-stub.js` (other tools still use it), or homepage cards.

---

### Task 1: Shared tool UI helpers + CSS

**Files:**
- Create: `js/tool-ui.js`
- Create: `tests/tool-ui.test.js`
- Modify: `css/style.css` (append after existing rules)

**Interfaces:**
- Consumes: nothing
- Produces: `window.QTToolUI` with:
  - `formatBytes(n: number): string`
  - `isAllowedFile(file: {name: string, type: string}, opts: {acceptExt: string[], acceptMime: string[]}): boolean`
  - `setStatus(el: Element, message: string, kind: "idle"|"working"|"ok"|"error"): void`
  - `setBusy(button: HTMLButtonElement, busy: boolean): void`
  - `downloadBlob(blob: Blob, filename: string): void`
  - `bindDropZone(panel: Element, onFiles: (FileList|File[]) => void): void`
  - `createFileList(opts): { addFiles(files), getFiles(): File[], clear(), setError(name: string) }`
    - `opts.holder: Element`
    - `opts.multiple: boolean`
    - `opts.acceptExt: string[]`
    - `opts.acceptMime: string[]`
    - `opts.onChange: (files: File[]) => void`
    - `opts.onReject: (filename: string) => void`

- [ ] **Step 1: Write the failing test**

Create `tests/tool-ui.test.js`:

```javascript
var test = require("node:test");
var assert = require("node:assert/strict");
var fs = require("node:fs");
var path = require("node:path");
var vm = require("node:vm");

var src = fs.readFileSync(path.join(__dirname, "..", "js", "tool-ui.js"), "utf8");
var sandbox = { window: {}, document: { createElement: function () { return {}; } } };
sandbox.window = sandbox;
vm.runInNewContext(src, sandbox);
var UI = sandbox.window.QTToolUI;

test("formatBytes", function () {
  assert.equal(UI.formatBytes(0), "0 B");
  assert.equal(UI.formatBytes(1023), "1023 B");
  assert.equal(UI.formatBytes(1024), "1.0 KB");
  assert.equal(UI.formatBytes(1536), "1.5 KB");
  assert.equal(UI.formatBytes(1048576), "1.0 MB");
});

test("isAllowedFile by extension and mime", function () {
  var pdf = { acceptExt: [".pdf"], acceptMime: ["application/pdf"] };
  assert.equal(UI.isAllowedFile({ name: "a.pdf", type: "application/pdf" }, pdf), true);
  assert.equal(UI.isAllowedFile({ name: "a.PDF", type: "" }, pdf), true);
  assert.equal(UI.isAllowedFile({ name: "a.docx", type: "application/pdf" }, pdf), false);
  assert.equal(UI.isAllowedFile({ name: "a.txt", type: "text/plain" }, pdf), false);
  var img = { acceptExt: [".jpg", ".jpeg", ".png", ".webp", ".gif"], acceptMime: ["image/jpeg", "image/png", "image/webp", "image/gif"] };
  assert.equal(UI.isAllowedFile({ name: "x.webp", type: "image/webp" }, img), true);
  assert.equal(UI.isAllowedFile({ name: "x.bmp", type: "image/bmp" }, img), false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/tool-ui.test.js`

Expected: FAIL (cannot open `js/tool-ui.js` or `QTToolUI` missing)

- [ ] **Step 3: Implement `js/tool-ui.js`**

```javascript
(function (root) {
  function formatBytes(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + " B";
    if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
    return (n / 1048576).toFixed(1) + " MB";
  }

  function extOf(name) {
    var i = String(name || "").lastIndexOf(".");
    return i === -1 ? "" : String(name).slice(i).toLowerCase();
  }

  function isAllowedFile(file, opts) {
    opts = opts || {};
    var ext = extOf(file && file.name);
    var type = String((file && file.type) || "").toLowerCase();
    var exts = opts.acceptExt || [];
    var mimes = opts.acceptMime || [];
    if (exts.indexOf(ext) !== -1) return true;
    if (type && mimes.indexOf(type) !== -1) return true;
    return false;
  }

  function setStatus(el, message, kind) {
    if (!el) return;
    el.textContent = message || "";
    el.className = "status" + (kind && kind !== "idle" ? " status-" + kind : "");
  }

  function setBusy(button, busy) {
    if (!button) return;
    button.disabled = !!busy;
    if (busy) button.setAttribute("aria-busy", "true");
    else button.removeAttribute("aria-busy");
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function bindDropZone(panel, onFiles) {
    if (!panel || !onFiles) return;
    panel.classList.add("drop-target");
    ["dragenter", "dragover"].forEach(function (ev) {
      panel.addEventListener(ev, function (e) {
        e.preventDefault();
        panel.classList.add("is-dragover");
      });
    });
    panel.addEventListener("dragleave", function (e) {
      if (!panel.contains(e.relatedTarget)) panel.classList.remove("is-dragover");
    });
    panel.addEventListener("drop", function (e) {
      e.preventDefault();
      panel.classList.remove("is-dragover");
      if (e.dataTransfer && e.dataTransfer.files) onFiles(e.dataTransfer.files);
    });
  }

  function createFileList(opts) {
    var files = [];
    var holder = opts.holder;

    function render() {
      holder.innerHTML = "";
      files.forEach(function (item, index) {
        var row = document.createElement("div");
        row.className = "file-row" + (item.error ? " is-error" : "");
        var meta = document.createElement("div");
        meta.className = "file-meta";
        meta.textContent = item.file.name + " (" + formatBytes(item.file.size) + ")";
        var actions = document.createElement("div");
        actions.className = "file-actions";
        if (opts.multiple) {
          var up = document.createElement("button");
          up.type = "button";
          up.className = "btn btn-ghost";
          up.textContent = "Up";
          up.disabled = index === 0;
          up.addEventListener("click", function () { move(index, -1); });
          var down = document.createElement("button");
          down.type = "button";
          down.className = "btn btn-ghost";
          down.textContent = "Down";
          down.disabled = index === files.length - 1;
          down.addEventListener("click", function () { move(index, 1); });
          actions.appendChild(up);
          actions.appendChild(down);
        }
        var rm = document.createElement("button");
        rm.type = "button";
        rm.className = "btn btn-ghost";
        rm.textContent = "Remove";
        rm.addEventListener("click", function () {
          files.splice(index, 1);
          render();
          opts.onChange(files.map(function (x) { return x.file; }));
        });
        actions.appendChild(rm);
        row.appendChild(meta);
        row.appendChild(actions);
        holder.appendChild(row);
      });
    }

    function move(index, delta) {
      var next = index + delta;
      if (next < 0 || next >= files.length) return;
      var tmp = files[index];
      files[index] = files[next];
      files[next] = tmp;
      render();
      opts.onChange(files.map(function (x) { return x.file; }));
    }

    return {
      addFiles: function (list) {
        var arr = Array.prototype.slice.call(list || []);
        arr.forEach(function (file) {
          if (!isAllowedFile(file, opts)) {
            if (opts.onReject) opts.onReject(file.name);
            return;
          }
          if (!opts.multiple) files = [];
          files.push({ file: file, error: false });
        });
        render();
        opts.onChange(files.map(function (x) { return x.file; }));
      },
      getFiles: function () { return files.map(function (x) { return x.file; }); },
      clear: function () { files = []; render(); opts.onChange([]); },
      setError: function (name) {
        files.forEach(function (item) {
          if (item.file.name === name) item.error = true;
        });
        render();
      }
    };
  }

  root.QTToolUI = {
    formatBytes: formatBytes,
    isAllowedFile: isAllowedFile,
    setStatus: setStatus,
    setBusy: setBusy,
    downloadBlob: downloadBlob,
    bindDropZone: bindDropZone,
    createFileList: createFileList
  };
})(typeof window !== "undefined" ? window : globalThis);
```

- [ ] **Step 4: Append CSS to `css/style.css`**

```css
.drop-target {
  transition: box-shadow 180ms ease, border-color 180ms ease;
}

.drop-target.is-dragover {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px #b7e0e2;
}

.file-list {
  display: grid;
  gap: 8px;
  margin: 12px 0;
}

.file-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface-alt);
}

.file-row.is-error {
  border-color: #b45309;
}

.file-meta {
  font-size: 0.92rem;
  word-break: break-all;
}

.file-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.file-actions .btn {
  min-height: 36px;
  padding: 6px 10px;
  font-size: 0.85rem;
}

.tool-warning {
  background: #fff6e8;
  border: 1px solid #e8c48a;
  color: #7a4b12;
  border-radius: 12px;
  padding: 12px 14px;
  margin-bottom: 16px;
  font-size: 0.95rem;
}

.field-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin: 12px 0;
}

.field-row label,
.mode-row label,
.compress-fields label {
  display: block;
  font-weight: 700;
  font-size: 0.88rem;
  margin-bottom: 6px;
}

.field-row input,
.compress-fields input[type="number"] {
  width: 100%;
  min-height: 44px;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 12px;
  font: inherit;
  color: var(--text);
  background: #fcfaf7;
}

.mode-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin: 12px 0;
}

.status-working { color: var(--text-muted); }
.status-ok { color: var(--success); }
.status-error { color: var(--warning); }

.compress-preview {
  max-width: 100%;
  margin-top: 12px;
  border-radius: 12px;
  border: 1px solid var(--border);
}

.size-pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 12px;
}

@media (max-width: 860px) {
  .field-row,
  .size-pair {
    grid-template-columns: 1fr;
  }
}
```

- [ ] **Step 5: Run tests**

Run: `node --test tests/tool-ui.test.js`

Expected: PASS (2 tests)

- [ ] **Step 6: Commit**

```bash
git add js/tool-ui.js tests/tool-ui.test.js css/style.css
git commit -m "feat: add shared tool UI helpers for file tools"
```

---

### Task 2: Merge PDF

**Files:**
- Create: `js/pdf-merge.js`
- Modify: `tools/pdf-merge.html`

**Interfaces:**
- Consumes: `window.QTToolUI` from Task 1; `window.PDFLib.PDFDocument`
- Produces: working Merge PDF page that downloads `merged.pdf`

- [ ] **Step 1: Replace main + scripts in `tools/pdf-merge.html`**

Keep the existing `<head>` and `<header>`. Change stylesheet to `../css/style.css?v=7`. Remove `data-tool="image"`. Replace `<main>` through the last script with:

```html
  <main class="container tool-layout">
    <section class="panel" id="drop-panel">
      <h1>Merge PDF</h1>
      <p class="lede">Select PDF files in the order you want them joined.</p>
      <label for="file">PDF files</label>
      <input id="file" type="file" accept="application/pdf,.pdf" multiple>
      <div id="file-list" class="file-list"></div>
      <div class="toolbar">
        <button class="btn btn-primary" id="run" type="button" disabled>Merge and download</button>
      </div>
    </section>
    <aside class="panel">
      <p>Files are processed in your browser. Nothing is uploaded to a server.</p>
      <p id="status" class="status">Add at least two PDF files.</p>
    </aside>
  </main>
  <script>window.ADMAVEN_POPUNDER_SRC="";</script>
  <script src="https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js"></script>
  <script src="../js/platform.js" defer></script>
  <script src="../js/ads.js" defer></script>
  <script src="../js/tool-ui.js" defer></script>
  <script src="../js/pdf-merge.js" defer></script>
```

Do not include `tool-stub.js`.

- [ ] **Step 2: Write `js/pdf-merge.js`**

```javascript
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
```

- [ ] **Step 3: Manual smoke**

Open `tools/pdf-merge.html` in a browser. Confirm: button disabled with 0–1 files; rejected `.txt` shows skip status; two PDFs enable the button. Full merge check is Task 9.

- [ ] **Step 4: Commit**

```bash
git add tools/pdf-merge.html js/pdf-merge.js
git commit -m "feat: implement in-browser PDF merge"
```

---

### Task 3: Split PDF

**Files:**
- Create: `js/pdf-split.js`
- Modify: `tools/pdf-split.html`

**Interfaces:**
- Consumes: `QTToolUI`, `PDFLib.PDFDocument`, `JSZip`
- Produces: range download `pages-{start}-{end}.pdf` or zip `pages.zip` with `page-1.pdf` …

- [ ] **Step 1: Replace main + scripts in `tools/pdf-split.html`**

Keep head/header. Stylesheet `../css/style.css?v=7`. Replace `<main>` through scripts:

```html
  <main class="container tool-layout">
    <section class="panel" id="drop-panel">
      <h1>Split PDF</h1>
      <p class="lede">Choose a PDF, then extract a page range or save every page.</p>
      <label for="file">PDF file</label>
      <input id="file" type="file" accept="application/pdf,.pdf">
      <div id="file-list" class="file-list"></div>
      <p id="page-count" class="lede" hidden></p>
      <div class="mode-row">
        <label><input type="radio" name="mode" value="range" checked> Page range</label>
        <label><input type="radio" name="mode" value="all"> Every page (zip)</label>
      </div>
      <div class="field-row" id="range-fields">
        <div>
          <label for="start">Start page</label>
          <input id="start" type="number" min="1" value="1">
        </div>
        <div>
          <label for="end">End page</label>
          <input id="end" type="number" min="1" value="1">
        </div>
      </div>
      <div class="toolbar">
        <button class="btn btn-primary" id="run" type="button" disabled>Split and download</button>
      </div>
    </section>
    <aside class="panel">
      <p>Use this to pull out a page range or split every page into its own PDF.</p>
      <p id="status" class="status">Choose a PDF.</p>
    </aside>
  </main>
  <script>window.ADMAVEN_POPUNDER_SRC="";</script>
  <script src="https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js"></script>
  <script src="../js/platform.js" defer></script>
  <script src="../js/ads.js" defer></script>
  <script src="../js/tool-ui.js" defer></script>
  <script src="../js/pdf-split.js" defer></script>
```

- [ ] **Step 2: Write `js/pdf-split.js`**

```javascript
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
      pageCount = 0;
      loadedBytes = null;
      run.disabled = true;
      pageCountEl.hidden = true;
      if (!files.length) {
        UI.setStatus(status, "Choose a PDF.", "idle");
        return;
      }
      UI.setStatus(status, "Working…", "working");
      try {
        loadedBytes = await files[0].arrayBuffer();
        var src = await PDFLib.PDFDocument.load(loadedBytes.slice(0));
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
        list.setError(files[0].name);
        UI.setStatus(status, "Could not read " + files[0].name + ". Use a valid PDF.", "error");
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
```

- [ ] **Step 3: Commit**

```bash
git add tools/pdf-split.html js/pdf-split.js
git commit -m "feat: implement PDF split by range and per-page zip"
```

---

### Task 4: Minimal docx builder

**Files:**
- Create: `js/docx-from-text.js`
- Create: `tests/docx-from-text.test.js`

**Interfaces:**
- Consumes: `window.JSZip` only inside `blobFromText`
- Produces: `window.QTDocx`:
  - `escapeXml(s: string): string`
  - `paragraphXml(line: string): string`
  - `documentXml(text: string): string`
  - `contentTypesXml(): string`
  - `relsXml(): string`
  - `documentRelsXml(): string`
  - `blobFromText(text: string): Promise<Blob>`

- [ ] **Step 1: Write failing test `tests/docx-from-text.test.js`**

```javascript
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/docx-from-text.test.js`

Expected: FAIL (missing file)

- [ ] **Step 3: Implement `js/docx-from-text.js`**

```javascript
(function (root) {
  function escapeXml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function paragraphXml(line) {
    return '<w:p><w:r><w:t xml:space="preserve">' + escapeXml(line) + "</w:t></w:r></w:p>";
  }

  function documentXml(text) {
    var lines = String(text || "").split(/\r?\n/);
    if (!lines.length) lines = [""];
    var body = lines.map(paragraphXml).join("");
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      "<w:body>" + body + "</w:body></w:document>";
  }

  function contentTypesXml() {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      "</Types>";
  }

  function relsXml() {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      "</Relationships>";
  }

  function documentRelsXml() {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>';
  }

  async function blobFromText(text) {
    var zip = new JSZip();
    zip.file("[Content_Types].xml", contentTypesXml());
    zip.file("_rels/.rels", relsXml());
    zip.file("word/document.xml", documentXml(text));
    zip.file("word/_rels/document.xml.rels", documentRelsXml());
    return zip.generateAsync({
      type: "blob",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    });
  }

  root.QTDocx = {
    escapeXml: escapeXml,
    paragraphXml: paragraphXml,
    documentXml: documentXml,
    contentTypesXml: contentTypesXml,
    relsXml: relsXml,
    documentRelsXml: documentRelsXml,
    blobFromText: blobFromText
  };
})(typeof window !== "undefined" ? window : globalThis);
```

- [ ] **Step 4: Run tests**

Run: `node --test tests/docx-from-text.test.js tests/tool-ui.test.js`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add js/docx-from-text.js tests/docx-from-text.test.js
git commit -m "feat: add minimal text-only docx builder"
```

---

### Task 5: PDF to Word

**Files:**
- Create: `js/pdf-to-word.js`
- Modify: `tools/pdf-to-word.html`

**Interfaces:**
- Consumes: `QTToolUI`, `QTDocx.blobFromText`, `pdfjsLib.getDocument`, `pdfjsLib.GlobalWorkerOptions.workerSrc`
- Produces: text preview + `{basename}.docx` download; download disabled when no text

- [ ] **Step 1: Replace main + scripts in `tools/pdf-to-word.html`**

Keep head/header. Stylesheet `../css/style.css?v=7`. Replace `<main>` through scripts:

```html
  <main class="container tool-layout">
    <section class="panel" id="drop-panel">
      <h1>PDF to Word</h1>
      <p class="tool-warning">This extracts text only. Layout, fonts, and images are not converted.</p>
      <p class="lede">Select a PDF to extract its text into an editable Word file.</p>
      <label for="file">PDF file</label>
      <input id="file" type="file" accept="application/pdf,.pdf">
      <div id="file-list" class="file-list"></div>
      <label for="preview">Extracted text</label>
      <textarea id="preview" readonly placeholder="Text will appear here"></textarea>
      <div class="toolbar">
        <button class="btn btn-primary" id="run" type="button" disabled>Download .docx</button>
        <button class="btn btn-ghost" id="copy" type="button" disabled>Copy text</button>
      </div>
    </section>
    <aside class="panel">
      <p>Best for text-based PDFs. Scanned images may not extract cleanly.</p>
      <p id="status" class="status">Choose a PDF.</p>
    </aside>
  </main>
  <script>window.ADMAVEN_POPUNDER_SRC="";</script>
  <script src="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js"></script>
  <script src="../js/platform.js" defer></script>
  <script src="../js/ads.js" defer></script>
  <script src="../js/tool-ui.js" defer></script>
  <script src="../js/docx-from-text.js" defer></script>
  <script src="../js/pdf-to-word.js" defer></script>
```

- [ ] **Step 2: Write `js/pdf-to-word.js`**

```javascript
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
      extracted = "";
      preview.value = "";
      run.disabled = true;
      copy.disabled = true;
      if (!files.length) {
        UI.setStatus(status, "Choose a PDF.", "idle");
        return;
      }
      baseName = basename(files[0].name);
      UI.setStatus(status, "Working…", "working");
      try {
        extracted = await extractText(await files[0].arrayBuffer());
        preview.value = extracted;
        if (!extracted) {
          UI.setStatus(status, "No text found. Scanned pages and images are not converted.", "error");
          return;
        }
        run.disabled = false;
        copy.disabled = false;
        UI.setStatus(status, "Text extracted. Download or copy.", "ok");
      } catch (e) {
        list.setError(files[0].name);
        UI.setStatus(status, "Could not read " + files[0].name + ". Use a valid PDF.", "error");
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
    navigator.clipboard.writeText(extracted).then(function () {
      copy.textContent = "Copied";
      setTimeout(function () { copy.textContent = "Copy text"; }, 1400);
    });
  });
})();
```

- [ ] **Step 3: Commit**

```bash
git add tools/pdf-to-word.html js/pdf-to-word.js
git commit -m "feat: extract PDF text to a downloadable docx"
```

---

### Task 6: Image to PDF

**Files:**
- Create: `js/image-to-pdf.js`
- Modify: `tools/image-to-pdf.html`

**Interfaces:**
- Consumes: `QTToolUI`, `PDFLib.PDFDocument`
- Produces: `images.pdf` with one page per image, list order preserved

- [ ] **Step 1: Replace main + scripts in `tools/image-to-pdf.html`**

Keep head/header. Stylesheet `../css/style.css?v=7`. Replace `<main>` through scripts:

```html
  <main class="container tool-layout">
    <section class="panel" id="drop-panel">
      <h1>Image to PDF</h1>
      <p class="lede">Select JPG, PNG, WebP or GIF images to combine them into one PDF.</p>
      <label for="file">Images</label>
      <input id="file" type="file" accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif" multiple>
      <div id="file-list" class="file-list"></div>
      <div class="toolbar">
        <button class="btn btn-primary" id="run" type="button" disabled>Create PDF</button>
      </div>
    </section>
    <aside class="panel">
      <p>Images stay on your device while the PDF is created.</p>
      <p id="status" class="status">Add at least one image.</p>
    </aside>
  </main>
  <script>window.ADMAVEN_POPUNDER_SRC="";</script>
  <script src="https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js"></script>
  <script src="../js/platform.js" defer></script>
  <script src="../js/ads.js" defer></script>
  <script src="../js/tool-ui.js" defer></script>
  <script src="../js/image-to-pdf.js" defer></script>
```

- [ ] **Step 2: Write `js/image-to-pdf.js`**

```javascript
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
      UI.setStatus(status, "Download started." + extra, failed.length ? "error" : "ok");
    } catch (e) {
      UI.setStatus(status, "This file is too large for this browser. Try fewer or smaller files.", "error");
    } finally {
      UI.setBusy(run, false);
      run.disabled = list.getFiles().length < 1;
    }
  });
})();
```

- [ ] **Step 3: Commit**

```bash
git add tools/image-to-pdf.html js/image-to-pdf.js
git commit -m "feat: convert images to a single PDF in the browser"
```

---

### Task 7: Image Compressor

**Files:**
- Create: `js/image-compressor.js`
- Modify: `tools/image-compressor.html`

**Interfaces:**
- Consumes: `QTToolUI`
- Produces: preview, before/after sizes, download `compressed.jpg` or `compressed.webp`

- [ ] **Step 1: Replace main + scripts in `tools/image-compressor.html`**

Keep head/header. Stylesheet `../css/style.css?v=7`. Replace `<main>` through scripts:

```html
  <main class="container tool-layout">
    <section class="panel" id="drop-panel">
      <h1>Image Compressor</h1>
      <p class="lede">Select a JPG, PNG or WebP image to reduce its file size.</p>
      <label for="file">Image</label>
      <input id="file" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp">
      <div id="file-list" class="file-list"></div>
      <div class="compress-fields">
        <label for="quality">Quality <span id="qualityVal">0.8</span></label>
        <input id="quality" type="range" min="0.1" max="1" step="0.05" value="0.8">
        <label for="maxWidth">Max width (0 keeps original)</label>
        <input id="maxWidth" type="number" min="0" value="1920">
        <div class="mode-row">
          <label><input type="radio" name="fmt" value="image/jpeg" checked> JPEG</label>
          <label><input type="radio" name="fmt" value="image/webp"> WebP</label>
        </div>
      </div>
      <div class="size-pair">
        <div class="stat"><strong id="origSize">—</strong><span>Original</span></div>
        <div class="stat"><strong id="newSize">—</strong><span>Compressed</span></div>
      </div>
      <img id="preview" class="compress-preview" alt="Compressed preview" hidden>
      <div class="toolbar">
        <button class="btn btn-primary" id="run" type="button" disabled>Download</button>
      </div>
    </section>
    <aside class="panel">
      <p>Compression runs in your browser. Your image is not uploaded.</p>
      <p id="status" class="status">Choose an image.</p>
    </aside>
  </main>
  <script>window.ADMAVEN_POPUNDER_SRC="";</script>
  <script src="../js/platform.js" defer></script>
  <script src="../js/ads.js" defer></script>
  <script src="../js/tool-ui.js" defer></script>
  <script src="../js/image-compressor.js" defer></script>
```

- [ ] **Step 2: Write `js/image-compressor.js`**

```javascript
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
    UI.setStatus(status, "Working…", "working");
    run.disabled = true;
    try {
      var img = await loadImage(currentFile);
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
      currentBlob = await new Promise(function (resolve, reject) {
        canvas.toBlob(function (blob) {
          if (!blob) reject(new Error("canvas"));
          else resolve(blob);
        }, fmt, Number(quality.value));
      });
      origSize.textContent = UI.formatBytes(currentFile.size);
      newSize.textContent = UI.formatBytes(currentBlob.size);
      preview.hidden = false;
      preview.src = URL.createObjectURL(currentBlob);
      run.disabled = false;
      if (currentBlob.size >= currentFile.size) {
        UI.setStatus(status, "Compressed file is not smaller. You can still download it.", "idle");
      } else {
        UI.setStatus(status, "Ready to download.", "ok");
      }
    } catch (e) {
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
      currentFile = files[0] || null;
      currentBlob = null;
      preview.hidden = true;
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
    var name = fmt === "image/webp" ? "compressed.webp" : "compressed.jpg";
    UI.downloadBlob(currentBlob, name);
    UI.setStatus(status, "Download started.", "ok");
  });
})();
```

- [ ] **Step 3: Commit**

```bash
git add tools/image-compressor.html js/image-compressor.js
git commit -m "feat: compress images in the browser with quality and max width"
```

---

### Task 8: Wire locale copies

**Files:**
- Modify: `de/tools/pdf-merge.html`, `de/tools/pdf-split.html`, `de/tools/pdf-to-word.html`, `de/tools/image-to-pdf.html`, `de/tools/image-compressor.html`
- Modify: the same five under `es/tools/`, `fr/tools/`, `ar/tools/`

**Interfaces:**
- Consumes: scripts from Tasks 1–7
- Produces: locale URLs run the same tools. Labels may stay English. Relative paths use `../../`.

For each of the 20 files:

1. Change `href="../../css/style.css?v=6"` to `?v=7`.
2. Replace the existing `<main>...</main>` with the English `<main>` from the matching `tools/*.html` (same IDs, so scripts work).
3. Replace the script block after `ADMAVEN_POPUNDER_SRC=""` with the English script block, but every `../js/` becomes `../../js/`. CDN URLs stay absolute. Do not add `tool-stub.js`.
4. Keep each file’s existing header / language switcher / `lang` attribute.

English vs locale script path example for merge:

English: `<script src="../js/pdf-merge.js" defer></script>`
Locale: `<script src="../../js/pdf-merge.js" defer></script>`

- [ ] **Step 1: Update all 20 locale tool pages as specified above**

- [ ] **Step 2: Grep to confirm the five tools no longer load tool-stub**

Run: `rg "tool-stub" tools de/tools es/tools fr/tools ar/tools`

Expected: no matches in the five file-tool names (`pdf-merge`, `pdf-split`, `pdf-to-word`, `image-to-pdf`, `image-compressor`). Other tools may still match.

- [ ] **Step 3: Confirm ads still off**

Run: `rg "ADMAVEN_POPUNDER_SRC" tools/pdf-merge.html tools/pdf-split.html tools/pdf-to-word.html tools/image-to-pdf.html tools/image-compressor.html`

Expected: every hit is `window.ADMAVEN_POPUNDER_SRC=""` or `= ""`.

- [ ] **Step 4: Commit**

```bash
git add de/tools es/tools fr/tools ar/tools
git commit -m "feat: wire working file tools into locale pages"
```

---

### Task 9: Verify

**Files:** none new

- [ ] **Step 1: Helper unit tests**

Run: `node --test tests/tool-ui.test.js tests/docx-from-text.test.js`

Expected: all PASS

- [ ] **Step 2: Manual checklist from the spec**

Serve the repo root (any static server). Then:

1. Merge: two PDFs, reorder, download, pages in list order.
2. Merge: add a `.txt` — skipped, no crash; add a corrupt PDF and merge — error names the file, no silent partial download.
3. Split range: 5-page PDF, pages 2–4 → 3-page PDF named `pages-2-4.pdf`.
4. Split all: zip contains `page-1.pdf` … `page-5.pdf`.
5. Split: start=6 on a 5-page PDF → `Use a start and end between 1 and N.`
6. PDF to Word: text PDF → preview + `.docx` opens with the text. Warning visible.
7. PDF to Word: image-only PDF → `No text found. Scanned pages and images are not converted.` Download disabled.
8. Image to PDF: mixed JPG+PNG, reorder → one PDF, one page per image.
9. Compressor: large JPG, quality 0.6, max width 1280 → preview and smaller or equal size shown; download works.
10. Drag-and-drop works on each of the five; theme toggle still works; `ADMAVEN_POPUNDER_SRC` still empty.

- [ ] **Step 3: Commit only if verification caused extra fixes**

If no code changes, skip. If you fixed bugs:

```bash
git add -u
git commit -m "fix: file-tool edge cases found in manual verification"
```
