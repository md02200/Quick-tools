(function () {
  if (document.querySelector("[data-placeholder]")) return;
  var catalog = window.QTCatalog;
  if (!catalog) return;

  function toolId() {
    var m = (location.pathname || "").match(/([^/]+)\.html$/);
    return m ? m[1] : "";
  }

  function fill(el, text) {
    if (!el) return;
    el.value = text;
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }

  var id = toolId();
  var incoming = window.QTPipeline ? window.QTPipeline.consume(id) : null;
  if (incoming && incoming.text) {
    fill(document.getElementById("in") || document.getElementById("text") || document.getElementById("a"), incoming.text);
  }

  var input = document.getElementById("in") || document.getElementById("text");
  var output = document.getElementById("out");
  var host = document.querySelector(".toolbar") || (input && input.parentElement);
  if (host) {
    host.setAttribute("data-chain-host", "");
    if (input && !document.querySelector("[data-paste-to]")) {
      var paste = document.createElement("button");
      paste.type = "button";
      paste.className = "btn btn-ghost";
      paste.setAttribute("data-paste-to", input.id);
      paste.textContent = "Paste from Clipboard";
      host.insertBefore(paste, host.firstChild);
    }
    if (output && !document.querySelector("[data-copy-from]")) {
      var copy = document.createElement("button");
      copy.type = "button";
      copy.className = "btn btn-ghost";
      copy.setAttribute("data-copy-from", output.id);
      copy.textContent = "Copy to Clipboard";
      host.appendChild(copy);
    }
    if (window.QTClipboard) window.QTClipboard.bind(host);
  }

  if (window.QTPipeline && id) {
    window.QTPipeline.chainButtons(id, function () {
      if (output && output.value) return output.value;
      if (input && input.value) return input.value;
      return "";
    });
  }
})();
