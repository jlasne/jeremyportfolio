/* A browser can translate any page, and a translated word is often longer. A text marked
   data-fit="<selector>" stays inside its closest <selector>: its letters get smaller until it fits.
   --share, set in CSS, is the part of that width it may take (1 = all of it). Texts that fit, like the
   English ones, are not touched, nor names (translate="no"). scripts/translate-check.cjs tests every page. */
(function () {
  var all = [], late = 0;
  function over(e, box) {
    var r = document.createRange(), s = getComputedStyle(box), b = box.getBoundingClientRect(), left = b.left + parseFloat(s.paddingLeft) + parseFloat(s.borderLeftWidth), right = b.right - parseFloat(s.paddingRight) - parseFloat(s.borderRightWidth);
    r.selectNodeContents(e); return r.getBoundingClientRect().width > (right - left) * (parseFloat(getComputedStyle(e).getPropertyValue("--share")) || 1) + 1.5;
  }
  function fit(e) {
    var box = e.closest(e.getAttribute("data-fit")); e.style.fontSize = ""; if (!box || e.translate === false || !e.getClientRects().length) return;
    for (var full = parseFloat(getComputedStyle(e).fontSize), k = 1; k > .3 && over(e, box); k -= .03) e.style.fontSize = full * (k - .03) + "px";
  }
  function run() { late = 0; all.forEach(fit); }
  function soon() { if (!late) late = requestAnimationFrame(run); }
  document.querySelectorAll("[data-fit]").forEach(function (e) { all.push(e); new MutationObserver(soon).observe(e, { childList: true, characterData: true, subtree: true }); });
  run(); addEventListener("resize", soon); if (document.fonts) { document.fonts.ready.then(soon); document.fonts.addEventListener("loadingdone", soon); }
})();
