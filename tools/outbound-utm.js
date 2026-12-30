"use strict";
// Adds UTM parameters to outbound organiser and ticket links when the site is built.
// Event data, JSON-LD, llms.txt, sharing and analytics code are left as they are.
// To switch off: set UTM_ENABLED to false and run  node tools/build-static.js
const UTM_ENABLED = true;

// Hosts where tagging broke the page or changed its redirect. Includes subdomains.
const UTM_DENYLIST = [
  // The tagged organiser homepage skips the language redirect and shows Dutch instead of English.
  "orchid-house.nl"
];

const EXCLUDED_HOSTS = {
  internal: ["amsterdampopups.com"],
  // Social platforms give organisers no UTM attribution, and extra parameters can affect app links.
  social: ["instagram.com", "facebook.com", "fb.com", "fb.me", "tiktok.com", "x.com", "twitter.com",
    "youtube.com", "youtu.be", "linkedin.com", "threads.net", "threads.com", "bsky.app",
    "pinterest.com", "pinterest.nl", "whatsapp.com", "wa.me", "t.me", "telegram.me", "linktr.ee"],
  government: ["amsterdam.nl", "overheid.nl", "rijksoverheid.nl", "politie.nl", "noord-holland.nl"],
  maps: ["maps.google.com", "maps.google.nl", "maps.apple.com", "openstreetmap.org", "goo.gl", "waze.com"],
  // News and directory sources, not the organisers themselves.
  info: ["iamsterdam.com", "oliebollengids.nl", "oliebollenkaart.nl", "at5.nl", "metronieuws.nl", "rodi.nl"]
};

// One self-contained function, used by the build and copied into pages that render links in the browser.
function makeTagger(config){
  return function tagUrl(url, campaign){
    if(typeof url !== "string" || !campaign) return url;
    if(!/^(?:https?:)?\/\/[^\/?#\s]/i.test(url)) return url;
    var parsed;
    try { parsed = new URL(url.indexOf("//") === 0 ? "https:" + url : url); } catch(e){ return url; }
    if(parsed.username || parsed.password) return url;
    var host = parsed.hostname.toLowerCase().replace(/\.$/, "");
    function on(domain){ return host === domain || host.slice(-(domain.length + 1)) === "." + domain; }
    var i, key;
    for(key in config.excluded){
      var list = config.excluded[key];
      for(i = 0; i < list.length; i++) if(on(list[i])) return url;
    }
    for(i = 0; i < config.denylist.length; i++) if(on(config.denylist[i])) return url;
    if(/\.(gov|gov\.[a-z]{2})$/.test(host)) return url;
    if(/(^|\.)google\.[a-z.]+$/.test(host) && /^\/maps(\/|$)/i.test(parsed.pathname)) return url;
    // Direct files do not run organiser analytics, and added parameters can break signed links.
    if(/\.(pdf|docx?|xlsx?|pptx?|zip|ics|jpe?g|png|gif|webp|mp3|mp4)$/i.test(parsed.pathname)) return url;

    var hashAt = url.indexOf("#");
    var base = hashAt === -1 ? url : url.slice(0, hashAt);
    var fragment = hashAt === -1 ? "" : url.slice(hashAt);
    var qAt = base.indexOf("?");
    var query = qAt === -1 ? "" : base.slice(qAt + 1);
    var parts = query.split(/[&;]/);
    for(i = 0; i < parts.length; i++){
      var name = parts[i].split("=")[0];
      try { name = decodeURIComponent(name.replace(/\+/g, " ")); } catch(e){}
      name = name.toLowerCase();
      if(name.indexOf("utm_") === 0) return url;
      if(["signature", "sig", "hmac", "x-amz-signature", "x-goog-signature"].indexOf(name) !== -1) return url;
    }
    var sep = "?";
    if(qAt !== -1) sep = (query === "" || /[&;]$/.test(query)) ? "" : "&";
    return base + sep + "utm_source=amsterdampopups&utm_medium=referral&utm_campaign=" + encodeURIComponent(campaign) + fragment;
  };
}

const CONFIG = {excluded:EXCLUDED_HOSTS, denylist:UTM_DENYLIST};
const tagUrl = makeTagger(CONFIG);

function decode(s){
  return String(s).replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[0-9a-f]+);?/gi, function(entity){
    var e = entity.toLowerCase().replace(/;$/, "");
    var named = {"&amp":"&", "&quot":"\"", "&apos":"'", "&lt":"<", "&gt":">"};
    if(named[e]) return named[e];
    var n = e.indexOf("&#x") === 0 ? parseInt(e.slice(3), 16) : parseInt(e.slice(2), 10);
    return Number.isFinite(n) && n <= 0x10ffff ? String.fromCodePoint(n) : entity;
  });
}

