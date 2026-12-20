(function () {
  var src = window.ADMAVEN_POPUNDER_SRC || "";
  if (!src) return;
  var s = document.createElement("script");
  s.src = src;
  s.async = true;
  s.referrerPolicy = "no-referrer-when-downgrade";
  document.head.appendChild(s);
})();
