(function (root) {
  function formatBytes(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + " B";
    if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
    return (n / 1048576).toFixed(1) + " MB";
  }

  function extOf(name) {
    var i = String(name || "").lastIndexOf(".");
    return i === -1 ? "" : String(name).slice(i).toLowerCase();
  }

  function isAllowedFile(file, opts) {
    opts = opts || {};
    var ext = extOf(file && file.name);
    var type = String((file && file.type) || "").toLowerCase();
    var exts = opts.acceptExt || [];
    var mimes = opts.acceptMime || [];
    if (exts.indexOf(ext) !== -1) return true;
    if (ext) return false;
    if (type && mimes.indexOf(type) !== -1) return true;
    return false;
  }

  function setStatus(el, message, kind) {
    if (!el) return;
    el.textContent = message || "";
    el.className = "status" + (kind && kind !== "idle" ? " status-" + kind : "");
  }

  function setBusy(button, busy) {
    if (!button) return;
    button.disabled = !!busy;
    if (busy) button.setAttribute("aria-busy", "true");
    else button.removeAttribute("aria-busy");
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function bindDropZone(panel, onFiles) {
    if (!panel || !onFiles) return;
    panel.classList.add("drop-target");
    ["dragenter", "dragover"].forEach(function (ev) {
      panel.addEventListener(ev, function (e) {
        e.preventDefault();
        panel.classList.add("is-dragover");
      });
    });
    panel.addEventListener("dragleave", function (e) {
      if (!panel.contains(e.relatedTarget)) panel.classList.remove("is-dragover");
    });
    panel.addEventListener("drop", function (e) {
      e.preventDefault();
      panel.classList.remove("is-dragover");
      if (e.dataTransfer && e.dataTransfer.files) onFiles(e.dataTransfer.files);
    });
  }

  function createFileList(opts) {
    var files = [];
    var holder = opts.holder;

    function render() {
      holder.innerHTML = "";
      files.forEach(function (item, index) {
        var row = document.createElement("div");
        row.className = "file-row" + (item.error ? " is-error" : "");
        var meta = document.createElement("div");
        meta.className = "file-meta";
        meta.textContent = item.file.name + " (" + formatBytes(item.file.size) + ")";
        var actions = document.createElement("div");
        actions.className = "file-actions";
        if (opts.multiple) {
          var up = document.createElement("button");
          up.type = "button";
          up.className = "btn btn-ghost";
          up.textContent = "Up";
          up.disabled = index === 0;
          up.addEventListener("click", function () { move(index, -1); });
          var down = document.createElement("button");
          down.type = "button";
          down.className = "btn btn-ghost";
          down.textContent = "Down";
          down.disabled = index === files.length - 1;
          down.addEventListener("click", function () { move(index, 1); });
          actions.appendChild(up);
          actions.appendChild(down);
        }
        var rm = document.createElement("button");
        rm.type = "button";
        rm.className = "btn btn-ghost";
        rm.textContent = "Remove";
        rm.addEventListener("click", function () {
          files.splice(index, 1);
          render();
          opts.onChange(files.map(function (x) { return x.file; }));
        });
        actions.appendChild(rm);
        row.appendChild(meta);
        row.appendChild(actions);
        holder.appendChild(row);
      });
    }

    function move(index, delta) {
      var next = index + delta;
      if (next < 0 || next >= files.length) return;
      var tmp = files[index];
      files[index] = files[next];
      files[next] = tmp;
      render();
      opts.onChange(files.map(function (x) { return x.file; }));
    }

    return {
      addFiles: function (list) {
        var arr = Array.prototype.slice.call(list || []);
        var rejected = [];
        arr.forEach(function (file) {
          if (!isAllowedFile(file, opts)) {
            rejected.push(file.name);
            return;
          }
          if (!opts.multiple) files = [];
          files.push({ file: file, error: false });
        });
        render();
        opts.onChange(files.map(function (x) { return x.file; }));
        if (opts.onReject) {
          rejected.forEach(function (name) { opts.onReject(name); });
        }
      },
      getFiles: function () { return files.map(function (x) { return x.file; }); },
      clear: function () { files = []; render(); opts.onChange([]); },
      setError: function (name) {
        files.forEach(function (item) {
          if (item.file.name === name) item.error = true;
        });
        render();
      }
    };
  }

  root.QTToolUI = {
    formatBytes: formatBytes,
    isAllowedFile: isAllowedFile,
    setStatus: setStatus,
    setBusy: setBusy,
    downloadBlob: downloadBlob,
    bindDropZone: bindDropZone,
    createFileList: createFileList
  };
})(typeof window !== "undefined" ? window : globalThis);
