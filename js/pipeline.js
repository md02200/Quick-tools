(function (root) {
  var KEY = "qt-pipeline";

  function read() {
    try {
      var raw = sessionStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function write(payload) {
    sessionStorage.setItem(KEY, JSON.stringify(payload));
  }

  function clear() {
    sessionStorage.removeItem(KEY);
  }

  function send(targetId, text, meta) {
    write({
      from: meta && meta.from ? meta.from : "",
      to: targetId,
      text: String(text == null ? "" : text),
      at: Date.now()
    });
    var url = root.QTCatalog ? root.QTCatalog.toolUrl(targetId) : ("tools/" + targetId + ".html");
    window.location.href = url;
  }

  function consume(expectedId) {
    var data = read();
    if (!data) return null;
    if (expectedId && data.to && data.to !== expectedId) return null;
    clear();
    return data;
  }

  function peek() {
    return read();
  }

  function chainButtons(fromId, textGetter) {
    var catalog = root.QTCatalog;
    if (!catalog) return;
    var tool = catalog.byId[fromId];
    if (!tool || !tool.chains || !tool.chains.length) return;
    var host = document.querySelector("[data-chain-host]") || document.querySelector(".toolbar");
    if (!host) return;
    var wrap = document.createElement("div");
    wrap.className = "chain-row";
    wrap.setAttribute("data-chain-row", "");
    tool.chains.forEach(function (id) {
      var next = catalog.byId[id];
      if (!next) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-ghost";
      btn.textContent = "Send to " + next.name;
      btn.addEventListener("click", function () {
        var text = typeof textGetter === "function" ? textGetter() : "";
        send(id, text, { from: fromId });
      });
      wrap.appendChild(btn);
    });
    host.appendChild(wrap);
  }

  root.QTPipeline = {
    send: send,
    consume: consume,
    peek: peek,
    clear: clear,
    chainButtons: chainButtons
  };
})(typeof window !== "undefined" ? window : globalThis);
