(function () {
  var input = document.getElementById("text");
  var wordsEl = document.getElementById("words");
  var charsEl = document.getElementById("chars");
  var charsNoEl = document.getElementById("charsNo");
  var sentencesEl = document.getElementById("sentences");
  var parasEl = document.getElementById("paragraphs");
  var readingEl = document.getElementById("reading");
  var copyBtn = document.getElementById("copy");
  var clearBtn = document.getElementById("clear");

  function count() {
    var text = input.value;
    var trimmed = text.trim();
    var words = trimmed ? trimmed.split(/\s+/).length : 0;
    var chars = text.length;
    var charsNo = text.replace(/\s/g, "").length;
    var sentences = trimmed ? (trimmed.match(/[.!?]+(\s|$)/g) || []).length || 1 : 0;
    var paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter(Boolean).length : 0;
    var minutes = words / 200;
    wordsEl.textContent = String(words);
    charsEl.textContent = String(chars);
    charsNoEl.textContent = String(charsNo);
    sentencesEl.textContent = String(sentences);
    parasEl.textContent = String(paragraphs);
    readingEl.textContent = minutes < 1 && words > 0 ? "< 1 min" : Math.ceil(minutes) + " min";
  }

  var timer;
  input.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(count, 80);
  });

  copyBtn.addEventListener("click", function () {
    if (!input.value) return;
    if (!navigator.clipboard || !navigator.clipboard.writeText) return;
    navigator.clipboard.writeText(input.value).then(function () {
      copyBtn.textContent = "Copied";
      setTimeout(function () {
        copyBtn.textContent = "Copy text";
      }, 1400);
    }).catch(function () {});
  });

  clearBtn.addEventListener("click", function () {
    input.value = "";
    count();
    input.focus();
  });

  count();
})();
