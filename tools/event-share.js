"use strict";
// First-party event sharing. No third-party widgets, cookies or external requests.
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const icon = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V3m-4 4 4-4 4 4"/><path d="M8 10H5v10h14V10h-3"/></svg>';

function button({id, title, text, anchor, path}, L){
  const nl = L === "nl";
  return '<button type="button" class="event-share" data-share-id="' + esc(id) + '"' +
    ' data-share-title="' + esc(title) + '" data-share-text="' + esc(text) + '"' +
    ' data-share-anchor="' + esc(anchor || ("e-" + id)) + '"' +
    (path ? ' data-share-path="' + esc(path) + '"' : '') +
    ' aria-label="' + esc(nl ? title + " delen" : "Share " + title) + '">' +
    icon + '<span>' + (nl ? "Delen" : "Share") + '</span></button>';
}

function eventButton(e, title, L, path){
  const text = [e.when && e.when[L], e.addr && e.addr[L]].filter(Boolean).join(" · ");
  return button({id:e.id, title, text, path}, L);
}

const CSS = `<style>
.event-share-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 12px;margin:6px 0 0}
.event-share-row>.event-share:only-child{margin-left:auto}
.event-share-row .more{margin-top:0}
button.event-share{appearance:none;position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:44px;min-height:44px;max-width:100%;padding:6px 13px;margin:0;border:1px solid var(--line);border-radius:999px;background:transparent;color:var(--muted);font:500 13px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;cursor:pointer;touch-action:manipulation}
button.event-share:hover{color:var(--ink);border-color:var(--card-hover);background:var(--card)}
button.event-share:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.event-share-row > a:first-child{flex:1 1 0;min-width:0}
button.event-share{flex:none}
.also-week-card .event-share-row{justify-content:flex-end;margin-top:8px}
[id^="e-"],[id^="stand-"],[id^="bakery-"],[id^="also-e-"]{scroll-margin-top:72px}
.event-share-status{position:fixed;left:50%;bottom:calc(76px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:3000;pointer-events:none;width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;font:600 14px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;text-align:center}
.event-share-status.is-visible{padding:11px 18px;border-radius:12px;background:#1A1A1A;color:#fff;border:1px solid #fff;box-shadow:0 4px 18px rgba(0,0,0,.22)}
.event-share-dialog{box-sizing:border-box;width:min(420px,calc(100vw - 32px));padding:20px;border:1px solid var(--line);border-radius:14px;background:var(--card);color:var(--ink);font:15px/1.5 system-ui,sans-serif}
.event-share-dialog::backdrop{background:rgba(0,0,0,.4)}
.event-share-dialog input{box-sizing:border-box;width:100%;min-height:44px;margin:10px 0;padding:8px;font:inherit;background:var(--card);color:var(--ink);border:1px solid var(--muted)}
.event-share-dialog button{min-width:44px;min-height:44px;padding:6px 16px;font:inherit;background:var(--card);color:var(--ink);border:1px solid var(--muted);border-radius:999px;cursor:pointer}
.event-share-dialog :focus-visible{outline:3px solid var(--ink);outline-offset:2px}
@media print{.event-share-row>.event-share,.event-share,.event-share-status{display:none!important}}
</style>
<noscript><style>button.event-share{display:none}</style></noscript>`;

