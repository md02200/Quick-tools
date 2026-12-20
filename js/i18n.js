(function (root) {
  var LANG = (document.documentElement.getAttribute("lang") || "en").slice(0, 2);
  if (LANG !== "de" && LANG !== "fr" && LANG !== "es" && LANG !== "ar") LANG = "en";

  var chrome = {
    en: {
      paletteTitle: "Search tools",
      palettePlaceholder: "Search by tool name...",
      paletteHint: "Search by name. Enter opens a tool. Esc closes. Shortcut: Ctrl+Q",
      paletteEmpty: "No tool names match that search.",
      paletteEmptyQ: "No tool names match “{q}”.",
      save: "Save "
    },
    de: {
      paletteTitle: "Tools suchen",
      palettePlaceholder: "Nach Tool-Namen suchen...",
      paletteHint: "Nach Namen suchen. Enter oeffnet ein Tool. Esc schliesst. Kuerzel: Ctrl+Q",
      paletteEmpty: "Kein Tool-Name passt zu dieser Suche.",
      paletteEmptyQ: "Kein Tool-Name passt zu „{q}“.",
      save: "Speichern: "
    },
    fr: {
      paletteTitle: "Rechercher un outil",
      palettePlaceholder: "Rechercher par nom d'outil...",
      paletteHint: "Recherche par nom. Entree ouvre un outil. Echap ferme. Raccourci : Ctrl+Q",
      paletteEmpty: "Aucun nom d'outil ne correspond.",
      paletteEmptyQ: "Aucun nom d'outil ne correspond à « {q} ».",
      save: "Enregistrer "
    },
    es: {
      paletteTitle: "Buscar herramientas",
      palettePlaceholder: "Buscar por nombre...",
      paletteHint: "Busca por nombre. Enter abre una herramienta. Esc cierra. Atajo: Ctrl+Q",
      paletteEmpty: "Ningun nombre de herramienta coincide.",
      paletteEmptyQ: "Ningun nombre de herramienta coincide con “{q}”.",
      save: "Guardar "
    },
    ar: {
      paletteTitle: "ابحث عن أداة",
      palettePlaceholder: "ابحث باسم الأداة...",
      paletteHint: "ابحث بالاسم. Enter يفتح الأداة. Esc يغلق. اختصار: Ctrl+Q",
      paletteEmpty: "لا يوجد اسم أداة مطابق.",
      paletteEmptyQ: "لا يوجد اسم أداة يطابق “{q}”.",
      save: "حفظ "
    }
  };

  var categories = {
    en: {
      text: "Text & Writing",
      images: "Images & Design",
      developer: "Developer Tools",
      calculators: "Calculators & Finance",
      files: "File Utilities",
      creative: "Creative & Styling",
      productivity: "Productivity & Daily",
      audio: "Audio Utilities",
      security: "Security & Privacy"
    },
    de: {
      text: "Text & Schreiben",
      images: "Bilder & Design",
      developer: "Entwickler-Tools",
      calculators: "Rechner & Finanzen",
      files: "Datei-Tools",
      creative: "Kreativ & Styling",
      productivity: "Produktivitaet & Alltag",
      audio: "Audio-Tools",
      security: "Sicherheit & Datenschutz"
    },
    fr: {
      text: "Texte et ecriture",
      images: "Images et design",
      developer: "Outils developpeur",
      calculators: "Calculateurs et finance",
      files: "Fichiers",
      creative: "Creatif et style",
      productivity: "Productivite et quotidien",
      audio: "Audio",
      security: "Securite et confidentialite"
    },
    es: {
      text: "Texto y escritura",
      images: "Imagenes y diseno",
      developer: "Herramientas de desarrollo",
      calculators: "Calculadoras y finanzas",
      files: "Archivos",
      creative: "Creativo y estilo",
      productivity: "Productividad y dia a dia",
      audio: "Audio",
      security: "Seguridad y privacidad"
    },
    ar: {
      text: "النص والكتابة",
      images: "الصور والتصميم",
      developer: "أدوات المطوّر",
      calculators: "الحاسبات والمالية",
      files: "ملفات",
      creative: "إبداعي وتنسيق",
      productivity: "الإنتاجية واليوميات",
      audio: "الصوت",
      security: "الأمان والخصوصية"
    }
  };

  var chips = {
    en: { text: "Text", images: "Images", developer: "Dev", calculators: "Calc", files: "Files", creative: "Creative", productivity: "Daily", audio: "Audio", security: "Security" },
    de: { text: "Text", images: "Bilder", developer: "Dev", calculators: "Rechner", files: "Dateien", creative: "Kreativ", productivity: "Alltag", audio: "Audio", security: "Sicherheit" },
    fr: { text: "Texte", images: "Images", developer: "Dev", calculators: "Calc", files: "Fichiers", creative: "Creatif", productivity: "Quotidien", audio: "Audio", security: "Securite" },
    es: { text: "Texto", images: "Imagenes", developer: "Dev", calculators: "Calc", files: "Archivos", creative: "Creativo", productivity: "Diario", audio: "Audio", security: "Seguridad" },
    ar: { text: "نص", images: "صور", developer: "تطوير", calculators: "حاسبة", files: "ملفات", creative: "إبداع", productivity: "يومي", audio: "صوت", security: "أمان" }
  };

  var tools = {
    de: {
      "pdf-merge": { name: "PDF zusammenfuehren", desc: "Mehrere PDF-Dateien im Browser zu einer Datei verbinden." },
      "pdf-split": { name: "PDF teilen", desc: "Seitenbereiche lokal aus einem PDF extrahieren." },
      "pdf-to-word": { name: "PDF zu Word", desc: "Text aus einem PDF in ein bearbeitbares Dokument ziehen." },
      "image-to-pdf": { name: "Bild zu PDF", desc: "Bilder ohne Server zu einem PDF kombinieren." },
      "svg-to-png": { name: "SVG zu PNG / WebP", desc: "Vektoren rendern und als PNG oder WebP speichern." },
      "json-to-csv": { name: "JSON zu CSV / Excel", desc: "JSON glatten und als Tabelle herunterladen." },
      "glassmorphism-generator": { name: "Glassmorphism-Generator", desc: "Blur, Deckkraft und Farbe einstellen, CSS kopieren." },
      "word-counter": { name: "Wortzaehler", desc: "Woerter, Zeichen, Saetze und Lesezeit zaehlen." },
      "case-converter": { name: "Gross-/Kleinschreibung", desc: "Text in GROSS, klein, Titel oder Satzform wandeln." },
      "diff-checker": { name: "Textvergleich", desc: "Zwei Texte vergleichen und Unterschiede markieren." },
      "password-generator": { name: "Passwort-Generator", desc: "Starke Zufallspasswoerter im Browser erzeugen." },
      "qr-generator": { name: "QR-Code-Generator", desc: "URLs oder Text in einen QR-Code verwandeln." },
      "age-calculator": { name: "Altersrechner", desc: "Genaues Alter aus einem Geburtsdatum berechnen." },
      "binary-converter": { name: "Binaerwandler", desc: "Text in Binaer und zurueck wandeln." },
      "json-formatter": { name: "JSON-Formatierer", desc: "JSON formatieren, minifizieren und pruefen." },
      "lorem-ipsum": { name: "Lorem-Ipsum-Generator", desc: "Platzhalterabsatze fuer Layouts erzeugen." },
      "url-encoder": { name: "URL-Encoder", desc: "Query-Strings kodieren oder dekodieren." },
      "image-compressor": { name: "Bildkompressor", desc: "JPG, PNG und WebP im Browser verkleinern." },
      "unit-converter": { name: "Einheitenumrechner", desc: "Laenge, Gewicht und Temperatur umrechnen." },
      "color-picker": { name: "Farbwaehler", desc: "HEX- und RGB-Werte waehlen und CSS kopieren." },
      "hash-generator": { name: "Hash-Generator", desc: "SHA-256-Hashes von Text erzeugen." },
      "timestamp-converter": { name: "Unix-Zeitstempel", desc: "Epoch-Sekunden in Datum und zurueck wandeln." },
      "slugify": { name: "Slug-Generator", desc: "Titel in saubere URL-Slugs wandeln." },
      "activation-code-extractor": { name: "Aktivierungscode-Extraktor", desc: "Codes, Links und Coupons aus Promo-Text ziehen." },
      "smart-auto-correct": { name: "Smart Auto-Correct", desc: "Leerzeichen um Kommas und Punkte korrigieren." },
      "paragraph-formatter": { name: "Absatz-Formatierer", desc: "Textbloecke in lesbare Absaetze umwandeln." },
      "social-banner-resizer": { name: "Social-Banner zuschneiden", desc: "Bilder auf Facebook-, X- und LinkedIn-Banner zuschneiden." },
      "instagram-grid-splitter": { name: "Instagram-Raster teilen", desc: "Ein Bild in ein 3x3- oder 3x1-Raster teilen." },
      "kitchen-recipe-converter": { name: "Rezept-Umrechner", desc: "Kochmengen und Einheiten umrechnen." },
      "baby-size-calculator": { name: "Baby-Groessenrechner", desc: "Windel- und Kleidungsgroesse nach Gewicht." },
      "water-intake-tracker": { name: "Trinkmengen-Tracker", desc: "Taegliche Wassermenge merken und abhaken." },
      "quick-budgeter": { name: "Schnell-Budget", desc: "Einnahmen und Ausgaben lokal im Blick behalten." },
      "meal-planner": { name: "Essensplaner", desc: "Mahlzeiten der Woche planen und einkaufen." },
      "study-timetable": { name: "Lernplan", desc: "Stundenplan bauen und als PDF speichern." },
      "face-info-blur": { name: "Gesicht & Infos unkenntlich", desc: "Bereiche pixeln oder schwaerzen — lokal im Browser." }
    },
    fr: {
      "pdf-merge": { name: "Fusionner PDF", desc: "Joindre plusieurs PDF en un seul document." },
      "pdf-split": { name: "Diviser PDF", desc: "Extraire des plages de pages d'un PDF." },
      "pdf-to-word": { name: "PDF vers Word", desc: "Extraire le texte d'un PDF vers un document editable." },
      "image-to-pdf": { name: "Image vers PDF", desc: "Combiner des images en un PDF." },
      "svg-to-png": { name: "SVG vers PNG / WebP", desc: "Rendre un SVG et telecharger PNG ou WebP." },
      "json-to-csv": { name: "JSON vers CSV / Excel", desc: "Aplatir du JSON et telecharger un tableau." },
      "glassmorphism-generator": { name: "Generateur glassmorphism", desc: "Regler flou, opacite et teinte, puis copier le CSS." },
      "word-counter": { name: "Compteur de mots", desc: "Compter mots, caracteres, phrases et temps de lecture." },
      "case-converter": { name: "Convertisseur de casse", desc: "Passer en MAJUSCULES, minuscules ou titre." },
      "diff-checker": { name: "Comparateur de texte", desc: "Comparer deux textes ligne par ligne." },
      "password-generator": { name: "Generateur de mot de passe", desc: "Creer des mots de passe aleatoires dans le navigateur." },
      "qr-generator": { name: "Generateur de QR", desc: "Transformer une URL ou un texte en QR code." },
      "age-calculator": { name: "Calculateur d age", desc: "Calculer l age exact a partir d une date de naissance." },
      "binary-converter": { name: "Convertisseur binaire", desc: "Convertir du texte en binaire et inversement." },
      "json-formatter": { name: "Formateur JSON", desc: "Formater, minifier et valider du JSON." },
      "lorem-ipsum": { name: "Generateur Lorem Ipsum", desc: "Generer des paragraphes de remplissage." },
      "url-encoder": { name: "Encodeur URL", desc: "Encoder ou decoder des chaines de requete." },
      "image-compressor": { name: "Compresseur d images", desc: "Reduire le poids des images dans le navigateur." },
      "unit-converter": { name: "Convertisseur d unites", desc: "Convertir longueur, poids et temperature." },
      "color-picker": { name: "Selecteur de couleur", desc: "Choisir HEX et RGB, puis copier le CSS." },
      "hash-generator": { name: "Generateur de hash", desc: "Generer des hashes SHA-256 d un texte." },
      "timestamp-converter": { name: "Convertisseur timestamp", desc: "Convertir des secondes epoch en dates." },
      "slugify": { name: "Generateur de slug", desc: "Transformer un titre en slug d URL." },
      "activation-code-extractor": { name: "Extracteur de codes", desc: "Recuperer codes, liens et coupons d un texte promo." },
      "smart-auto-correct": { name: "Correction auto", desc: "Corriger les espaces autour des virgules et points." },
      "paragraph-formatter": { name: "Formateur de paragraphes", desc: "Transformer un bloc de texte en paragraphes lisibles." },
      "social-banner-resizer": { name: "Bannieres reseaux sociaux", desc: "Recadrer une image aux tailles Facebook, X et LinkedIn." },
      "instagram-grid-splitter": { name: "Grille Instagram", desc: "Decouper une image en grille 3x3 ou 3x1." },
      "kitchen-recipe-converter": { name: "Convertisseur de recettes", desc: "Convertir volumes et poids de cuisine." },
      "baby-size-calculator": { name: "Taille bebe", desc: "Couches et vetements selon le poids." },
      "water-intake-tracker": { name: "Suivi d hydratation", desc: "Suivre l eau bue chaque jour, en local." },
      "quick-budgeter": { name: "Budget rapide", desc: "Revenus et depenses, sans quitter le navigateur." },
      "meal-planner": { name: "Planning repas", desc: "Planifier les repas de la semaine." },
      "study-timetable": { name: "Emploi du temps", desc: "Construire un planning d etude et l imprimer." },
      "face-info-blur": { name: "Flouter visages et infos", desc: "Pixeliser ou masquer des zones, en local." }
    },
    es: {
      "pdf-merge": { name: "Unir PDF", desc: "Junta varios PDF en un solo documento." },
      "pdf-split": { name: "Dividir PDF", desc: "Extrae rangos de paginas de un PDF." },
      "pdf-to-word": { name: "PDF a Word", desc: "Extrae texto de un PDF a un documento editable." },
      "image-to-pdf": { name: "Imagen a PDF", desc: "Combina imagenes en un PDF." },
      "svg-to-png": { name: "SVG a PNG / WebP", desc: "Renderiza SVG y descarga PNG o WebP." },
      "json-to-csv": { name: "JSON a CSV / Excel", desc: "Aplana JSON y descarga una tabla." },
      "glassmorphism-generator": { name: "Generador glassmorphism", desc: "Ajusta desenfoque, opacidad y tinte, luego copia el CSS." },
      "word-counter": { name: "Contador de palabras", desc: "Cuenta palabras, caracteres, frases y tiempo de lectura." },
      "case-converter": { name: "Mayusculas / minusculas", desc: "Pasa el texto a MAYUSCULAS, minusculas o titulo." },
      "diff-checker": { name: "Comparador de texto", desc: "Compara dos textos linea a linea." },
      "password-generator": { name: "Generador de contrasenas", desc: "Crea contrasenas aleatorias en el navegador." },
      "qr-generator": { name: "Generador QR", desc: "Convierte URLs o texto en un codigo QR." },
      "age-calculator": { name: "Calculadora de edad", desc: "Calcula la edad exacta desde una fecha de nacimiento." },
      "binary-converter": { name: "Convertidor binario", desc: "Convierte texto a binario y al reves." },
      "json-formatter": { name: "Formateador JSON", desc: "Formatea, minifica y valida JSON." },
      "lorem-ipsum": { name: "Generador Lorem Ipsum", desc: "Genera parrafos de relleno." },
      "url-encoder": { name: "Codificador URL", desc: "Codifica o decodifica cadenas de consulta." },
      "image-compressor": { name: "Compresor de imagenes", desc: "Reduce el tamano de imagenes en el navegador." },
      "unit-converter": { name: "Convertidor de unidades", desc: "Convierte longitud, peso y temperatura." },
      "color-picker": { name: "Selector de color", desc: "Elige HEX y RGB y copia CSS." },
      "hash-generator": { name: "Generador de hash", desc: "Genera hashes SHA-256 de texto." },
      "timestamp-converter": { name: "Conversor timestamp", desc: "Convierte segundos epoch a fechas." },
      "slugify": { name: "Generador de slug", desc: "Convierte titulos en slugs de URL." },
      "activation-code-extractor": { name: "Extractor de codigos", desc: "Saca codigos, enlaces y cupones de un texto promo." },
      "smart-auto-correct": { name: "Auto-correccion", desc: "Corrige espacios alrededor de comas y puntos." },
      "paragraph-formatter": { name: "Formateador de parrafos", desc: "Convierte un bloque de texto en parrafos legibles." },
      "social-banner-resizer": { name: "Banners para redes", desc: "Recorta una imagen a tamanos de Facebook, X y LinkedIn." },
      "instagram-grid-splitter": { name: "Cuadricula Instagram", desc: "Parte una imagen en una cuadricula 3x3 o 3x1." },
      "kitchen-recipe-converter": { name: "Conversor de recetas", desc: "Convierte medidas de cocina." },
      "baby-size-calculator": { name: "Talla de bebe", desc: "Panales y ropa segun el peso." },
      "water-intake-tracker": { name: "Control de agua", desc: "Sigue el agua diaria, en local." },
      "quick-budgeter": { name: "Presupuesto rapido", desc: "Ingresos y gastos sin salir del navegador." },
      "meal-planner": { name: "Plan de comidas", desc: "Planifica las comidas de la semana." },
      "study-timetable": { name: "Horario de estudio", desc: "Crea un horario y guardalo como PDF." },
      "face-info-blur": { name: "Difuminar caras e info", desc: "Pixa o cubre zonas, en el navegador." }
    },
    ar: {
      "pdf-merge": { name: "دمج PDF", desc: "اجمع عدة ملفات PDF في مستند واحد." },
      "pdf-split": { name: "تقسيم PDF", desc: "استخرج نطاق صفحات من ملف PDF محلياً." },
      "pdf-to-word": { name: "PDF إلى Word", desc: "استخرج النص من PDF إلى مستند قابل للتحرير." },
      "image-to-pdf": { name: "صورة إلى PDF", desc: "اجمع الصور في ملف PDF واحد." },
      "svg-to-png": { name: "SVG إلى PNG / WebP", desc: "حوّل SVG وحمّل PNG أو WebP." },
      "json-to-csv": { name: "JSON إلى CSV / Excel", desc: "سطّح JSON وحمّل جدولاً." },
      "glassmorphism-generator": { name: "مولد الزجاج الضبابي", desc: "اضبط الضبابية والشفافية ثم انسخ CSS." },
      "word-counter": { name: "عداد الكلمات", desc: "عدّ الكلمات والحروف والجمل ووقت القراءة." },
      "case-converter": { name: "تحويل حالة الأحرف", desc: "حوّل النص إلى أحرف كبيرة أو صغيرة أو عنوان." },
      "diff-checker": { name: "مقارنة النصوص", desc: "قارن نصين سطراً بسطر." },
      "password-generator": { name: "مولد كلمات المرور", desc: "أنشئ كلمات مرور قوية داخل المتصفح." },
      "qr-generator": { name: "مولد رمز QR", desc: "حوّل رابطاً أو نصاً إلى رمز QR." },
      "age-calculator": { name: "حاسبة العمر", desc: "احسب العمر الدقيق من تاريخ الميلاد." },
      "binary-converter": { name: "محول ثنائي", desc: "حوّل النص إلى ثنائي وبالعكس." },
      "json-formatter": { name: "منسق JSON", desc: "نسّق JSON أو صغّره أو تحقق منه." },
      "lorem-ipsum": { name: "مولد لوريم إيبسوم", desc: "أنشئ فقرات تجريبية للتصاميم." },
      "url-encoder": { name: "مشفّر الروابط", desc: "شفّر أو فك تشفير سلاسل الاستعلام." },
      "image-compressor": { name: "ضاغط الصور", desc: "قلّل حجم الصور داخل المتصفح." },
      "unit-converter": { name: "محول الوحدات", desc: "حوّل الطول والوزن ودرجة الحرارة." },
      "color-picker": { name: "منتقي الألوان", desc: "اختر HEX و RGB وانسخ CSS." },
      "hash-generator": { name: "مولد التجزئة", desc: "أنشئ تجزئة SHA-256 للنص." },
      "timestamp-converter": { name: "محول الطابع الزمني", desc: "حوّل ثواني يونكس إلى تاريخ وبالعكس." },
      "slugify": { name: "مولد الرابط المختصر", desc: "حوّل العناوين إلى روابط نظيفة." },
      "activation-code-extractor": { name: "مستخرج أكواد التفعيل", desc: "استخرج الأكواد والروابط والكوبونات من النص." },
      "smart-auto-correct": { name: "تصحيح تلقائي ذكي", desc: "أصلح المسافات حول الفواصل والنقاط." },
      "paragraph-formatter": { name: "منسق الفقرات", desc: "حوّل كتلة نص فوضوية إلى فقرات واضحة." },
      "social-banner-resizer": { name: "تغيير مقاس البنر", desc: "قص الصورة لمقاسات فيسبوك وX ولينكدإن." },
      "instagram-grid-splitter": { name: "تقسيم شبكة إنستغرام", desc: "قسّم صورة إلى شبكة 3×3 أو 3×1." },
      "kitchen-recipe-converter": { name: "محول الوصفات", desc: "حوّل كميات الطبخ والوحدات." },
      "baby-size-calculator": { name: "حاسبة مقاس الطفل", desc: "مقاس الحفاض والملابس حسب الوزن." },
      "water-intake-tracker": { name: "متتبع شرب الماء", desc: "تابع كمية الماء اليومية محلياً." },
      "quick-budgeter": { name: "ميزانية سريعة", desc: "تتبّع الدخل والمصروف داخل المتصفح." },
      "meal-planner": { name: "مخطط الوجبات", desc: "خطّط وجبات الأسبوع." },
      "study-timetable": { name: "جدول الدراسة", desc: "ابنِ جدولاً واحفظه كـ PDF." },
      "face-info-blur": { name: "تمويه الوجه والمعلومات", desc: "بكسل أو غطّ مناطق — داخل المتصفح." }
    }
  };

  function t(key) {
    var pack = chrome[LANG] || chrome.en;
    return pack[key] || chrome.en[key] || key;
  }

  function categoryLabel(id, fallback) {
    var pack = categories[LANG] || categories.en;
    return pack[id] || fallback || (categories.en[id] || id);
  }

  function chipLabel(id, fallback) {
    var pack = chips[LANG] || chips.en;
    return pack[id] || fallback || (chips.en[id] || id);
  }

  function toolCopy(tool) {
    var pack = tools[LANG] || {};
    var hit = pack[tool.id];
    return {
      name: (hit && hit.name) || tool.name,
      desc: (hit && hit.desc) || tool.desc
    };
  }

  function searchNames(tool) {
    var names = [tool.name];
    var pack = tools[LANG];
    if (pack && pack[tool.id] && pack[tool.id].name) names.push(pack[tool.id].name);
    return names;
  }

  root.QTi18n = {
    lang: LANG,
    t: t,
    categoryLabel: categoryLabel,
    chipLabel: chipLabel,
    toolCopy: toolCopy,
    searchNames: searchNames
  };
})(typeof window !== "undefined" ? window : globalThis);
