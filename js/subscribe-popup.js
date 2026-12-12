/* Newsletter pop-up — signups go to the Kit form "Newsletter site" (id 10215243).
   When it shows:
   - Computer: when the mouse heads for the top of the window to leave (exit intent).
   - Phone: after scrolling past half the page and at least 15 seconds on it
     (on the Build Lab page: past 75%, so it stays out of the way of "Claim your spot").
   - Never more than once every 7 days per visitor, never again after they sign up,
     never on the checkout redirect page. */
(function () {
  var KIT_FORM_ID = "10215243";
  var KIT_ACTION = "https://app.kit.com/forms/" + KIT_FORM_ID + "/subscriptions";
  var SNOOZE_DAYS = 7;
  var KEY_SEEN = "mdw_popup_seen", KEY_DONE = "mdw_popup_subscribed";

  if (/^\/go\//.test(location.pathname)) return;
  var FORCE = /[?&]subscribe\b/.test(location.search);

  function get(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k,v){ try { localStorage.setItem(k, v); } catch (e) {} }
  if (!FORCE && get(KEY_DONE)) return;
  var seen = +get(KEY_SEEN) || 0;
  if (!FORCE && Date.now() - seen < SNOOZE_DAYS * 864e5) return;

  var css = ''
  + '.mdw-pop-backdrop{position:fixed;inset:0;z-index:1000;background:rgba(15,24,35,.62);display:flex;align-items:center;justify-content:center;padding:16px;opacity:0;transition:opacity .25s ease}'
  + '.mdw-pop-backdrop.open{opacity:1}'
  + '.mdw-pop{position:relative;width:100%;max-width:440px;background:#1B2A3B;color:#D6E2EE;border-radius:12px;padding:36px 32px 28px;box-shadow:0 30px 60px -20px rgba(0,0,0,.55);font-family:"DM Sans",system-ui,-apple-system,sans-serif;transform:translateY(12px);transition:transform .25s ease}'
  + '.mdw-pop-backdrop.open .mdw-pop{transform:none}'
  + '.mdw-pop *{box-sizing:border-box}'
  + '.mdw-pop .eyebrow{margin:0 0 12px;font-family:"IBM Plex Mono",ui-monospace,monospace;font-size:11px;letter-spacing:.14em;color:#7F95AB}'
  + '.mdw-pop h2{margin:0;font-size:30px;line-height:1.1;font-weight:700;letter-spacing:-.02em;color:#fff}'
  + '.mdw-pop h2 em{font-style:italic;color:#8CC4EA}'
  + '.mdw-pop p.body{margin:12px 0 22px;font-size:16px;line-height:1.55;color:#D6E2EE}'
  + '.mdw-pop form{display:flex;flex-direction:column;gap:10px}'
  + '.mdw-pop label.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}'
  + '.mdw-pop input[type=email]{width:100%;min-height:48px;padding:0 14px;border-radius:6px;border:1.5px solid transparent;background:#fff;color:#1B2A3B;font:inherit;font-size:16px}'
  + '.mdw-pop input[type=email]:focus{outline:none;border-color:#8CC4EA}'
  + '.mdw-pop button.go{min-height:48px;border:0;border-radius:6px;background:#4A8FC2;color:#fff;font:inherit;font-weight:700;font-size:16px;cursor:pointer}'
  + '.mdw-pop button.go:hover{background:#3A7BAD}'
  + '.mdw-pop button.go:disabled{opacity:.7;cursor:default}'
  + '.mdw-pop .fine{margin:12px 0 0;font-size:12px;color:#7F95AB}'
  + '.mdw-pop .err{margin:0;font-size:13px;color:#F3B2A0;min-height:0}'
  + '.mdw-pop .err:empty{display:none}'
  + '.mdw-pop .x{position:absolute;top:10px;right:10px;width:40px;height:40px;border:0;background:transparent;color:#7F95AB;font-size:24px;line-height:1;cursor:pointer;border-radius:6px}'
  + '.mdw-pop .x:hover{color:#fff}'
  + '.mdw-pop .x:focus-visible,.mdw-pop button.go:focus-visible{outline:2px solid #8CC4EA;outline-offset:2px}'
  + '.mdw-pop .done h2{font-size:26px}'
  + '@media(max-width:480px){.mdw-pop{padding:32px 22px 22px}.mdw-pop h2{font-size:26px}}'
  + '@media(prefers-reduced-motion:reduce){.mdw-pop-backdrop,.mdw-pop{transition:none}}';

  var shown = false, lastFocus = null, wrap;

  function build() {
    if (!document.querySelector('link[href*="DM+Sans"]')) {
      var fl = document.createElement("link"); fl.rel = "stylesheet";
      fl.href = "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,700;1,9..40,700&family=IBM+Plex+Mono:wght@400&display=swap";
      document.head.appendChild(fl);
    }
    var style = document.createElement("style"); style.textContent = css; document.head.appendChild(style);
    wrap = document.createElement("div");
    wrap.className = "mdw-pop-backdrop";
    wrap.innerHTML = ''
      + '<div class="mdw-pop" role="dialog" aria-modal="true" aria-labelledby="mdw-pop-title">'
      +   '<button class="x" type="button" aria-label="Close">&times;</button>'
      +   '<div class="ask">'
      +     '<p class="eyebrow">NEWSLETTER</p>'
      +     '<h2 id="mdw-pop-title">From zero to revenue, <em>in your inbox.</em></h2>'
      +     '<p class="body">Notes on building, launching, and making money from your ideas.</p>'
      +     '<form novalidate>'
      +       '<label class="sr" for="mdw-pop-email">Email address</label>'
      +       '<input id="mdw-pop-email" type="email" name="email_address" placeholder="Your email" autocomplete="email" required>'
      +       '<p class="err" role="alert"></p>'
      +       '<button class="go" type="submit">I’m in →</button>'
      +     '</form>'
      +     '<p class="fine">One email at a time. Unsubscribe anytime.</p>'
      +   '</div>'
      +   '<div class="done" hidden>'
      +     '<h2>You’re in.</h2>'
      +     '<p class="body" style="margin-bottom:0">Check your inbox to confirm.</p>'
      +   '</div>'
      + '</div>';
    document.body.appendChild(wrap);

    wrap.addEventListener("click", function (e) { if (e.target === wrap) close(); });
    wrap.querySelector(".x").addEventListener("click", close);
    document.addEventListener("keydown", function (e) {
      if (!shown) return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") {                       // keep keyboard focus inside the pop-up
        var f = wrap.querySelectorAll("button:not([hidden]),input");
        var vis = Array.prototype.filter.call(f, function (el) { return el.offsetParent !== null; });
        var first = vis[0], last = vis[vis.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    var form = wrap.querySelector("form"), input = form.querySelector("input"), err = form.querySelector(".err"), btn = form.querySelector("button");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err.textContent = "Please enter a valid email."; input.focus(); return; }
      err.textContent = ""; btn.disabled = true; btn.textContent = "Sending\u2026";
      // Post to Kit through a hidden frame: a normal form post, so it works on any browser
      // without cross-site rules getting in the way.
      var frame = document.getElementById("mdw-kit-frame");
      if (!frame) { frame = document.createElement("iframe"); frame.name = frame.id = "mdw-kit-frame"; frame.title = "Newsletter signup"; frame.hidden = true; document.body.appendChild(frame); }
      var post = document.createElement("form");
      post.action = KIT_ACTION; post.method = "post"; post.target = "mdw-kit-frame"; post.hidden = true;
      var f = document.createElement("input"); f.type = "hidden"; f.name = "email_address"; f.value = email; post.appendChild(f);
      document.body.appendChild(post); post.submit(); post.remove();
      setTimeout(success, 600);
    });
  }

  function success() {
    set(KEY_DONE, "1");
    wrap.querySelector(".ask").hidden = true;
    wrap.querySelector(".done").hidden = false;
    if (window.va) window.va("event", { name: "Newsletter signup" });
    setTimeout(close, 3500);
  }

  function open() {
    if (shown) return;
    shown = true; set(KEY_SEEN, String(Date.now()));
    if (!wrap) build();
    lastFocus = document.activeElement;
    wrap.style.display = "flex";
    requestAnimationFrame(function () { wrap.classList.add("open"); });
    setTimeout(function () { var i = wrap.querySelector("input"); if (i) i.focus(); }, 60);
    cleanup();
  }
  function close() {
    if (!wrap) return;
    wrap.classList.remove("open");
    setTimeout(function () { wrap.style.display = "none"; }, 250);
    shown = false;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  // ---- triggers ----
  var isBuildLab = /^\/build-lab/.test(location.pathname);
  var start = Date.now();
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function onLeave(e) { if (!e.relatedTarget && e.clientY <= 0) open(); }
  function onScroll() {
    var doc = document.documentElement;
    var depth = (window.scrollY + window.innerHeight) / Math.max(doc.scrollHeight, 1);
    if (depth >= (isBuildLab ? 0.75 : 0.5) && Date.now() - start >= 15000) open();
  }
  function cleanup() {
    document.removeEventListener("mouseout", onLeave);
    window.removeEventListener("scroll", onScroll);
  }
  if (finePointer) document.addEventListener("mouseout", onLeave);
  else window.addEventListener("scroll", onScroll, { passive: true });

  // Let a link like /?subscribe open it on purpose (handy for testing or a "Subscribe" link).
  if (FORCE) setTimeout(open, 300);
})();
