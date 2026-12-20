(function (root) {
  var existing = [
    { id: "pdf-merge", name: "Merge PDF", category: "files", tags: "pdf join combine", desc: "Join multiple PDF files into one document.", kind: "file" },
    { id: "pdf-split", name: "Split PDF", category: "files", tags: "pdf extract pages", desc: "Extract page ranges from a PDF locally.", kind: "file" },
    { id: "pdf-to-word", name: "PDF to Word", category: "files", tags: "pdf docx extract", desc: "Extract text from a PDF into an editable document.", kind: "file", chains: ["word-counter", "case-converter"] },
    { id: "image-to-pdf", name: "Image to PDF", category: "files", tags: "jpg png pdf", desc: "Combine images into a single PDF.", kind: "file" },
    { id: "svg-to-png", name: "SVG to PNG / WebP", category: "images", tags: "svg png webp canvas", desc: "Render SVG and download PNG or WebP.", kind: "file" },
    { id: "json-to-csv", name: "JSON to CSV / Excel", category: "developer", tags: "json csv excel", desc: "Flatten JSON and download CSV or Excel.", kind: "text", chains: ["csv-table-viewer"] },
    { id: "glassmorphism-generator", name: "CSS Glassmorphism Generator", category: "creative", tags: "css glass blur", desc: "Tune blur, opacity and tint, then copy CSS.", kind: "ui" },
    { id: "word-counter", name: "Word Counter", category: "text", tags: "writing words characters", desc: "Count words, characters, sentences and reading time.", kind: "text", chains: ["twitter-counter", "readability-index"] },
    { id: "case-converter", name: "Case Converter", category: "text", tags: "uppercase lowercase title", desc: "Switch text to UPPER, lower, Title Case or Sentence case.", kind: "text", chains: ["slugify", "extra-spaces-remover"] },
    { id: "diff-checker", name: "Diff Checker", category: "text", tags: "compare text difference", desc: "Compare two texts line by line.", kind: "text" },
    { id: "password-generator", name: "Password Generator", category: "security", tags: "password random", desc: "Create strong random passwords in your browser.", kind: "text", chains: ["password-strength"] },
    { id: "qr-generator", name: "QR Code Generator", category: "developer", tags: "qr url", desc: "Turn URLs or text into a QR code.", kind: "text" },
    { id: "age-calculator", name: "Age Calculator", category: "calculators", tags: "birthday date", desc: "Calculate exact age from a birth date.", kind: "ui" },
    { id: "binary-converter", name: "Binary Converter", category: "developer", tags: "binary text", desc: "Convert text to binary and back.", kind: "text" },
    { id: "json-formatter", name: "JSON Formatter", category: "developer", tags: "json pretty minify", desc: "Format, minify and validate JSON.", kind: "text", chains: ["json-tree-viewer", "json-to-typescript"] },
    { id: "lorem-ipsum", name: "Lorem Ipsum Generator", category: "text", tags: "placeholder dummy text", desc: "Generate placeholder paragraphs.", kind: "text", chains: ["word-counter"] },
    { id: "url-encoder", name: "URL Encoder / Decoder", category: "developer", tags: "url encode decode", desc: "Percent-encode or decode query strings.", kind: "text" },
    { id: "image-compressor", name: "Image Compressor", category: "images", tags: "jpg png webp compress", desc: "Shrink image file size in your browser.", kind: "file" },
    { id: "unit-converter", name: "Unit Converter", category: "calculators", tags: "kg lb km miles celsius", desc: "Convert length, weight and temperature.", kind: "ui" },
    { id: "color-picker", name: "Color Picker", category: "creative", tags: "hex rgb css", desc: "Pick HEX and RGB values and copy CSS.", kind: "ui", chains: ["wcag-contrast"] },
    { id: "hash-generator", name: "Hash Generator", category: "security", tags: "sha256 hash", desc: "Generate SHA-256 hashes of text.", kind: "text" },
    { id: "timestamp-converter", name: "Unix Timestamp Converter", category: "developer", tags: "epoch unix date", desc: "Convert epoch seconds to dates and back.", kind: "text" },
    { id: "slugify", name: "Slug Generator", category: "text", tags: "seo slug url", desc: "Turn titles into clean URL slugs.", kind: "text" }
  ];

  var extra = [
    { id: "extra-spaces-remover", name: "Extra Spaces Remover", category: "text", tags: "trim whitespace clean", desc: "Collapse extra spaces and tidy line breaks.", kind: "text", chains: ["strip-formatting"] },
    { id: "base64-encoder", name: "Base64 Encoder / Decoder", category: "text", tags: "base64 encode decode", desc: "Encode or decode Base64 in your browser.", kind: "text", chains: ["image-to-base64"] },
    { id: "text-reverser", name: "Text Reverser", category: "text", tags: "reverse flip", desc: "Reverse characters or words in text.", kind: "text" },
    { id: "random-text-generator", name: "Random Text Generator", category: "text", tags: "random dummy", desc: "Generate random words, sentences or paragraphs.", kind: "text", chains: ["word-counter"] },
    { id: "markdown-html", name: "Markdown to HTML", category: "text", tags: "markdown html convert", desc: "Convert Markdown to HTML and HTML back to Markdown.", kind: "text", chains: ["strip-formatting", "html-entities", "css-js-minifier"] },
    { id: "strip-formatting", name: "Strip Formatting", category: "text", tags: "plain text html clean", desc: "Remove HTML and formatting, keep plain text.", kind: "text", chains: ["extra-spaces-remover"] },
    { id: "word-frequency", name: "Word Frequency Counter", category: "text", tags: "count repeat words", desc: "Count how often each word appears.", kind: "text" },
    { id: "extract-urls-emails", name: "Extract URLs & Emails", category: "text", tags: "url email scrape extract", desc: "Pull links and email addresses from text.", kind: "text", chains: ["list-cleaner"] },
    { id: "morse-code", name: "Text to Morse Code", category: "text", tags: "morse dots dashes", desc: "Convert text to Morse code and back.", kind: "text" },
    { id: "numbers-to-words", name: "Numbers to Words", category: "text", tags: "number words currency", desc: "Turn numbers into written words.", kind: "text" },
    { id: "hindi-arabic-numerals", name: "Hindi / Arabic Numerals", category: "text", tags: "١٢٣ 123 numerals", desc: "Convert Eastern Arabic numerals to Western digits and back.", kind: "text" },
    { id: "twitter-counter", name: "Twitter / X Character Counter", category: "text", tags: "twitter x 280", desc: "Count characters with a 280-character limit.", kind: "text" },
    { id: "ascii-art", name: "ASCII Art / Banner Generator", category: "text", tags: "ascii banner figlet", desc: "Turn short text into an ASCII banner.", kind: "text" },
    { id: "hashtags-generator", name: "Hashtags Generator", category: "text", tags: "hashtag social seo", desc: "Suggest hashtags from a topic or caption.", kind: "text" },
    { id: "text-to-speech", name: "Text to Speech", category: "text", tags: "speech synthesis voice", desc: "Read text aloud with the built-in SpeechSynthesis API.", kind: "text" },
    { id: "speech-to-text", name: "Speech to Text", category: "text", tags: "speech recognition dictation", desc: "Dictate text with the native SpeechRecognition API.", kind: "text", chains: ["word-counter"] },
    { id: "list-cleaner", name: "List Cleaner", category: "text", tags: "sort unique dedupe lines", desc: "Sort, deduplicate and remove empty lines.", kind: "text" },
    { id: "readability-index", name: "Text Readability Index", category: "text", tags: "flesch kincaid reading", desc: "Estimate reading ease with a Flesch-Kincaid style score.", kind: "text" },
    { id: "activation-code-extractor", name: "Activation Code & URL Extractor", category: "text", tags: "coupon code promo url cleaner", desc: "Pull clean activation codes, links and discount coupons from messy promo text.", kind: "text", chains: ["list-cleaner"] },
    { id: "smart-auto-correct", name: "Smart Auto-Correct", category: "text", tags: "punctuation spacing commas periods", desc: "Fix common punctuation spacing mistakes around commas and periods.", kind: "text", chains: ["paragraph-formatter"] },
    { id: "paragraph-formatter", name: "Paragraph Formatter", category: "text", tags: "paragraphs wrap readable text", desc: "Turn a messy block of text into clean, readable paragraphs.", kind: "text", chains: ["word-counter"] },

    { id: "image-cropper", name: "Image Cropper & Rotator", category: "images", tags: "crop rotate image", desc: "Crop and rotate images in the browser.", kind: "file" },
    { id: "favicon-generator", name: "Favicon Generator", category: "images", tags: "favicon ico png", desc: "Make favicon sizes from one image.", kind: "file" },
    { id: "ico-converter", name: "Images to ICO Converter", category: "images", tags: "ico favicon multi-size", desc: "Pack images into a multi-size ICO file.", kind: "file" },
    { id: "color-palette-extractor", name: "Image Color Palette Extractor", category: "images", tags: "palette colors extract", desc: "Pull dominant colors from an image.", kind: "file", chains: ["palette-from-scratch"] },
    { id: "image-watermark", name: "Image Watermark Tool", category: "images", tags: "watermark overlay text", desc: "Add a text or image watermark locally.", kind: "file" },
    { id: "before-after-slider", name: "Before / After Image Slider", category: "images", tags: "compare slider", desc: "Compare two images with a slider.", kind: "file" },
    { id: "image-to-base64", name: "Image to Base64", category: "images", tags: "base64 data uri", desc: "Convert an image to a Base64 data URI.", kind: "file", chains: ["base64-encoder"] },
    { id: "image-to-ascii", name: "Image to ASCII Art", category: "images", tags: "ascii art image", desc: "Render an image as ASCII characters.", kind: "file" },
    { id: "image-ocr", name: "Image OCR", category: "images", tags: "ocr tesseract text", desc: "Extract text from images with Tesseract.js in the browser.", kind: "file", chains: ["word-counter", "list-cleaner"] },
    { id: "canvas-filters", name: "Canvas Image Filters", category: "images", tags: "grayscale blur invert", desc: "Apply grayscale, blur and invert filters.", kind: "file" },
    { id: "social-banner-resizer", name: "Social Media Banner Resizer", category: "images", tags: "facebook twitter linkedin banner crop", desc: "Crop and resize an image to Facebook, X and LinkedIn banner sizes.", kind: "file", chains: ["image-compressor"] },
    { id: "instagram-grid-splitter", name: "Instagram Grid Post Splitter", category: "images", tags: "instagram grid 3x3 3x1 tiles", desc: "Split one image into a 3x3 or 3x1 grid for Instagram.", kind: "file" },
    { id: "meme-generator", name: "Meme Generator", category: "images", tags: "meme caption image", desc: "Add captions to an image in your browser.", kind: "file" },
    { id: "image-censor", name: "Image Blur / Censor", category: "images", tags: "blur censor privacy", desc: "Blur faces, cards or selected regions.", kind: "file" },

    { id: "vcard-generator", name: "vCard Contact Generator", category: "developer", tags: "vcf contact card", desc: "Build a .vcf contact file from a form.", kind: "text", chains: ["vcard-qr"] },
    { id: "sitemap-extractor", name: "Sitemap Link Extractor", category: "developer", tags: "xml sitemap links", desc: "Parse a sitemap file and list URLs.", kind: "text" },
    { id: "broken-link-checker", name: "Broken Link Checker", category: "developer", tags: "links cors check", desc: "Check links from text. CORS may block some hosts.", kind: "text" },
    { id: "css-font-extractor", name: "CSS Font Extractor", category: "developer", tags: "fonts google css", desc: "Find font-family names and Google Fonts links.", kind: "text" },
    { id: "uuid-generator", name: "UUID Generator", category: "developer", tags: "uuid guid random", desc: "Generate UUID v4 values locally.", kind: "text" },
    { id: "jwt-decoder", name: "JWT Decoder", category: "developer", tags: "jwt token payload", desc: "View a JWT header and payload. No signature verify.", kind: "text" },
    { id: "regex-tester", name: "Regex Tester", category: "developer", tags: "regex test match", desc: "Test regular expressions against sample text.", kind: "text" },
    { id: "code-diff", name: "Code Diff Checker", category: "developer", tags: "diff code lines", desc: "Line-by-line code comparison.", kind: "text" },
    { id: "css-js-minifier", name: "CSS & JS Minifier", category: "developer", tags: "minify beautify css js", desc: "Minify or beautify CSS and JavaScript.", kind: "text" },
    { id: "css-gradient", name: "CSS Gradient Generator", category: "developer", tags: "gradient css color", desc: "Build linear and radial CSS gradients.", kind: "ui", chains: ["mesh-gradient"] },
    { id: "cron-parser", name: "Cron Expression Parser", category: "developer", tags: "cron schedule explain", desc: "Explain a cron expression in plain English.", kind: "text" },
    { id: "qr-reader", name: "QR Code Reader", category: "developer", tags: "qr scan image", desc: "Read a QR code from an uploaded image.", kind: "file" },
    { id: "html-entities", name: "HTML Entities Encoder", category: "developer", tags: "html entities escape", desc: "Encode or decode HTML entities.", kind: "text", chains: ["strip-formatting"] },
    { id: "lorem-picsum", name: "Lorem Picsum Link Generator", category: "developer", tags: "placeholder image picsum", desc: "Build random placeholder image URLs.", kind: "text" },
    { id: "json-yaml-xml", name: "JSON / YAML / XML Formatter", category: "developer", tags: "json yaml xml convert", desc: "Convert and format JSON, YAML and XML.", kind: "text", chains: ["json-tree-viewer"] },
    { id: "base32-encoder", name: "Base32 Encoder / Decoder", category: "developer", tags: "base32 encode", desc: "Encode or decode Base32 strings.", kind: "text" },
    { id: "config-generators", name: "Config File Generators", category: "developer", tags: "robots sitemap gitignore", desc: "Generate robots.txt, a simple sitemap, or .gitignore.", kind: "text" },
    { id: "svg-minifier", name: "SVG Minifier", category: "developer", tags: "svg minify clean", desc: "Minify SVG markup in the browser.", kind: "text" },
    { id: "mock-data-generator", name: "Mock Data Generator", category: "developer", tags: "faker names emails", desc: "Generate fake names, emails and phone numbers.", kind: "text", chains: ["json-formatter"] },
    { id: "json-to-typescript", name: "JSON to TypeScript", category: "developer", tags: "typescript interface json", desc: "Turn JSON into a TypeScript interface.", kind: "text" },
    { id: "wcag-contrast", name: "WCAG Color Contrast Checker", category: "developer", tags: "a11y contrast wcag", desc: "Check color contrast against WCAG ratios.", kind: "ui" },
    { id: "css-clip-path", name: "CSS Clip-path Generator", category: "developer", tags: "clip-path shape css", desc: "Build CSS clip-path shapes visually.", kind: "ui" },
    { id: "css-unit-converter", name: "CSS Unit Converter", category: "developer", tags: "px rem em percent", desc: "Convert px, rem, em and percent.", kind: "ui" },
    { id: "flexbox-grid-playground", name: "Flexbox & Grid Playground", category: "developer", tags: "flexbox grid css layout", desc: "Experiment with Flexbox and CSS Grid visually.", kind: "ui" },
    { id: "loc-counter", name: "Lines of Code Counter", category: "developer", tags: "loc code lines", desc: "Count lines, comments and blanks in pasted code.", kind: "text" },

    { id: "fire-calculator", name: "FIRE Calculator", category: "calculators", tags: "retire independence savings", desc: "Estimate financial independence from savings rate.", kind: "ui" },
    { id: "print-scale", name: "3D Print Scale Converter", category: "calculators", tags: "3d print scale mm inch", desc: "Scale 3D print dimensions between units.", kind: "ui" },
    { id: "currency-converter", name: "Currency Converter", category: "calculators", tags: "fx exchange frankfurter", desc: "Convert currencies with the free Frankfurter API.", kind: "ui" },
    { id: "percentage-calculator", name: "Percentage Calculator", category: "calculators", tags: "percent of change", desc: "Percent of, increase, decrease and change.", kind: "ui" },
    { id: "date-duration", name: "Date Duration Calculator", category: "calculators", tags: "days months between dates", desc: "Count days, months and years between dates.", kind: "ui" },
    { id: "timezone-converter", name: "Timezone Converter", category: "calculators", tags: "timezone utc convert", desc: "Convert a time across time zones.", kind: "ui" },
    { id: "bmi-calculator", name: "BMI Calculator", category: "calculators", tags: "bmi weight height", desc: "Calculate body mass index from height and weight.", kind: "ui" },
    { id: "tip-calculator", name: "Tip Calculator & Bill Splitter", category: "calculators", tags: "tip bill split", desc: "Split a bill and calculate a tip.", kind: "ui" },
    { id: "roman-numerals", name: "Roman Numerals Converter", category: "calculators", tags: "roman arabic numerals", desc: "Convert Roman numerals to numbers and back.", kind: "text" },
    { id: "hijri-gregorian", name: "Hijri / Gregorian Converter", category: "calculators", tags: "hijri islamic calendar", desc: "Convert dates between Hijri and Gregorian calendars.", kind: "ui" },
    { id: "financial-suite", name: "Financial Suite", category: "calculators", tags: "interest loan mortgage vat", desc: "Interest, loan, VAT and discount calculators.", kind: "ui" },
    { id: "speed-converter", name: "Speed Converter", category: "calculators", tags: "kmh mph knots", desc: "Convert km/h, mph, m/s and knots.", kind: "ui" },
    { id: "storage-converter", name: "Data Storage Converter", category: "calculators", tags: "kb mb gb tb bytes", desc: "Convert KB, MB, GB and TB.", kind: "ui" },
    { id: "clothing-size", name: "Clothing & Shoe Size Converter", category: "calculators", tags: "size clothing shoes", desc: "Convert international clothing and shoe sizes.", kind: "ui" },
    { id: "working-days", name: "Working Days Calculator", category: "calculators", tags: "business days weekend", desc: "Count working days, skipping weekends.", kind: "ui" },
    { id: "countdown-timer", name: "Countdown Timer Builder", category: "calculators", tags: "countdown event timer", desc: "Build a countdown to a date and time.", kind: "ui" },
    { id: "scientific-calculator", name: "Scientific Calculator", category: "calculators", tags: "math sin cos calculator", desc: "A simple scientific calculator in the browser.", kind: "ui" },
    { id: "kitchen-recipe-converter", name: "Kitchen Recipe Converter", category: "calculators", tags: "recipe cups grams ml scale cooking", desc: "Convert cooking units and scale recipe portions up or down.", kind: "ui" },
    { id: "baby-size-calculator", name: "Baby Size Calculator", category: "calculators", tags: "diaper clothes baby size weight age", desc: "Estimate diaper and clothing size from age and weight.", kind: "ui" },
    { id: "water-intake-tracker", name: "Daily Water Intake Tracker", category: "calculators", tags: "water hydration weight activity", desc: "Recommended daily water volume with a check-off tracker.", kind: "ui" },
    { id: "quick-budgeter", name: "Quick Budgeter", category: "calculators", tags: "budget trip shopping remaining money", desc: "Set a trip or shopping budget and subtract costs as you go.", kind: "ui" },

    { id: "csv-table-viewer", name: "CSV Table Viewer", category: "files", tags: "csv table data", desc: "Open CSV as an interactive table.", kind: "file" },
    { id: "json-tree-viewer", name: "JSON / XML Tree Viewer", category: "files", tags: "json xml tree collapse", desc: "Browse JSON or XML as a collapsible tree.", kind: "text" },
    { id: "file-diff", name: "Uploaded File Diff", category: "files", tags: "diff files compare", desc: "Compare two uploaded text files.", kind: "file" },
    { id: "zip-compressor", name: "ZIP Compressor / Extractor", category: "files", tags: "zip compress extract", desc: "Create or extract ZIP files in the browser.", kind: "file" },
    { id: "document-word-counter", name: "Document Word Counter", category: "files", tags: "docx pdf txt count", desc: "Count words in uploaded Word, PDF or TXT files.", kind: "file", chains: ["word-counter"] },

    { id: "svg-pattern", name: "SVG Pattern Generator", category: "creative", tags: "svg pattern background", desc: "Generate repeating SVG background patterns.", kind: "ui" },
    { id: "dicebear-avatar", name: "DiceBear Avatar Generator", category: "creative", tags: "avatar dicebear svg", desc: "Build an avatar from a seed with DiceBear.", kind: "ui" },
    { id: "font-pairing", name: "Font Pairing Suggester", category: "creative", tags: "fonts typography pair", desc: "Suggest heading and body font pairs.", kind: "ui" },
    { id: "box-shadow-generator", name: "Box & Text Shadow Generator", category: "creative", tags: "box-shadow text-shadow css", desc: "Tune CSS box-shadow and text-shadow.", kind: "ui" },
    { id: "emoji-picker", name: "Emoji Picker", category: "creative", tags: "emoji search copy", desc: "Search emojis and copy them quickly.", kind: "text" },
    { id: "quote-card", name: "Quote Card Generator", category: "creative", tags: "quote image overlay", desc: "Overlay a quote on a generated background.", kind: "ui" },
    { id: "email-signature", name: "HTML Email Signature Generator", category: "creative", tags: "email signature html", desc: "Build a simple HTML email signature.", kind: "text" },
    { id: "color-blindness", name: "Color Blindness Simulator", category: "creative", tags: "a11y deuteranopia protanopia", desc: "Preview how colors look with common color-vision types.", kind: "ui" },
    { id: "mesh-gradient", name: "Mesh Gradient Generator", category: "creative", tags: "mesh gradient css", desc: "Create a CSS mesh-style gradient.", kind: "ui" },
    { id: "palette-from-scratch", name: "Palette Generator", category: "creative", tags: "palette colors scheme", desc: "Build a color palette from scratch.", kind: "ui", chains: ["wcag-contrast"] },

    { id: "pomodoro", name: "Pomodoro Timer", category: "productivity", tags: "pomodoro focus timer", desc: "25/5 focus timer stored on this device.", kind: "ui" },
    { id: "stopwatch", name: "Stopwatch & Interval Timer", category: "productivity", tags: "stopwatch interval", desc: "Run a stopwatch or repeating intervals.", kind: "ui" },
    { id: "weekly-planner", name: "Printable Weekly Planner", category: "productivity", tags: "planner print week", desc: "Generate a printable weekly planner layout.", kind: "ui" },
    { id: "decision-wheel", name: "Decision Wheel Spinner", category: "productivity", tags: "wheel spin random", desc: "Spin a wheel to pick from a list.", kind: "text" },
    { id: "dice-roller", name: "Dice Roller & Coin Flipper", category: "productivity", tags: "dice coin random", desc: "Roll dice or flip a coin.", kind: "ui" },
    { id: "todo-list", name: "To-Do List & Sticky Notes", category: "productivity", tags: "todo notes localstorage", desc: "Local to-dos and notes saved in this browser.", kind: "text" },
    { id: "vcard-qr", name: "vCard QR Code Generator", category: "productivity", tags: "vcard qr contact", desc: "Turn contact details into a QR code.", kind: "text" },
    { id: "monthly-calendar", name: "Printable Monthly Calendar", category: "productivity", tags: "calendar print month", desc: "Build a printable monthly calendar.", kind: "ui" },
    { id: "habit-tracker", name: "Habit Tracker", category: "productivity", tags: "habits streak local", desc: "Track daily habits in localStorage.", kind: "ui" },
    { id: "meal-planner", name: "Printable Weekly Meal Planner", category: "productivity", tags: "meal plan grocery print week", desc: "Build a weekly menu and grocery list, then print it.", kind: "ui" },
    { id: "study-timetable", name: "Study Timetable Builder", category: "productivity", tags: "study exam schedule print student", desc: "Color-coded study and exam timetable, ready to print.", kind: "ui" },

    { id: "audio-recorder", name: "Microphone Audio Recorder", category: "audio", tags: "mic wav mediarecorder", desc: "Record microphone audio and save WAV.", kind: "ui" },
    { id: "audio-trimmer", name: "Audio Trimmer", category: "audio", tags: "trim audio clip", desc: "Trim an audio file in the browser.", kind: "file" },
    { id: "audio-visualizer", name: "Web Audio Visualizer", category: "audio", tags: "visualizer frequency web audio", desc: "Visualize audio with the Web Audio API.", kind: "file" },
    { id: "tone-generator", name: "Tone & Frequency Generator", category: "audio", tags: "tone hz oscillator", desc: "Play a tone at a chosen frequency.", kind: "ui" },
    { id: "metronome", name: "Metronome Beat Timer", category: "audio", tags: "metronome bpm beat", desc: "A browser metronome with BPM control.", kind: "ui" },
    { id: "noise-generator", name: "White / Brown / Pink Noise", category: "audio", tags: "noise focus concentration", desc: "Generate white, brown or pink noise.", kind: "ui" },

    { id: "password-strength", name: "Password Strength Estimator", category: "security", tags: "password entropy crack time", desc: "Estimate password strength and crack time.", kind: "text" },
    { id: "pin-generator", name: "Random PIN Generator", category: "security", tags: "pin numeric random", desc: "Generate numeric PINs of a chosen length.", kind: "text" },
    { id: "aes-encrypt", name: "AES Text Encryption", category: "security", tags: "aes encrypt decrypt crypto", desc: "Encrypt and decrypt text with Web Crypto AES.", kind: "text" },
    { id: "caesar-cipher", name: "Caesar Cipher", category: "security", tags: "caesar cipher educational", desc: "Shift letters with a classic Caesar cipher.", kind: "text" },
    { id: "exif-stripper", name: "EXIF Metadata Extractor", category: "security", tags: "exif gps privacy strip", desc: "Read and strip GPS/EXIF data from images.", kind: "file" },
    { id: "face-info-blur", name: "Face & Info Blurring Tool", category: "security", tags: "blur id passport face censor privacy", desc: "Draw a blur over faces or numbers on IDs and photos, then download.", kind: "file" }
  ];

  var readyIds = {};
  var everydayReady = {
    "activation-code-extractor": true,
    "smart-auto-correct": true,
    "paragraph-formatter": true,
    "social-banner-resizer": true,
    "instagram-grid-splitter": true,
    "kitchen-recipe-converter": true,
    "baby-size-calculator": true,
    "water-intake-tracker": true,
    "quick-budgeter": true,
    "meal-planner": true,
    "study-timetable": true,
    "face-info-blur": true
  };
  existing.forEach(function (t) { readyIds[t.id] = true; t.ready = true; });
  extra.forEach(function (t) {
    t.ready = !!everydayReady[t.id];
    if (t.ready) readyIds[t.id] = true;
  });

  var categories = [
    { id: "text", label: "Text & Writing" },
    { id: "images", label: "Images & Design" },
    { id: "developer", label: "Developer Tools" },
    { id: "calculators", label: "Calculators & Finance" },
    { id: "files", label: "File Utilities" },
    { id: "creative", label: "Creative & Styling" },
    { id: "productivity", label: "Productivity & Daily" },
    { id: "audio", label: "Audio Utilities" },
    { id: "security", label: "Security & Privacy" }
  ];

  var all = existing.concat(extra);
  var byId = {};
  all.forEach(function (t) { byId[t.id] = t; });

  function jsBase() {
    var path = (location.pathname || "").replace(/\\/g, "/");
    if (/\/(de|fr|es|ar)\/tools\//.test(path)) return "../../js/";
    if (/\/tools\//.test(path)) return "../js/";
    if (/\/(de|fr|es|ar)\//.test(path)) return "../js/";
    return "js/";
  }

  function toolUrl(id) {
    var path = (location.pathname || "").replace(/\\/g, "/");
    if (/\/(de|fr|es|ar)\/tools\//.test(path)) return "../../tools/" + id + ".html";
    if (/\/tools\//.test(path)) return id + ".html";
    if (/\/(de|fr|es|ar)\//.test(path)) return "../tools/" + id + ".html";
    return "tools/" + id + ".html";
  }

  function fold(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function matchName(name, q) {
    q = fold(q);
    if (!q) return 1;
    name = fold(name);
    if (!name) return 0;
    if (name === q) return 300;
    var at = name.indexOf(q);
    if (at === 0) return 200;
    if (at !== -1) return 120 - Math.min(at, 40);
    var parts = q.split(" ").filter(Boolean);
    if (parts.length > 1 && parts.every(function (p) { return name.indexOf(p) !== -1; })) return 80;
    return 0;
  }

  function fuzzyScore(hay, q) {
    return matchName(hay, q);
  }

  function displayName(tool) {
    if (root.QTi18n && root.QTi18n.toolCopy) return root.QTi18n.toolCopy(tool).name;
    return tool.name;
  }

  function search(q, limit) {
    limit = limit || 20;
    var scored = all.map(function (tool) {
      var names = root.QTi18n && root.QTi18n.searchNames ? root.QTi18n.searchNames(tool) : [tool.name];
      var score = 0;
      names.forEach(function (name) {
        score = Math.max(score, matchName(name, q));
      });
      return { tool: tool, score: score };
    }).filter(function (x) { return x.score > 0; });
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.slice(0, limit).map(function (x) { return x.tool; });
  }

  root.QTCatalog = {
    all: all,
    extra: extra,
    existing: existing,
    categories: categories,
    byId: byId,
    toolUrl: toolUrl,
    jsBase: jsBase,
    search: search,
    fuzzyScore: fuzzyScore,
    matchName: matchName,
    fold: fold,
    displayName: displayName
  };
})(typeof window !== "undefined" ? window : globalThis);