const START = "<!-- build-static:outbound-utm:start -->";
const END = "<!-- build-static:outbound-utm:end -->";

function browser(makeTagger, config, campaign, home){
  var tagUrl = makeTagger(config);
  function update(a, attr, name){
    var before = a.getAttribute(attr);
    if(before === null) return;
    var after = tagUrl(before, name);
    if(after !== before) a.setAttribute(attr, after);
  }
  function one(el){
    if(!el || el.nodeType !== 1) return;
    if(el.matches(".pop-item[data-href]")){ update(el, "data-href", campaign); return; }
    if(!el.matches("a[href]")) return;
    var allowed = false;
    if(home){
      allowed = !!el.closest("article.card .event-share-row > a.more") || !!el.closest(".pop-item");
    } else {
      if(el.closest(".top5-social, figure, nav, footer, header")) return;
      allowed = !!el.closest("article .event-share-row, .top5-links, .also-week-card, .pop-item, #list article dd, ul.oliebollen-list, ul.oliebollen-bakeries");
      if(campaign === "oliebollen" && el.closest(".leaflet-popup")) allowed = true;
    }
    if(allowed) update(el, "href", el.closest("#archive") ? "archive" : campaign);
  }
  function scan(root){
    if(!root) return;
    if(root.nodeType === 1) one(root);
    if(root.querySelectorAll){
      var nodes = root.querySelectorAll("a[href], .pop-item[data-href]");
      for(var i = 0; i < nodes.length; i++) one(nodes[i]);
    }
  }
  new MutationObserver(function(records){
    for(var i = 0; i < records.length; i++){
      var r = records[i];
      if(r.type === "attributes") one(r.target);
      else for(var j = 0; j < r.addedNodes.length; j++) scan(r.addedNodes[j]);
    }
  }).observe(document, {childList:true, subtree:true, attributes:true, attributeFilter:["href", "data-href"]});
  ["click", "auxclick", "contextmenu", "pointerdown", "focusin"].forEach(function(type){
    window.addEventListener(type, function(ev){
      var t = ev.target;
      if(!t) return;
      if(t.nodeType !== 1) t = t.parentElement;
      if(!t || !t.closest) return;
      one(t.closest("a[href]"));
      one(t.closest(".pop-item[data-href]"));
    }, true);
  });
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", function(){ scan(document); });
  else scan(document);
}

function attrsOf(tag){
  const attrs = {};
  const re = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/g;
  let m;
  const body = tag.replace(/^<\/?[^\s>\/]+/, "");
  while((m = re.exec(body))){
    attrs[m[1].toLowerCase()] = decode(m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : "");
  }
  return attrs;
}

function eligible(stack, home){
  if(stack.some(n => n.classes.includes("top5-social") || ["figure","nav","footer","header"].includes(n.tag))) return false;
  const hasClass = (...cs) => stack.some(n => n.classes.some(c => cs.includes(c)));
  if(home) return stack.some(n => n.tag === "article" && n.classes.includes("card")) && hasClass("event-share-row");
  if(hasClass("also-week-card", "top5-links", "pop-item", "oliebollen-list", "oliebollen-bakeries")) return true;
  if(stack.some(n => n.tag === "article")){
    if(hasClass("event-share-row")) return true;
    if(stack.some(n => n.id === "list") && stack.some(n => n.tag === "dd")) return true;
  }
  return false;
}

const VOID = new Set(["area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"]);

