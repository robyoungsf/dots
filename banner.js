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
 * Two ways for the strip to do something when tapped:
 *   - `hours`: opens a dialog listing the schedule (rows of day and time).
 *   - `href`:  links the strip to a page.
 * Set one or the other, not both.
 *
 * The strip is sticky, so it stays pinned to the top of the screen. The nav,
 * wordmark and scrim are position: fixed and can't be pushed down by it the
 * way the page content is, so this publishes the strip's height as --banner-h
 * and styles.css adds it to --nav-top, keeping the band just under the strip.
 */
(function () {
  var BANNER = {
    text: "Check out our holiday hours",
    until: "2027-01-02T00:00:00-06:00",
    /* Shown in the dialog that the strip opens. `closed` marks a day the cafe
       is shut, so it can be picked out at a glance. */
    hours: {
      title: "Holiday hours",
      rows: [
        { day: "Christmas Eve", time: "Closed", closed: true },
        { day: "Christmas Day", time: "Closed", closed: true },
        { day: "Dec 26–27", time: "9a–5p" },
        { day: "New Year’s Eve", time: "9a–5p" },
        { day: "New Year’s Day", time: "9a–5p" },
      ],
    },
    /* Optional: link the whole strip to a page instead. */
    href: null,
  };

  if (!BANNER || !BANNER.text) return;
  if (BANNER.until && Date.now() >= new Date(BANNER.until).getTime()) return;

  var script = document.currentScript;
  if (!script || !script.parentNode) return;

  var svgNS = "http://www.w3.org/2000/svg";

  function chevron() {
    /* A chevron after the text says "go there" or "open", in place of an underline. */
    var chev = document.createElementNS(svgNS, "svg");
    chev.setAttribute("viewBox", "0 0 10 10");
    chev.setAttribute("aria-hidden", "true");
    chev.setAttribute("class", "site-banner-chev");
    var path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", "M3.5 1.5 7.5 5 3.5 8.5");
    chev.appendChild(path);
    return chev;
  }

  /* The hours dialog. Built here so any page that loads banner.js gets it
     without markup of its own. Closes on the × button, Esc, or a click on
     the dimmed backdrop (the click lands on the dialog itself, outside the
     panel). */
  function buildHoursDialog(hours) {
    var dialog = document.createElement("dialog");
    dialog.className = "site-hours-modal";
    dialog.setAttribute("aria-labelledby", "site-hours-title");

    var panel = document.createElement("div");
    panel.className = "site-hours-panel";

    var close = document.createElement("button");
    close.type = "button";
    close.className = "site-hours-close";
    close.setAttribute("aria-label", "Close");
    close.textContent = "×";
    close.addEventListener("click", function () { dialog.close(); });

    var title = document.createElement("h2");
    title.id = "site-hours-title";
    title.className = "site-hours-title";
    title.textContent = hours.title;

    var list = document.createElement("ul");
    list.className = "site-hours-list";
    hours.rows.forEach(function (row) {
      var li = document.createElement("li");
      var day = document.createElement("span");
      day.className = "site-hours-day";
      day.textContent = row.day;
      var time = document.createElement("span");
      time.className = "site-hours-time" + (row.closed ? " is-closed" : "");
      time.textContent = row.time;
      li.appendChild(day);
      li.appendChild(time);
      list.appendChild(li);
    });

    panel.appendChild(close);
    panel.appendChild(title);
    panel.appendChild(list);
    dialog.appendChild(panel);

    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });
    return dialog;
  }

  var strip = document.createElement("div");
  strip.className = "site-banner";
  strip.setAttribute("role", "region");
  strip.setAttribute("aria-label", "Announcement");
  var p = document.createElement("p");

  if (BANNER.hours) {
    var dialog = buildHoursDialog(BANNER.hours);
    document.body.appendChild(dialog);

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "site-banner-btn";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.textContent = BANNER.text;
    btn.appendChild(chevron());
    btn.addEventListener("click", function () { dialog.showModal(); });
    p.appendChild(btn);
  } else if (BANNER.href) {
    var a = document.createElement("a");
    a.href = script.getAttribute("src").replace(/banner\.js$/, "") + BANNER.href;
    a.textContent = BANNER.text;
    a.appendChild(chevron());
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
