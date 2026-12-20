(function () {
  var catalog = window.QTCatalog;
  var root = document.querySelector("[data-placeholder]");
  if (!catalog || !root) return;
  var id = root.getAttribute("data-placeholder");
  var tool = catalog.byId[id];
  if (!tool) return;

  var incoming = window.QTPipeline ? window.QTPipeline.consume(id) : null;
  if (incoming && incoming.text) {
    var input = document.getElementById("in");
    if (input) {
      input.value = incoming.text;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }

  if (window.QTPipeline) {
    window.QTPipeline.chainButtons(id, function () {
      var out = document.getElementById("out");
      var input = document.getElementById("in");
      return (out && out.value) || (input && input.value) || "";
    });
  }

  var run = document.getElementById("run");
  if (run) {
    run.addEventListener("click", function () {
      var out = document.getElementById("out");
      var input = document.getElementById("in");
      var status = document.getElementById("status");
      if (out && input) out.value = input.value;
      if (status) {
        status.textContent = "This tool is registered. Processing will run fully in your browser in a later pass.";
        status.className = "status status-ok";
      }
    });
  }
})();
