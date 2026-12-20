# Working Client-Side Tools Design

Date: 2026-09-26
Status: approved
Scope: make five advertised tools actually process files in the browser. Ads stay off.

## Goal

QuickTools markets Merge PDF, Split PDF, PDF to Word, Image to PDF, and Image Compressor as free in-browser utilities. Today those pages only show `Selected: filename (N KB). Processing stays in your browser.` and never produce an output file.

This change implements real client-side processing on the existing static HTML site. No backend. No build step. No ads in this pass.

Out of scope:

- AdMaven / popunder / display ads (`ADMAVEN_POPUNDER_SRC` stays `""`)
- Replacing `quicktools.example` domain placeholders
- Translating locale copies (de/es/fr/ar) beyond wiring the same working scripts
- New tools, homepage redesign, dark-mode color rewrite, SEO polish
- Pixel-perfect PDF-to-Word layout, fonts, or images

## Architecture

Keep the current static site: HTML pages + `css/style.css` + `js/*.js`. Host as-is on Cloudflare Pages, Netlify, or GitHub Pages.

Each of the five tools gets its own script:

| Tool | Page | Script |
|------|------|--------|
| Merge PDF | `tools/pdf-merge.html` | `js/pdf-merge.js` |
| Split PDF | `tools/pdf-split.html` | `js/pdf-split.js` |
| PDF to Word | `tools/pdf-to-word.html` | `js/pdf-to-word.js` |
| Image to PDF | `tools/image-to-pdf.html` | `js/image-to-pdf.js` |
| Image Compressor | `tools/image-compressor.html` | `js/image-compressor.js` |

Shared UI helpers (file list, drag-and-drop, status, download) live in `js/tool-ui.js` so the five scripts do not duplicate picker chrome.

CDN libraries (pinned versions, classic `<script>` tags, no `type="module"` — matches existing IIFE files):

- pdf-lib 1.17.1 UMD — merge, split, image-to-PDF (`window.PDFLib`)
  `https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js`
- pdfjs-dist 3.11.174 UMD — text extraction (`window.pdfjsLib`). Set `pdfjsLib.GlobalWorkerOptions.workerSrc` to the worker URL before `getDocument`.
  `https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js`
  `https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js`
- JSZip 3.10.1 UMD — zip of split pages; `.docx` is a zip of XML (`window.JSZip`)
  `https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js`

A small in-repo helper in `js/docx-from-text.js` builds a minimal Office Open XML document (no extra CDN). The `.docx` contains extracted text only.

`js/tool-stub.js` stays for the other stub-style tools (password, hash, etc.). The five file tools stop loading it.

Locale pages under `de/`, `es/`, `fr/`, `ar/` load the same scripts with corrected relative paths (`../../js/...`). Labels on those pages may remain English in this pass; the tools must still produce files.

Privacy claim: file bytes are read with `FileReader` / `arrayBuffer()` in the page. Nothing is POSTed. QR generator is unchanged and still uses an external API; it is not in this spec.

## Components

### Shared tool UI (`js/tool-ui.js`)

Responsibilities:

- Bind a drop zone on the main `.panel`
- Accept files from `<input type="file">` and from drag-and-drop
- Filter by MIME / extension
- Render an ordered file list with name, size, remove, and (when multiple) move up/down
- Set status text (idle / working / success / error)
- Disable the primary action while work is running
- Trigger a download via an object URL and revoke it after click

It does not know PDF or image formats.

### Merge PDF (`js/pdf-merge.js`)

Input: two or more PDF files (`application/pdf` or `.pdf`). The Merge button stays disabled until at least two files are in the list.

UI:

- Multi-file picker + drop zone
- Ordered list with up/down/remove
- Primary button: Merge and download
- Sidebar: short privacy note plus live status

Behavior:

1. User adds files. Order in the list is merge order.
2. On run, load each file with `PDFDocument.load`. Copy pages into a new `PDFDocument` with `copyPages`.
3. Save bytes and download `merged.pdf`.
4. If any file fails to parse, stop, mark that row, and show: `Could not read {name}. Use a valid PDF.`

Edge cases: fewer than two files keeps the button disabled. Duplicate files are allowed if the user adds the same PDF twice.

### Split PDF (`js/pdf-split.js`)

Input: one PDF.

UI:

- Single-file picker + drop zone
- After load, show `This PDF has N pages.`
- Mode toggle:
  - Range: start page and end page (1-based, inclusive) → one PDF
  - Every page: one PDF per page, packaged as a zip
- Primary button: Split and download

Behavior:

1. Load the PDF, read `getPageCount()`.
2. Range mode: copy `start..end` into a new document, download `pages-{start}-{end}.pdf`. Reject if start < 1, end > N, or start > end.
3. Every-page mode: for each page index, copy that page into its own document. Zip as `page-1.pdf`, `page-2.pdf`, … and download `pages.zip`.
4. One-page PDFs: range still works; every-page zip contains a single file.

