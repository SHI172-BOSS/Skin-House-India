/* Careers page: resume upload form posted to Netlify Forms (careers-application). */
(function () {
  var form = document.querySelector("[data-careers-form]");
  if (!form) return;
  var MAX = 5 * 1024 * 1024;
  var OK_EXT = /\.(pdf|docx?)$/i;
  var file = form.querySelector("[data-resume]");
  var drop = form.querySelector("[data-file-drop]");
  var nameEl = form.querySelector("[data-file-name]");
  var status = form.querySelector("[data-careers-status]");
  var submitLabel = form.querySelector("[data-careers-submit]");
  var success = document.querySelector("[data-careers-success]");
  var emptyText = nameEl.textContent;

  function setStatus(msg, state) {
    status.textContent = msg || "";
    if (state) status.setAttribute("data-state", state); else status.removeAttribute("data-state");
  }
  function fileError() {
    var f = file.files && file.files[0];
    if (!f) return "Please attach your resume.";
    if (!OK_EXT.test(f.name)) return "Please attach a PDF or Word (.doc, .docx) file.";
    if (f.size > MAX) return "Your resume is larger than 5 MB. Please attach a smaller file.";
    return "";
  }
  function showFile() {
    var f = file.files && file.files[0];
    nameEl.textContent = f ? f.name + " (" + Math.max(1, Math.round(f.size / 1024)) + " KB)" : emptyText;
    drop.classList.toggle("has-file", !!f);
    var err = f ? fileError() : "";
    drop.setAttribute("aria-invalid", err ? "true" : "false");
    setStatus(err, err ? "error" : null);
  }
  file.addEventListener("change", showFile);
  ["dragenter", "dragover"].forEach(function (t) { drop.addEventListener(t, function () { drop.classList.add("is-over"); }); });
  ["dragleave", "drop"].forEach(function (t) { drop.addEventListener(t, function () { drop.classList.remove("is-over"); }); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var bad = Array.prototype.find.call(form.querySelectorAll("input[required]:not([type=file]), select[required]"), function (el) { return !el.checkValidity(); });
    if (bad) { setStatus("Please fill in the highlighted details.", "error"); bad.focus(); if (bad.reportValidity) bad.reportValidity(); return; }
    var err = fileError();
    if (err) { setStatus(err, "error"); drop.setAttribute("aria-invalid", "true"); file.focus(); return; }

    var btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    submitLabel.textContent = "Sending…";
    setStatus("Uploading your resume…");
    fetch(form.getAttribute("action") || "/", { method: "POST", body: new FormData(form) })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); })
      .then(function () {
        form.hidden = true;
        success.hidden = false;
        requestAnimationFrame(function () { success.classList.add("is-shown"); });
        var t = success.querySelector("[data-careers-success-title]");
        if (t) t.focus({ preventScroll: true });
      })
      .catch(function () {
        btn.disabled = false;
        submitLabel.textContent = "Send application";
        setStatus("Sorry, that didn't go through. Please try again, or email your resume to info@skinhouseindia.com.", "error");
      });
  });
})();
