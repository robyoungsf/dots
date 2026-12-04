/* Site-wide announcement banner — a full-width strip above everything else,
 * for holiday hours and the like.
 *
 * Usage: as the very first thing in <body>, before the nav mount:
 *
 *   <script src="banner.js"></script>       (root pages)
 *   <script src="../banner.js"></script>    (pages one folder down)
 *
 * It runs where it sits rather than on DOMContentLoaded, so the strip is in
 * place before the first paint and the page never jumps down to make room.
 *
 * To change it, edit BANNER below. `until` is when it takes itself down, in
 * Chicago time; past that it renders nothing, so a stale notice can't linger
 * if nobody remembers to remove it. Set BANNER to null to turn it off now.
 *
 * The strip is sticky, so it stays pinned to the top of the screen. The nav,
 * wordmark and scrim are position: fixed and can't be pushed down by it the
 * way the page content is, so this publishes the strip's height as --banner-h
 * and styles.css adds it to --nav-top, keeping the band just under the strip.
 */
(function () {
  var BANNER = {
    text: "Movie night at Roscoe: The Sting, Thursday, December 10 at\u00a06p",
    until: "2026-12-11T00:00:00-06:00",
    /* Optional: link the whole strip to a page. */
    href: "movienight/",
  };

  if (!BANNER || !BANNER.text) return;
  if (BANNER.until && Date.now() >= new Date(BANNER.until).getTime()) return;

  var script = document.currentScript;
  if (!script || !script.parentNode) return;

  var strip = document.createElement("div");
  strip.className = "site-banner";
  strip.setAttribute("role", "region");
  strip.setAttribute("aria-label", "Announcement");
  var p = document.createElement("p");
  if (BANNER.href) {
    var a = document.createElement("a");
    a.href = script.getAttribute("src").replace(/banner\.js$/, "") + BANNER.href;
    a.textContent = BANNER.text;
    /* A chevron after the text says "go there", in place of an underline. */
    var chev = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    chev.setAttribute("viewBox", "0 0 10 10");
    chev.setAttribute("aria-hidden", "true");
    chev.setAttribute("class", "site-banner-chev");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M3.5 1.5 7.5 5 3.5 8.5");
    chev.appendChild(path);
    a.appendChild(chev);
    p.appendChild(a);
  } else {
    p.textContent = BANNER.text;
  }
  strip.appendChild(p);
  script.parentNode.insertBefore(strip, script);

  var docEl = document.documentElement;
  function publish() {
    docEl.style.setProperty("--banner-h", strip.offsetHeight + "px");
  }
  publish();
  /* The text can wrap to two lines on a narrow phone, and web fonts arriving
     late can change the line height, so re-measure rather than trusting the
     first reading. */
  window.addEventListener("resize", publish);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(publish);
})();