### PDF to Word (`js/pdf-to-word.js`)

Input: one PDF.

UI:

- Persistent warning at the top of the panel: this extracts text only. Layout, fonts, and images are not converted.
- Single-file picker + drop zone
- Read-only preview textarea for extracted text
- Primary button: Download .docx
- Optional secondary: Copy text

Behavior:

1. Parse with PDF.js (`getDocument` → per-page `getTextContent`).
2. Join page text with blank lines between pages, preserve line breaks from text items where practical.
3. Show preview. Enable download.
4. `docx-from-text.js` writes a minimal `[Content_Types].xml`, `_rels/.rels`, `word/document.xml`, and `word/_rels/document.xml.rels`, zipped as `.docx`. Filename: `{original-basename}.docx`.
5. If no extractable text (empty or scanned image PDF): preview stays empty and status is `No text found. Scanned pages and images are not converted.` Download stays disabled.

This is not a layout-preserving converter. The warning is required, not optional.

### Image to PDF (`js/image-to-pdf.js`)

Input: one or more images: JPEG, PNG, WebP, GIF.

UI:

- Multi-file picker (`accept="image/jpeg,image/png,image/webp,image/gif"`) + drop zone
- Ordered list with up/down/remove
- Primary button: Create PDF

Behavior:

1. For each image, embed with pdf-lib (`embedJpg` / `embedPng`). WebP and GIF are drawn to a canvas and exported as PNG, then embedded.
2. Each image becomes one page. Page size matches the image pixel size in points (1 CSS pixel = 1 pt) so the image fills the page without cropping.
3. Download `images.pdf`.
4. Skip / error on a file that is not a decodable image; continue with the rest only if at least one image succeeded, and list failures in status.

### Image Compressor (`js/image-compressor.js`)

Input: one raster image (JPEG, PNG, WebP).

UI:

- Single-file picker + drop zone
- Quality slider (0.1–1.0, default 0.8)
- Max width slider or number (default 1920, 0 = keep original width)
- Before/after sizes once compressed
- Output format: JPEG or WebP (default JPEG)
- Preview of the compressed image
- Primary button: Download

Behavior:

1. Draw the image onto a canvas, scaling down if wider than max width (keep aspect ratio).
2. `canvas.toBlob` with chosen MIME and quality.
3. Show original bytes vs compressed bytes. If the result is larger than the original, say so and still allow download.
4. Download `compressed.{jpg|webp}`.
5. PNG input with transparency: JPEG output flattens onto white; WebP keeps alpha when the browser supports it.

## Data flow

```
User file (local) → File.arrayBuffer() → library in this page → Blob → <a download>
```

No `fetch` of user content. CDN scripts are the only network use on these five pages, except Image Compressor / Image to PDF which never send pixels off-device.

Favorites, theme, and language switch stay in `js/platform.js` and are unchanged.

## Error handling

| Situation | User-visible result |
|-----------|---------------------|
| No file selected | Primary button disabled |
| Wrong type (e.g. .docx on Merge PDF) | Status error, file not added |
| Corrupt PDF | Status names the file; job stops for merge/split/word |
| Range outside page count | Status `Use a start and end between 1 and N.` |
| Scanned PDF, no text | Status `No text found…`; no download |
| Canvas / memory failure | Status `This file is too large for this browser. Try fewer or smaller files.` |
| Job in progress | Button disabled, status `Working…` |

Do not use `alert()`. Status lives in the sidebar (or under the toolbar on narrow screens).

## UX details

- Replace the stub readonly textarea-as-output on the five pages with the controls above.
- Keep existing header, back-home, language select, theme toggle.
- Keep the two-column `.tool-layout` (form left, help/status right).
- Drag-and-drop highlight on the panel while dragging.
- `prefers-reduced-motion` already disables transitions globally.
- Ads remain off: every page keeps `window.ADMAVEN_POPUNDER_SRC = ""`.

## Testing (manual)

No automated suite in this pass.

1. Merge: two small PDFs, reorder, download, open in a viewer — pages in list order.
2. Merge: one invalid file among valids — error, no partial silent download.
3. Split range: 5-page PDF, pages 2–4 → 3-page output.
4. Split all: same PDF → zip with 5 files named `page-1.pdf` … `page-5.pdf`.
5. Split: start=6 on a 5-page PDF → validation error.
6. PDF to Word: text PDF → preview + .docx opens in Word/LibreOffice with the text.
7. PDF to Word: scan/image PDF → no-text message, download disabled.
8. Image to PDF: mixed JPG+PNG, reorder → one PDF, one page per image.
9. Compressor: large JPG, quality 0.6, max width 1280 → smaller file, preview shown.
10. Drop zone works; picker still works. Theme toggle still works on these pages.

## Rollout

Ship as static files. After merge to master, deploy the same way the site is already hosted. Ads stay disabled until a later, separate change.