const JS = `<script>
(function(){
  var SITE = "https://www.amsterdampopups.com";
  var status = document.createElement("div");
  status.id = "event-share-status";
  status.className = "event-share-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.setAttribute("aria-atomic", "true");
  document.body.appendChild(status);
  var timer, announceTimer, busy = false;
  function dutch(){ return (document.documentElement.lang || "en").slice(0, 2) === "nl"; }
  function announce(message){
    clearTimeout(timer);
    clearTimeout(announceTimer);
    status.textContent = "";
    status.classList.remove("is-visible");
    announceTimer = setTimeout(function(){
      status.textContent = message;
      var consent = document.getElementById("consent");
      var consentOpen = consent && consent.getClientRects().length;
      status.style.top = consentOpen ? "68px" : "";
      status.style.bottom = consentOpen ? "auto" : "";
      status.classList.add("is-visible");
      timer = setTimeout(function(){
        status.textContent = "";
        status.classList.remove("is-visible");
      }, 3500);
    }, 50);
  }
  function mobile(){
    var ua = navigator.userAgent || "";
    return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) ||
      !!(navigator.userAgentData && navigator.userAgentData.mobile) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }
  function linkFor(b){
    var path = b.getAttribute("data-share-path");
    if(path) return SITE + path;
    var base;
    if(b.hasAttribute("data-share-home")) base = SITE + (dutch() ? "/nl/" : "/");
    else {
      var canonical = document.querySelector('link[rel="canonical"]');
      base = canonical ? canonical.getAttribute("href") : SITE + location.pathname;
    }
    return base.split("#")[0] + "#" + encodeURIComponent(b.getAttribute("data-share-anchor"));
  }
  function track(b, method){
    try{
      if(typeof window.gtag !== "function") return;
      // Same consent gate as also_this_week_click.
      if(!window.apGALoaded || window["ga-disable-G-3QJJ6WFJVM"]) return;
      if(document.cookie.split("; ").indexOf("apu_consent=granted") === -1) return;
      window.gtag("event", "share_click", {
        event_id: b.getAttribute("data-share-id"),
        share_method: method,
        page_path: window.location.pathname
      });
    }catch(e){}
  }
  function legacyCopy(url){
    var previous = document.activeElement;
    var area = document.createElement("textarea");
    area.value = url;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    area.style.pointerEvents = "none";
    document.body.appendChild(area);
    var ok = false;
    try{
      area.focus({preventScroll:true});
      area.select();
      area.setSelectionRange(0, url.length);
      ok = document.execCommand("copy");
    }catch(e){}
    area.remove();
    if(previous && previous.focus) previous.focus({preventScroll:true});
    return ok;
  }
  function manualCopy(url, b){
    var old = document.getElementById("event-share-dialog");
    if(old) old.remove();
    var nl = dutch();
    var dialog = document.createElement("dialog");
    dialog.id = "event-share-dialog";
    dialog.className = "event-share-dialog";
    dialog.setAttribute("aria-labelledby", "event-share-dialog-label");
    var label = document.createElement("label");
    label.id = "event-share-dialog-label";
    label.htmlFor = "event-share-manual";
    label.textContent = nl ? "Kopiëren lukte niet. Kopieer deze link zelf:" : "Couldn't copy automatically. Copy this link:";
    var input = document.createElement("input");
    input.id = "event-share-manual";
    input.readOnly = true;
    input.value = url;
    var close = document.createElement("button");
    close.type = "button";
    close.textContent = nl ? "Sluiten" : "Close";
    dialog.appendChild(label);
    dialog.appendChild(input);
    dialog.appendChild(close);
    document.body.appendChild(dialog);
    function done(){
      dialog.remove();
      if(b.isConnected) b.focus({preventScroll:true});
    }
    close.addEventListener("click", function(){ dialog.close(); });
    dialog.addEventListener("close", done);
    if(typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    input.focus();
    input.select();
  }
  function copy(url, b){
    function fallback(){
      if(legacyCopy(url)) announce(dutch() ? "Link gekopieerd" : "Link copied");
      else manualCopy(url, b);
    }
    try{
      if(navigator.clipboard && typeof navigator.clipboard.writeText === "function"){
        navigator.clipboard.writeText(url).then(function(){
          announce(dutch() ? "Link gekopieerd" : "Link copied");
        }, fallback);
      }else fallback();
    }catch(e){ fallback(); }
  }
  // Capture so sharing never also opens the homepage card's map.
  document.addEventListener("click", function(ev){
    var t = ev.target;
    if(t && t.nodeType !== 1) t = t.parentElement;
    var b = t && t.closest ? t.closest("button.event-share") : null;
    if(!b) return;
    ev.stopPropagation();
    if(busy) return;
    var url = linkFor(b);
    var data = {
      title:b.getAttribute("data-share-title"),
      text:b.getAttribute("data-share-text"),
      url:url
    };
    var native = mobile() && typeof navigator.share === "function";
    try{
      if(native && typeof navigator.canShare === "function" && !navigator.canShare(data)) native = false;
    }catch(e){ native = false; }
    if(native){
      track(b, "native");
      busy = true;
      var result;
      try{ result = navigator.share(data); }
      catch(e){ result = Promise.reject(e); }
      Promise.resolve(result).then(function(){
        busy = false;
      }, function(err){
        busy = false;
        // Closing the phone's share menu is not a request to copy.
        if(err && err.name === "AbortError") return;
        copy(url, b);
      });
    }else{
      track(b, "copy");
      copy(url, b);
    }
  }, true);
})();
</script>`;

function setBlock(src, name, marker, content){
  var start = "<!-- build-static:" + name + ":start -->";
  var end = "<!-- build-static:" + name + ":end -->";
  var a = src.indexOf(start), b = src.indexOf(end);
  if(a !== -1 || b !== -1){
    if(a === -1 || b < a) throw new Error("Invalid " + name + " markers");
    var after = b + end.length;
    if(src[after] === "\n") after++;
    src = src.slice(0, a) + src.slice(after);
  }
  var at = src.lastIndexOf(marker);
  if(at === -1) throw new Error("Missing " + marker);
  return src.slice(0, at) + start + "\n" + content + "\n" + end + "\n" + src.slice(at);
}
function addAssets(src, home){
  if(!home && src.indexOf('class="event-share"') === -1) return src;
  src = setBlock(src, "event-share-css", "</head>", CSS);
  return setBlock(src, "event-share-js", "</body>", JS);
}

module.exports = {button, eventButton, icon, addAssets};
