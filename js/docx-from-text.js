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