function tagStatic(src, campaign, home){
  const stack = [];
  // Skip comments and raw-text elements entirely: their contents are code or data, not page links.
  const re = /<!--[\s\S]*?-->|<(script|style|textarea|title)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/?([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
  return src.replace(re, function(token, raw, tag){
    if(!tag || token.startsWith("<!--")) return token;
    const name = tag.toLowerCase();
    if(token.startsWith("</")){
      for(let i = stack.length - 1; i >= 0; i--){
        if(stack[i].tag === name){ stack.length = i; break; }
      }
      return token;
    }
    let out = token;
    if(name === "a" && eligible(stack, home)){
      out = token.replace(/(\s)([^\s"'<>\/=]+)(\s*=\s*)(?:"([^"]*)"|'([^']*)')/g, function(all, ws, attr, eq, dq, sq){
        if(attr.toLowerCase() !== "href") return all;
        const value = dq !== undefined ? dq : sq;
        const before = decode(value);
        const after = tagUrl(before, campaign);
        if(after === before) return all;
        const quote = dq !== undefined ? '"' : "'";
        const hash = before.indexOf("#");
        const rawHash = value.indexOf("#");
        const splitAt = hash === -1 ? before.length : hash;
        const added = after.slice(splitAt, after.length - (before.length - splitAt)).replace(/&/g, "&amp;");
        let result = null;
        if(hash === -1) result = value + added;
        else if(rawHash !== -1) result = value.slice(0, rawHash) + added + value.slice(rawHash);
        if(result === null || decode(result) !== after){
          result = after.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
        }
        return ws + attr + eq + quote + result + quote;
      });
    }
    if(!VOID.has(name) && !/\/\s*>$/.test(token)){
      const attrs = attrsOf(token);
      stack.push({tag:name, id:attrs.id || "", classes:(attrs.class || "").split(/\s+/).filter(Boolean)});
    }
    return out;
  });
}

const FIXED = {
  "index.html":"this-week",
  "this-week.html":"this-week",
  "about/index.html":null,
  "privacy.html":null
};

function apply(src, rel, categoryPages){
  rel = rel.split("\\").join("/");
  let out = src;
  const a = out.indexOf(START), b = out.indexOf(END);
  if(a !== -1 || b !== -1){
    if(a === -1 || b < a) throw new Error("Invalid outbound-utm markers in " + rel);
    let end = b + END.length;
    if(out[end] === "\n") end++;
    out = out.slice(0, a) + out.slice(end);
  }
  if(!UTM_ENABLED) return out;

  // Dutch pages use the English twin's campaign, taken from the page's own hreflang link.
  let english = rel;
  const alt = /<link\b[^>]*\bhreflang="en"[^>]*>/i.exec(out);
  if(rel.startsWith("nl/") && alt){
    const href = attrsOf(alt[0]).href;
    if(href){
      try {
        english = new URL(href).pathname.replace(/^\//, "");
        if(!english || english.endsWith("/")) english += "index.html";
      } catch(e){}
    }
  }
  let campaign = null;
  if(Object.prototype.hasOwnProperty.call(FIXED, english)) campaign = FIXED[english];
  else if(/^[a-z0-9-]+\/index\.html$/.test(english)){
    const slug = english.split("/")[0];
    campaign = (categoryPages || []).includes(slug) ? "this-week" : slug;
  }
  if(!campaign) return out;

  const home = rel === "index.html" || rel === "nl/index.html";
  out = tagStatic(out, campaign, home);
  // These pages draw some or all of their event links in the browser.
  const dynamic = home || out.includes('id="top5-picks"') || out.includes("function initSeasonMap") || out.includes('id="map-stands"');
  if(dynamic){
    const at = out.indexOf("</head>");
    if(at === -1) throw new Error("Missing </head> in " + rel);
    const call = "(" + browser.toString() + ")(" + makeTagger.toString() + ", " +
      JSON.stringify(CONFIG).replace(/</g, "\\u003c") + ", " + JSON.stringify(campaign) + ", " + home + ");";
    out = out.slice(0, at) + START + "\n<script>\n" + call + "\n<\/script>\n" + END + "\n" + out.slice(at);
  }
  return out;
}

module.exports = {apply, tagUrl, UTM_ENABLED};
