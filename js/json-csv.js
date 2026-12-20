(function () {
  var input = document.getElementById("in");
  var out = document.getElementById("out");
  var status = document.getElementById("status");
  var csvBtn = document.getElementById("csv");
  var xlsBtn = document.getElementById("xls");
  var rows = [];
  var headers = [];

  function setStatus(msg, ok) {
    status.textContent = msg;
    status.className = ok ? "status ok" : "status";
  }

  function flatten(obj, prefix, target) {
    Object.keys(obj || {}).forEach(function (key) {
      var path = prefix ? prefix + "." + key : key;
      var val = obj[key];
      if (val && typeof val === "object" && !Array.isArray(val)) flatten(val, path, target);
      else if (Array.isArray(val)) target[path] = JSON.stringify(val);
      else target[path] = val == null ? "" : String(val);
    });
    return target;
  }

  function toRows(data) {
    var list = Array.isArray(data) ? data : [data];
    if (!list.length) throw new Error("JSON is empty.");
    if (typeof list[0] !== "object") {
      return { headers: ["value"], rows: list.map(function (v) { return { value: String(v) }; }) };
    }
    var flat = list.map(function (item) { return flatten(item, "", {}); });
    var keys = [];
    flat.forEach(function (row) {
      Object.keys(row).forEach(function (k) {
        if (keys.indexOf(k) === -1) keys.push(k);
      });
    });
    return { headers: keys, rows: flat };
  }

  function csvEscape(v) {
    var s = v == null ? "" : String(v);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function htmlEscape(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toCsv() {
    var lines = [headers.map(csvEscape).join(",")];
    rows.forEach(function (row) {
      lines.push(headers.map(function (h) { return csvEscape(row[h]); }).join(","));
    });
    return "\uFEFF" + lines.join("\n");
  }

  function parse() {
    var data = JSON.parse(input.value);
    var converted = toRows(data);
    headers = converted.headers;
    rows = converted.rows;
    out.value = toCsv();
    csvBtn.disabled = false;
    xlsBtn.disabled = false;
    setStatus(rows.length + " row(s), " + headers.length + " column(s). Click to download.", true);
  }

  function save(name, mime, body) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: mime }));
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  document.getElementById("convert").addEventListener("click", function () {
    try {
      parse();
    } catch (e) {
      csvBtn.disabled = true;
      xlsBtn.disabled = true;
      setStatus(e.message || "Invalid JSON.");
    }
  });

  csvBtn.addEventListener("click", function () {
    if (!rows.length) return;
    save("quicktools.csv", "text/csv;charset=utf-8", toCsv());
  });

  xlsBtn.addEventListener("click", function () {
    if (!rows.length) return;
    var table = "<table><tr>" + headers.map(function (h) { return "<th>" + htmlEscape(h) + "</th>"; }).join("") + "</tr>";
    rows.forEach(function (row) {
      table += "<tr>" + headers.map(function (h) { return "<td>" + htmlEscape(row[h]) + "</td>"; }).join("") + "</tr>";
    });
    table += "</table>";
    save("quicktools.xls", "application/vnd.ms-excel", table);
  });
})();
