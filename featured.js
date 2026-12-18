/* Featured drinks — the full-bleed slideshow at the top of the home page.
 *
 * Usage: as the first thing in <body>, after the nav mount:
 *
 *   <div data-featured-hero></div>
 *   <script src="featured.js" data-root="."></script>
 *
 * To change what the hero shows, edit FEATURED below — everything else (slide
 * count, dots, whether it animates at all) follows from the length of that
 * array. One entry is a valid hero: it renders as a still, with no dots and
 * nothing advancing.
 *
 * Keyboard: Left/Right step through the set and Home/End jump to its ends,
 * both when a dot has focus and when nothing in the carousel does (as long as
 * the hero is on screen). Focusing a dot also pauses the sweep, so arrowing
 * through at your own pace does not fight the timer.
 *
 * Touch: a horizontal swipe on the hero steps to the next or previous drink,
 * the same as the arrow keys.
 *
 * Timing lives in the CSS: the active dot stretches into a progress bar whose
 * fill sweeps over INTERVAL, and the slide advances on that animation's end.
 * So there is no JS timer to keep in step with the bar, and under
 * prefers-reduced-motion the media query removes the animation, which leaves
 * the hero on its first slide with the dots as the way through.
 *
 *   photo   path to the image, relative to the site root. Put a web-sized
 *           copy in assets/featured/ rather than pointing at the press
 *           original in assets/gallery/ — those are ~3400px and 6MB each,
 *           and this is the first thing every visitor downloads. 2000px wide
 *           at quality ~68 lands under 500KB:
 *             sips -Z 2000 -s format jpeg -s formatOptions 68 SRC --out DST
 *   name    the drink, shown on one line over the photo
 *   blurb   optional line under the name (none of the current slides use one)
 *   alt     describes the photo for screen readers and when it fails to load
 *   focus   optional [x, y], each 0–1: the point in the photo (usually the
 *           drink) to keep at the centre of the screen as the hero crops to
 *           fill it. Needed for portrait shots, which lose most of their
 *           height on a wide screen; without it the crop is simply centred.
 *   buy     optional { href, label }: a button under the name that opens
 *           href in a new tab, e.g. the gift card slide.
 */
