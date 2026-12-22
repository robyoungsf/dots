/* Site-wide announcement banner — a full-width strip above everything else,
 * for movie nights, holiday hours and the like. It rotates through the live
 * messages in BANNERS, one every ROTATE_MS.
 *
 * Usage: as the very first thing in <body>, before the nav mount:
 *
 *   <script src="banner.js"></script>       (root pages)
 *   <script src="../banner.js"></script>    (pages one folder down)
 *
 * It runs where it sits rather than on DOMContentLoaded, so the strip is in
 * place before the first paint and the page never jumps down to make room.
 *
 * To change it, edit BANNERS below. Each entry takes itself down at `until`
 * (Chicago time), so a stale notice can't linger if nobody remembers to remove
 * it. An entry with `href` links the strip to that page (relative to the site
 * root) and shows a chevron. An empty BANNERS hides the strip.
 *
 * The strip is sticky, so it stays pinned to the top of the screen. The nav,
 * wordmark and scrim are position: fixed and can't be pushed down by it the
 * way the page content is, so this publishes the strip's height as --banner-h
 * and styles.css adds it to --nav-top, keeping the band just under the strip.
 */
(function () {
  var BANNERS = [
    {
      text: "Movie night at Roscoe: When Harry Met Sally, Thursday, January 14 at\u00a06p",
      until: "2027-01-15T00:00:00-06:00",
      href: "movienight/",
    },
    // Holiday hours go here, in the same shape.
  ];
  var ROTATE_MS = 6000;

  var now = Date.now();
  var live = BANNERS.filter(function (b) {
    return b.text && (!b.until || now < new Date(b.until).getTime());
  });
  if (!live.length) return;

  var script = document.currentScript;
  if (!script || !script.parentNode) return;
  /* Where the site root is, so an href like "movienight/" resolves from any
     page this script sits on. Inline copies have no src; they assume the root. */
  var base = (script.getAttribute("src") || "banner.js").replace(/banner\.js$/, "");

  var strip = document.createElement("div");
  strip.className = "site-banner";
  strip.setAttribute("role", "region");
  strip.setAttribute("aria-label", "Announcement");
  var p = document.createElement("p");
  strip.appendChild(p);
  script.parentNode.insertBefore(strip, script);

  var docEl = document.documentElement;
  function publish() {
    docEl.style.setProperty("--banner-h", strip.offsetHeight + "px");
  }

  function chevron() {
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 10 10");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "site-banner-chev");
    var path = document.createElementNS(NS, "path");
    path.setAttribute("d", "M3.5 1.5 7.5 5 3.5 8.5");
    svg.appendChild(path);
    return svg;
  }

  function show(b) {
    p.textContent = "";
    if (b.href) {
      var a = document.createElement("a");
      a.href = base + b.href;
      a.textContent = b.text;
      a.appendChild(chevron());
      p.appendChild(a);
    } else {
      p.textContent = b.text;
    }
    publish();
  }

  var i = 0;
  show(live[0]);
  if (live.length > 1) {
    setInterval(function () {
      i = (i + 1) % live.length;
      show(live[i]);
    }, ROTATE_MS);
  }

  /* The text can wrap to two lines on a narrow phone, and web fonts arriving
     late can change the line height, so re-measure rather than trusting the
     first reading. */
  window.addEventListener("resize", publish);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(publish);
})();