(function () {
  var script = document.currentScript;
  var root = (script && script.dataset.root) || ".";

  /* Same Toast gift card page as the nav's "Gift Cards" link (nav.js). Keep
     the two in step if it ever moves. */
  var GIFT_CARDS =
    "https://order.toasttab.com/egiftcards/dots-2000-west-addison-street";

  var FEATURED = [
    {
      photo: "assets/featured/dark-chocolate-orange-latte.jpg",
      name: "Dark Chocolate Orange Latte",
      alt:
        "A dark chocolate orange latte in a red cup and saucer, topped with " +
        "a dried orange slice and chocolate shavings, on a wood table " +
        "strung with holiday lights",
    },
    {
      photo: "assets/featured/sweet-potato-latte-marshmallow-foam.jpg",
      name: "Sweet Potato Latte with Marshmallow Foam",
      alt:
        "An iced sweet potato latte with marshmallow foam in a clear glass, " +
        "topped with a toasted marshmallow on a skewer, in late sun on a pink " +
        "marble table beside a terracotta plant pot",
      focus: [0.525, 0.68],
    },
    {
      photo: "assets/featured/cranberry-espresso-tonic.jpg",
      name: "Cranberry Espresso Tonic",
      alt:
        "A cranberry espresso tonic over ice, red at the bottom fading to " +
        "amber, on a pink table against a brick wall",
    },
    {
      photo: "assets/featured/pumpkin-miso-latte.jpg",
      name: "Pumpkin Miso Latte",
      alt:
        "A pumpkin miso latte in a red cup and saucer, topped with whipped " +
        "cream and cinnamon, beside a small pumpkin on a pink marble counter",
    },
    {
      photo: "assets/featured/peanut-butter-cold-brew.jpg",
      name: "Peanut Butter Cold Brew",
      alt:
        "A peanut butter cold brew in a clear glass, topped with " +
        "thick cold foam, on a sunlit wood counter",
    },
    {
      photo: "assets/featured/smoky-rose-cardamom-latte.jpg",
      name: "Smoky Rose Cardamom Latte",
      alt: "A Smoky Rose Cardamom Latte on the counter at Dot’s",
    },
    {
      photo: "assets/featured/iced-latte-raspberry-cold-foam.jpg",
      name: "Iced Latte with Raspberry Cold Foam",
      alt:
        "An iced latte in a clear glass, topped with raspberry cold foam " +
        "swirled in pink, on a marble counter",
    },
    {
      photo: "assets/featured/dots-all-purpose-hat.jpg",
      name: "The All Purpose Hat",
      alt:
        "A faded black cap embroidered with Dot’s pink flower, sitting in a " +
        "bed of pink impatiens on a Roscoe Village street corner",
    },
    {
      photo: "assets/featured/gift-card.jpg",
      name: "Dot’s Gift Card",
      alt:
        "A black Dot’s gift card with a cream flower, tucked into a pink " +
        "envelope on a marble table in warm light",
      focus: [0.52, 0.45],
      buy: {
        href: GIFT_CARDS,
        label: "Buy now",
      },
    },
  ];

  /* How long each slide holds before the next one fades in. */
  var INTERVAL = 6000;

  var mount = document.querySelector("[data-featured-hero]");
  if (!mount || !FEATURED.length) return;


  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var slides = FEATURED.map(function (d, i) {
    return (
      '<figure class="hero-slide' + (i === 0 ? " is-active" : "") + '"' +
      (i === 0 ? "" : ' aria-hidden="true"') +
      ">" +
      /* The first photo is the page's largest above-the-fold asset, so it
         loads eagerly and decodes off the main thread; the rest can wait. */
      '<img src="' + root + "/" + esc(d.photo) + '" alt="' + esc(d.alt || "") +
      '" loading="' + (i === 0 ? "eager" : "lazy") + '" decoding="async">' +
      '<figcaption class="hero-caption">' +
      '<h2 class="hero-name">' + esc(d.name) + "</h2>" +
      (d.blurb ? '<p class="hero-blurb">' + esc(d.blurb) + "</p>" : "") +
      (d.buy
        ? '<a class="hero-buy" href="' + esc(d.buy.href) +
          '" target="_blank" rel="noopener noreferrer">' +
          esc(d.buy.label) + "</a>"
        : "") +
      "</figcaption>" +
      "</figure>"
    );
  }).join("");

  /* Dots double as the only visible progress cue, so they are worth having
     whenever there is more than one slide — including under reduced motion,
     where they become the sole way through the set. */
  var dots = "";
  if (FEATURED.length > 1) {
    dots =
      '<div class="hero-dots">' +
      '<div class="hero-tabs" role="tablist" aria-label="Featured drinks">' +
      FEATURED.map(function (d, i) {
        return (
          '<button type="button" role="tab" class="hero-dot' +
          (i === 0 ? " is-active" : "") +
          '" data-index="' + i + '"' +
          ' aria-selected="' + (i === 0 ? "true" : "false") + '"' +
          /* Roving tabindex: the set is one stop in the tab order and the
             arrow keys move within it, rather than every dot being its own
             stop. */
          ' tabindex="' + (i === 0 ? "0" : "-1") + '"' +
          ' aria-label="' + esc(d.name) + '">' +
          /* The active dot stretches into a bar and this fill sweeps across it
             as the slide's time runs down. */
          '<span class="hero-dot-fill"></span>' +
          "</button>"
        );
      }).join("") +
      "</div>" +
      /* WCAG 2.2.2: anything that moves on its own for more than five seconds
         needs a control that stops it. Hover and focus pauses are not enough —
         they let go the moment the pointer or focus moves on. It sits outside
         the tablist, since a tablist may only hold tabs. */
      '<button type="button" class="hero-pause" aria-label="Pause slideshow">' +
      '<svg class="hero-pause-icon" viewBox="0 0 10 10" width="10" height="10" aria-hidden="true">' +
      '<rect class="hero-pause-bars" x="1.5" y="1" width="2.25" height="8" />' +
      '<rect class="hero-pause-bars" x="6.25" y="1" width="2.25" height="8" />' +
      '<path class="hero-play-tri" d="M2 1 L9 5 L2 9 Z" />' +
      "</svg></button>" +
      "</div>";
  }

  var section = document.createElement("section");
  section.className = "home-hero";
  section.setAttribute("aria-roledescription", "carousel");
  section.setAttribute("aria-label", "Featured drinks");
  section.innerHTML = slides + dots;
  mount.replaceWith(section);

  /* One source of truth for the duration: the CSS animation reads it from this
     property, and the slide advances when that animation ends. Driving the two
     from separate clocks would let them drift apart the moment the progress bar
     is paused mid-sweep. */
  section.style.setProperty("--hero-interval", INTERVAL + "ms");

  /* object-fit: cover centres the crop, and a percentage object-position
     cannot pin an arbitrary point to the middle of the box — it lines up the
     photo's p% with the box's p%. So for slides with a focus, work out the
     crop in pixels: scale as cover does, shift so the focus lands at the
     centre, and clamp so the photo still covers the box at the edges. */
  var focusImgs = [];
  section.querySelectorAll(".hero-slide img").forEach(function (img, i) {
    if (FEATURED[i].focus) focusImgs.push({ img: img, focus: FEATURED[i].focus });
  });

  function placeFocus(entry) {
    var img = entry.img;
    var w = img.naturalWidth, h = img.naturalHeight;
    var W = img.clientWidth, H = img.clientHeight;
    if (!w || !h || !W || !H) return;
    var s = Math.max(W / w, H / h);
    var sw = w * s, sh = h * s;
    var x = Math.min(Math.max(entry.focus[0] * sw - W / 2, 0), sw - W);
    var y = Math.min(Math.max(entry.focus[1] * sh - H / 2, 0), sh - H);
    img.style.objectPosition = -x + "px " + -y + "px";
  }

  function placeAllFocus() {
    focusImgs.forEach(placeFocus);
  }

  focusImgs.forEach(function (entry) {
    if (entry.img.complete) placeFocus(entry);
    else entry.img.addEventListener("load", function () { placeFocus(entry); });
  });
  window.addEventListener("resize", placeAllFocus);

  /* Names stay on one line (white-space: nowrap). Where one is wider than
     the caption, scale it down to fit: measured, since the serif is
     proportional and its width can't be worked out from the letter count.
     The inactive slides are transparent but still laid out, so all of them
     can be measured at once. */
  var names = section.querySelectorAll(".hero-name");
  function fitNames() {
    for (var n = 0; n < names.length; n++) {
      var el = names[n];
      el.style.fontSize = "";
      var room = el.parentNode.clientWidth;
      var need = el.scrollWidth;
      if (room && need > room) {
        var full = parseFloat(window.getComputedStyle(el).fontSize);
        el.style.fontSize = Math.floor(full * room / need * 10) / 10 + "px";
      }
    }
  }
  fitNames();
  window.addEventListener("resize", fitNames);
  /* The serif arrives after first paint; measure again once it has. */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitNames);

  var figures = section.querySelectorAll(".hero-slide");
  var buttons = section.querySelectorAll(".hero-dot");
  var current = 0;

  function show(next) {
    if (next === current) return;
    figures[current].classList.remove("is-active");
    figures[current].setAttribute("aria-hidden", "true");
    figures[next].classList.add("is-active");
    figures[next].removeAttribute("aria-hidden");
    if (buttons.length) {
      buttons[current].classList.remove("is-active");
      buttons[current].setAttribute("aria-selected", "false");
      buttons[current].setAttribute("tabindex", "-1");
      buttons[next].classList.add("is-active");
      buttons[next].setAttribute("aria-selected", "true");
      buttons[next].setAttribute("tabindex", "0");
    }
    current = next;
  }

  function advance() {
    show((current + 1) % FEATURED.length);
  }

  /* Pausing is a class: it maps to animation-play-state, which freezes the bar
     exactly where it is and resumes from there — the remaining time survives a
     hover instead of being rounded up to a fresh full interval. */
  function stop() {
    section.classList.add("is-paused");
  }

  /* The pause button outranks every other resume: hover, focus and tab
     visibility only hold the slideshow for a moment, and must not restart it
     once the reader has asked it to stop. */
  var userPaused = false;

  function start() {
    if (userPaused) return;
    section.classList.remove("is-paused");
  }

  var pauseButton = section.querySelector(".hero-pause");
  if (pauseButton) {
    pauseButton.addEventListener("click", function () {
      userPaused = !userPaused;
      section.classList.toggle("is-user-paused", userPaused);
      pauseButton.setAttribute(
        "aria-label",
        userPaused ? "Play slideshow" : "Pause slideshow"
      );
      if (userPaused) stop();
      else start();
    });
  }

  /* Each slide change moves .is-active to another dot, which cancels the old
     fill's animation and starts the new one from zero — so a manual jump gets
     a full turn on screen without any clock to reset by hand. */
  section.addEventListener("animationend", function (e) {
    if (e && e.animationName === "hero-dot-progress") advance();
  });

  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener("click", function () {
      show(Number(this.dataset.index));
    });
  }

  function step(delta) {
    show((current + delta + FEATURED.length) % FEATURED.length);
  }

  /* Touch swipe: a horizontal flick steps to the next or previous drink. The
     section is touch-action: pan-y, so the browser keeps vertical scrolling and
     passes horizontal drags on to us (pointercancel then ends the gesture). A
     press that barely moves is a tap and is left to the dots and pause button.
     Mouse and pen are ignored, so a desktop click never reads as a swipe. */
  var SWIPE_MIN = 40;
  var swipe = null;
  section.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "touch" || !e.isPrimary) {
      swipe = null;
      return;
    }
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  section.addEventListener("pointerup", function (e) {
    if (!swipe || e.pointerId !== swipe.id) return;
    var dx = e.clientX - swipe.x;
    var dy = e.clientY - swipe.y;
    swipe = null;
    if (FEATURED.length < 2) return;
    if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    step(dx < 0 ? 1 : -1);
  });
  section.addEventListener("pointercancel", function () {
    swipe = null;
  });

  /* Left/Right step, Home/End jump to the ends — the tablist keys, since the
     dots are a tablist. Returns whether it consumed the key. */
  function handleKey(e) {
    if (FEATURED.length < 2) return false;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return false;
    if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "Home") show(0);
    else if (e.key === "End") show(FEATURED.length - 1);
    else return false;
    if (e.preventDefault) e.preventDefault();
    return true;
  }

  /* Focus is inside the carousel: move it along with the selection, so the
     roving tabindex and the focus ring stay on the selected dot. */
  section.addEventListener("keydown", function (e) {
    if (handleKey(e) && buttons.length && buttons[current].focus) {
      buttons[current].focus();
    }
  });

  /* Nothing in the carousel focused: the arrows still work, so the slideshow
     is reachable without tabbing to a dot first. Guarded two ways — keys that
     originate inside the section are already handled above, and the hero has
     to actually be on screen, so arrows do not silently shuffle a slideshow
     the reader has scrolled past. Vertical arrows are left alone; they scroll
     the page. */
  document.addEventListener("keydown", function (e) {
    if (section.contains && section.contains(e.target)) return;
    var r = section.getBoundingClientRect
      ? section.getBoundingClientRect()
      : null;
    var vh = window.innerHeight || 0;
    if (r && vh && (r.bottom < vh * 0.5 || r.top > vh * 0.5)) return;
    handleKey(e);
  });

  /* Hold on hover, so a caption is not yanked away mid-sentence — but only
     over the caption and the dots, NOT the section.

     The section is the whole viewport. Listening there meant a pointer resting
     anywhere on the page froze the slideshow indefinitely, and because the nav
     and wordmark are siblings painted on top rather than descendants, crossing
     them fired mouseleave then mouseenter — pausing and resuming as the
     pointer moved. That is the stop-start.

     Gated on a real pointer besides: on touch a tap fires mouseenter with no
     mouseleave to follow, which would park it for good. */
  var hoverable =
    window.matchMedia && window.matchMedia("(hover: hover)").matches;
  if (hoverable) {
    var zones = [];
    var captions = section.querySelectorAll(".hero-caption");
    /* The tabs, not the whole row: hovering the pause button has to leave
       Play free to restart the sweep under the pointer. */
    var dotWrap = section.querySelectorAll(".hero-tabs");
    var z;
    for (z = 0; z < captions.length; z++) zones.push(captions[z]);
    for (z = 0; z < dotWrap.length; z++) zones.push(dotWrap[z]);
    for (z = 0; z < zones.length; z++) {
      zones[z].addEventListener("mouseenter", stop);
      zones[z].addEventListener("mouseleave", start);
    }
  }
  /* Likewise, only focus on the dots holds the sweep — focus on the pause
     button would otherwise swallow a press of Play. */
  var tabs = section.querySelector(".hero-tabs");
  if (tabs) {
    tabs.addEventListener("focusin", stop);
    tabs.addEventListener("focusout", start);
  }

  /* Nothing to animate in a background tab. Browsers throttle animations there
     anyway; pausing outright means the bar reflects real elapsed time rather
     than resuming mid-sweep against a slide that never moved. */
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else start();
  });

  if (document.hidden) stop();
})();
