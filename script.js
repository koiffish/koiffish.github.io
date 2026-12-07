// Cat logo: three moods, shown by changing data-mood on the SVG.
//   idle   - blinks now and then
//   happy  - "happy meow" when pressed, or when the start-up screen ends
//   asleep - after a while with no activity, or while the tab is hidden
// The CSS decides which face shows for each mood.
const cat = document.getElementById("cat");
const catSvg = cat.querySelector(".cat-svg");
const catEyes = cat.querySelector(".eyes");
const catBubble = document.getElementById("cat-bubble");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const SLEEP_AFTER = 45000; // ms with no activity before the cat dozes off
const MEOW_LENGTH = 1200;  // ms the happy face stays up
let sleepTimer;
let meowTimer;

// Changes the face on any copy of the cat
function setMood(svg, mood) {
  svg.dataset.mood = mood;
}

// Blinks after a random wait, then books the next blink.
// A random gap looks alive; a fixed one looks like a machine.
function scheduleBlink() {
  const wait = 2500 + Math.random() * 4000; // somewhere from 2.5 to 6.5 s
  setTimeout(() => {
    if (catSvg.dataset.mood === "idle") {
      catEyes.classList.add("blinking");
    }
    scheduleBlink();
  }, wait);
}

// The blink is a CSS animation; take the class off when it ends
// so it can be added again next time
catEyes.addEventListener("animationend", () => {
  catEyes.classList.remove("blinking");
});

// What the cat says. The first meow is always "Miau!"; keep pressing
// before it finishes and it gets more and more worked up.
const MEOWS = ["Miau!", "Miau miau!", "Miauuu!", "Mrrrau?", "MIAU!", "Mrrr…"];
let meowCount = 0; // meows in a row without a pause

// Starts an element's CSS animation again from the beginning.
// Taking the animation off, then asking for the element's size, makes the
// browser apply "no animation" right now; putting it back plays it fresh.
function replayAnimation(el) {
  el.style.animation = "none";
  el.getBoundingClientRect();
  el.style.animation = "";
}

// Happy meow: squeezed eyes, open mouth, a little hop and a "Miau!"
function meow() {
  clearTimeout(meowTimer);
  setMood(catSvg, "happy");
  catBubble.textContent = MEOWS[meowCount % MEOWS.length];
  meowCount++;
  replayAnimation(catSvg);    // hop again, even if it's still hopping
  replayAnimation(catBubble); // and pop the bubble again
  meowTimer = setTimeout(() => {
    setMood(catSvg, "idle");
    catBubble.textContent = "";
    meowCount = 0; // a pause calms it down: next time starts at "Miau!"
  }, MEOW_LENGTH);
  restartSleepTimer();
}

// Puts the cat to sleep, cancelling a meow that's still showing
function fallAsleep() {
  clearTimeout(meowTimer);
  catBubble.textContent = "";
  meowCount = 0;
  setMood(catSvg, "asleep");
}

// Any activity wakes the cat and starts the countdown to sleep again
function restartSleepTimer() {
  if (catSvg.dataset.mood === "asleep") {
    setMood(catSvg, "idle");
  }
  clearTimeout(sleepTimer);
  sleepTimer = setTimeout(fallAsleep, SLEEP_AFTER);
}

for (const eventName of ["pointermove", "pointerdown", "keydown", "scroll"]) {
  // passive: true promises we won't block scrolling, which keeps phones smooth
  window.addEventListener(eventName, restartSleepTimer, { passive: true });
}

// Leaving the tab sends the cat to sleep; it wakes when you come back and move
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearTimeout(sleepTimer);
    fallAsleep();
  }
});

// Pressing the cat (click, tap, Enter or Space) makes it meow.
// It's a real <button>, so the keyboard works without extra code.
cat.addEventListener("click", meow);

if (!reduceMotion) {
  scheduleBlink();
}
restartSleepTimer();

// Glances: every so often the cat looks over at where your pointer was,
// holds it for a moment, then looks ahead again. Math.atan2(dy, dx) gives
// the angle to that spot, the same as Python's math.atan2. The CSS reads
// --ex and --ey and slides each eye by that much.
const EYE_REACH = 3.5;  // how far the eyes can move, in the SVG's own units
const GLANCE_HOLD = 900; // ms the cat keeps looking before it looks ahead
let glancing = false;   // true while the cat is looking at something
let lastPointer = null; // where the pointer was last seen, if anywhere
let glanceTimer;

function lookAt(x, y) {
  const box = catSvg.getBoundingClientRect();
  if (box.width === 0) return; // the cat is hidden (phone app view)
  const dx = x - (box.left + box.width / 2);
  const dy = y - (box.top + box.height / 2);
  const angle = Math.atan2(dy, dx);
  // Close to the cat the eyes move less, so they don't cross
  const reach = Math.min(Math.hypot(dx, dy) / 150, 1) * EYE_REACH;
  catSvg.style.setProperty("--ex", `${Math.cos(angle) * reach}px`);
  catSvg.style.setProperty("--ey", `${Math.sin(angle) * reach}px`);
}

function lookAhead() {
  catSvg.style.setProperty("--ex", "0px");
  catSvg.style.setProperty("--ey", "0px");
  glancing = false;
}

// Looks at a spot for a moment, then back ahead
function glance(x, y) {
  clearTimeout(glanceTimer);
  glancing = true;
  lookAt(x, y);
  glanceTimer = setTimeout(lookAhead, GLANCE_HOLD);
}

// Only remembers the position; nothing moves until the next glance
window.addEventListener("pointermove", (event) => {
  lastPointer = { x: event.clientX, y: event.clientY };
}, { passive: true });

// Books the next glance after a random wait, like the blinks above
function scheduleGlance() {
  const wait = 5000 + Math.random() * 6000; // somewhere from 5 to 11 s
  setTimeout(() => {
    if (catSvg.dataset.mood === "idle" && !glancing) {
      if (lastPointer) {
        glance(lastPointer.x, lastPointer.y);
      } else {
        // No pointer yet (phones): a look to one side, picked at random
        const box = catSvg.getBoundingClientRect();
        const side = Math.random() < 0.5 ? -200 : 200;
        glance(box.left + side, box.top + 40);
      }
    }
    scheduleGlance();
  }, wait);
}

if (!reduceMotion) {
  scheduleGlance();
}

// When you open an app, the cat glances at it and says something about it.
// This bubble is only decoration, so screen readers skip it (aria-hidden).
const catSay = document.getElementById("cat-say");
const appLines = {
  about: "To ja!",    // "That's me!"
  contact: "Napisz!", // "Write to me!"
  projects: "Patrz!", // "Look!"
  hobbies: "Gramy?",  // "Shall we play?"
  terminal: "Pisz!",  // "Type!"
};
let reactTimer;

function reactToApp(id) {
  restartSleepTimer(); // wakes the cat if it was asleep
  clearTimeout(reactTimer);
  catSay.textContent = appLines[id] || "";
  if (!reduceMotion) {
    const win = document.getElementById(id).getBoundingClientRect();
    glance(win.left + win.width / 2, win.top + 120);
  }
  reactTimer = setTimeout(() => {
    catSay.textContent = "";
  }, 1500);
}

// Start-up screen: plays on the first visit, and again from the replay button.
// The CSS shows a different frame for each value of data-step.
const boot = document.getElementById("boot");
const seenBoot = localStorage.getItem("seenBoot");

// The start-up screen gets its own copy of the cat, so the logo is only
// drawn once in the HTML. cloneNode(true) copies the SVG and everything in it.
const bootCat = catSvg.cloneNode(true);
bootCat.classList.add("boot-cat");
boot.querySelector(".boot-float").append(bootCat);

// The round loading bar and the percentage under the message
const ringFill = boot.querySelector(".ring-fill");
const bootPercent = boot.querySelector(".boot-percent");
const LOAD_TIME = 1500; // ms to go from 0% to 100%, when "Cześć!" appears
let loadFrame;          // id of the next animation frame, so skipping can cancel it

// Timers are kept in a list so skipping can cancel the ones still waiting
const bootTimers = [];

// Each frame: when it starts (in ms), which step it shows and the cat's mood.
// The cat wakes up as the site loads, like on the mood board.
const frames = [
  { at: 600, step: "2", mood: "idle" },    // "Ładowanie…"
  { at: 1500, step: "3", mood: "happy" },  // "Cześć!"
  { at: 2100, step: "out", mood: "happy" }, // fade out
];

// Fills the ring and counts the percentage up, in step with each other.
// requestAnimationFrame runs a function just before the browser draws the
// next frame (about 60 times a second), so the number moves smoothly.
function showProgress(startTime) {
  const elapsed = performance.now() - startTime;
  const t = Math.min(elapsed / LOAD_TIME, 1);  // 0 to 1, never past 1
  const eased = t * t * (3 - 2 * t);           // slow start, quick middle, slow finish
  const percent = Math.round(eased * 100);

  ringFill.style.strokeDashoffset = 100 - percent;
  bootPercent.textContent = `${percent}%`;

  if (t < 1) {
    loadFrame = requestAnimationFrame(() => showProgress(startTime));
  }
}

// Shows the start-up screen and books each frame
function playBoot() {
  boot.dataset.step = "1";
  setMood(bootCat, "asleep");
  boot.hidden = false;
  showProgress(performance.now());
  for (const frame of frames) {
    bootTimers.push(setTimeout(() => {
      boot.dataset.step = frame.step;
      setMood(bootCat, frame.mood);
    }, frame.at));
  }
  bootTimers.push(setTimeout(endBoot, 2400)); // fade has finished

  boot.addEventListener("dblclick", endBoot);
  document.addEventListener("keydown", skipWithKey);
}

// Hides the start-up screen and stops listening for skips
function endBoot() {
  for (const timer of bootTimers) {
    clearTimeout(timer);
  }
  bootTimers.length = 0; // empty the list, ready for a replay
  cancelAnimationFrame(loadFrame);
  boot.hidden = true;
  boot.removeEventListener("dblclick", endBoot);
  document.removeEventListener("keydown", skipWithKey);
  meow(); // the header cat says hello once the screen is gone
}

// Esc or Enter skips the start-up screen
function skipWithKey(event) {
  if (event.key === "Escape" || event.key === "Enter") {
    endBoot();
  }
}

// First visit only, and never when the device asks for less motion
if (!seenBoot && !reduceMotion) {
  localStorage.setItem("seenBoot", "yes"); // remember it for next time
  playBoot();
}

// The footer button replays it on purpose, so it works every time
document.getElementById("replay-boot").addEventListener("click", playBoot);

// Fills an element with "<Polish> / <English>", the Polish part marked
// lang="pl" so screen readers pronounce it properly. It builds the pieces
// with textContent instead of innerHTML, so text is always shown as text
// and can never be run as code (see the security notes in the README).
function setBilingual(element, polishText, englishText) {
  const pl = document.createElement("span");
  pl.lang = "pl";
  pl.textContent = polishText;
  // replaceChildren() swaps out whatever was inside for these pieces
  element.replaceChildren(pl, ` / ${englishText}`);
}

// Adds the live clock to the page
const clock = document.getElementById("clock");
function updateClock() {
    const now = new Date();
    clock.textContent = now.toLocaleTimeString("en-GB");
}
// Updates the clock every second
setInterval(updateClock, 1000);
updateClock();
// Connection light in the status bar. navigator.onLine is true or false,
// and the browser fires "online" and "offline" events when it changes.
const net = document.querySelector(".net");
const netLabel = document.getElementById("net-label");
function updateNetwork() {
  if (navigator.onLine) {
    setBilingual(netLabel, "Połączono", "connected");
  } else {
    setBilingual(netLabel, "Offline", "offline");
  }
  net.classList.toggle("offline", !navigator.onLine);
}
window.addEventListener("online", updateNetwork);
window.addEventListener("offline", updateNetwork);
updateNetwork();

// Updates the year in the dock
const year = document.getElementById("year");
year.textContent = new Date().getFullYear();

// Apps: each link in the sidebar opens one section of the window
const links = document.querySelectorAll(".apps a");
// ".win > section" means only the sections directly inside the app window,
// so the "system info" panel inside About doesn't count as an app
const sections = document.querySelectorAll(".win > section");

// Opens an app. An empty hash or "#home" means the phone home screen; on a
// bigger screen there's no home screen, so About shows instead.
// moveFocus is true when you opened it yourself, so keyboard and screen
// reader users land on the app's title instead of staying in the sidebar.
function showSection(hash, moveFocus = false) {
  cancelPendingSwitch();
  const isHome = hash === "" || hash === "#home";
  // getElementById takes the name without the "#"; slice(1) cuts it off,
  // like hash[1:] in Python
  let target = isHome ? null : document.getElementById(hash.slice(1));
  // #education (and #certificates, hidden for now) are pop-up windows: open About under them
  let popUp = null;
  if (target && target.classList.contains("float-win")) {
    popUp = target;
    target = document.getElementById("about");
  }
  // A link to something inside an app opens that app
  if (target) {
    target = target.closest(".win > section");
  }
  if (!target && !isHome) return; // not an app, e.g. the skip link's #app
  if (!target) {
    target = document.getElementById("about");
  }

  document.body.dataset.view = isHome ? "home" : "app";

  for (const section of sections) {
    section.classList.toggle("active", section === target);
  }
  // Marks the open app in the sidebar
  for (const link of links) {
    if (link.getAttribute("href") === `#${target.id}`) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }
  moveHighlight();

  if (moveFocus && !isHome) {
    reactToApp(target.id);
    // The Terminal goes straight to its input, ready for typing
    const focusHere = target.querySelector("#term-in") || target.querySelector(".win-title");
    focusHere.focus();
    window.scrollTo(0, 0);
  }
  if (popUp) {
    openWindow(popUp);
  }
}

// Sliding highlight: one box that glides to whichever app is open.
// getBoundingClientRect() gives an element's position and size on screen,
// a bit like asking for a sprite's rect in Pygame.
const appList = document.querySelector(".apps ul");
const highlight = document.createElement("span");
highlight.classList.add("app-highlight");
highlight.setAttribute("aria-hidden", "true");
appList.prepend(highlight); // first, so it sits behind the app buttons
appList.classList.add("has-highlight"); // CSS hides the old static style

function moveHighlight() {
  const current = document.querySelector('.apps a[aria-current="page"]');
  if (!current) return;
  const listBox = appList.getBoundingClientRect();
  const linkBox = current.getBoundingClientRect();
  // CSS custom properties (--x etc.) are variables the stylesheet can read
  highlight.style.setProperty("--x", `${linkBox.left - listBox.left}px`);
  highlight.style.setProperty("--y", `${linkBox.top - listBox.top}px`);
  highlight.style.setProperty("--w", `${linkBox.width}px`);
  highlight.style.setProperty("--h", `${linkBox.height}px`);
}

// The apps move when the window is resized (the sidebar becomes a row on
// tablets), and change size once the web fonts arrive, so measure again
// whenever that happens. ResizeObserver calls our function each time the
// element changes size.
new ResizeObserver(moveHighlight).observe(appList);
document.fonts.ready.then(moveHighlight);

// Exit animation: fades the open app out, then runs whatever comes next.
// "next" is a function passed in as a value, just like passing a function
// to sorted(key=...) in Python.
// pendingSwitch holds the step waiting for the fade to finish. If you click
// another app mid-fade, the fade carries on and only the newest click runs,
// so the old app never jumps back into view.
let pendingSwitch = null;

// Drops a waiting switch. showSection calls this, so opening an app any
// other way (terminal, Back button) can't be undone by a late fade.
function cancelPendingSwitch() {
  if (!pendingSwitch) return;
  pendingSwitch.section.classList.remove("leaving");
  pendingSwitch.section.removeEventListener("animationend", pendingSwitch.done);
  pendingSwitch = null;
}

function leaveThen(next) {
  if (pendingSwitch) {
    pendingSwitch.next = next; // still fading: just change where we're going
    return;
  }
  const current = document.querySelector(".win > section.active");
  const onHomeScreen = document.body.dataset.view === "home";
  // getAnimations() lists the animations running on an element itself. If
  // the app is still fading in, fading it out from the start would make it
  // flash, so switch straight away instead.
  const stillOpening = current && current.getAnimations().length > 0;
  if (reduceMotion || onHomeScreen || !current || stillOpening) {
    next();
    return;
  }

  const done = (event) => {
    // animationend "bubbles up" from rows and lights inside the app too, so
    // only react to the app's own fade
    if (event.target !== current) return;
    const step = pendingSwitch.next;
    cancelPendingSwitch();
    step();
  };
  pendingSwitch = { section: current, next, done };
  current.classList.add("leaving");
  current.addEventListener("animationend", done);
}

// Marks an app as current in the sidebar and slides the highlight to it.
// Done straight away on a click, so the sidebar answers before the fade ends.
function markCurrent(hash) {
  for (const link of links) {
    if (link.getAttribute("href") === hash) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }
  moveHighlight();
}

// App and Back links: update the URL, then show that app (or home)
for (const link of document.querySelectorAll(".apps a, .back")) {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const hash = link.getAttribute("href");
    // Skip if that app is already open, or a running fade is heading there.
    // ?. gives undefined instead of an error if nothing is found.
    const openNow = `#${document.querySelector(".win > section.active")?.id}`;
    const heading = pendingSwitch ? location.hash : openNow;
    if (hash === heading && document.body.dataset.view === "app") {
      return;
    }
    // Remember which app was open, before showSection changes it
    const cameFrom = document.querySelector('.apps a[aria-current="page"]');
    history.pushState(null, "", hash);
    if (hash !== "#home") {
      markCurrent(hash);
    }
    leaveThen(() => {
      showSection(hash, true);
      if (hash === "#home" && cameFrom) {
        // Back on the home screen, put focus on the tile you came from
        cameFrom.focus();
      }
    });
  });
}

// One readout in the project scan, with a Polish / English heading
function scanBlock(polishName, englishName) {
  const block = document.createElement("section");
  const heading = document.createElement("h3");
  setBilingual(heading, polishName, englishName);
  block.append(heading);
  return block;
}

// Adds a list of items to the parent element, with a heading if one is given
function addList(parent, polishName, englishName, items) {
  if (!items) return;

  if (polishName) {
    const heading = document.createElement("h3");
    setBilingual(heading, polishName, englishName);
    parent.append(heading);
  }

  const ul = document.createElement("ul");
  for (const item of items) {
    const li = document.createElement("li");
    li.textContent = item;
    ul.append(li);
  }
  parent.append(ul);
}

// Builds one project card; clicking anywhere on it opens the details window
function buildCard(project, index) {
  const panel = document.createElement("article");
  panel.classList.add("row");
  // Its place in the list, so the CSS can start each card a little later
  panel.style.setProperty("--i", index);

  // Purple icon tile. SVG elements need createElementNS ("namespace"),
  // because they aren't HTML elements, even when they sit in an HTML page.
  const SVG = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(SVG, "svg");
  icon.classList.add("ico");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(SVG, "use");
  use.setAttribute("href", "#i-chip");
  icon.append(use);
  panel.append(icon);

  const text = document.createElement("div");
  const title = document.createElement("h4");
  const titleButton = document.createElement("button");
  titleButton.textContent = project.title;
  titleButton.classList.add("card-link");
  titleButton.addEventListener("click", () => openProject(project, panel));
  title.append(titleButton);
  text.append(title);

  // First sentence of the summary as a one-line preview.
  // split(". ")[0] works like Python's summary.split(". ")[0]
  const preview = document.createElement("p");
  preview.classList.add("preview");
  preview.textContent = project.summary.split(". ")[0];
  text.append(preview);
  panel.append(text);

  const status = document.createElement("p");
  status.textContent = project.status;
  status.classList.add("chip", project.status.replace(" ", "-"));
  if (project.status === "in progress") {
    // A small status light, like the power LED on a board
    const led = document.createElement("span");
    led.classList.add("led");
    led.setAttribute("aria-hidden", "true");
    status.prepend(led);
  }
  panel.append(status);

  return panel;
}
// Opens the project details dialog
const dialog = document.getElementById("project-dialog");
const content = document.getElementById("dialog-content");

// Opens the project details dialog and populates it with the project data.
// The window grows out of the card that was clicked, like an app opening
// from its icon.
function openProject(project, card) {
  content.replaceChildren();

  // Purple header band: "Project scan", the title and the status chip
  const head = document.createElement("header");
  head.classList.add("scan-head");
  const titles = document.createElement("div");
  const kicker = document.createElement("p");
  kicker.classList.add("scan-kicker");
  setBilingual(kicker, "Skan projektu", "Project scan");
  const title = document.createElement("h2");
  title.textContent = project.title;
  titles.append(kicker, title);
  const chip = document.createElement("p");
  chip.textContent = project.status;
  chip.classList.add("chip", project.status.replace(" ", "-"));
  head.append(titles, chip);
  content.append(head);

  // Three readouts side by side (stacked on phones)
  const body = document.createElement("div");
  body.classList.add("scan-body");

  const about = scanBlock("Podsumowanie", "Summary");
  const summary = document.createElement("p");
  summary.textContent = project.summary;
  about.append(summary);
  // An optional result, such as the grade the work received
  if (project.grade) {
    const grade = document.createElement("p");
    grade.classList.add("scan-grade");
    grade.textContent = project.grade;
    about.append(grade);
  }
  // Software projects call this list "Tools and setup" instead of "Parts"
  const [partsPl, partsEn] = project.partsHeading ?? ["Części", "Parts"];
  addList(about, partsPl, partsEn, project.parts);
  body.append(about);

  if (project.stages) {
    const stages = scanBlock("Etapy", "Stages");
    const ol = document.createElement("ol");
    ol.classList.add("stages");
    for (const stage of project.stages) {
      const li = document.createElement("li");
      // A finished stage gets a filled circle, a planned one a dashed circle
      li.classList.add(stage.done ? "done" : "planned");
      const name = document.createElement("span");
      name.textContent = stage.title;
      const date = document.createElement("span");
      date.classList.add("date");
      li.append(name);
      // The date is optional: only shown when the project has one
      if (stage.date) {
        date.textContent = stage.date;
        li.append(date);
      }
      ol.append(li);
    }
    stages.append(ol);
    body.append(stages);
  }

  // Upcoming projects list what I want to learn; the rest what I learned.
  // "??" means "use the left side unless it's missing", like Python's
  // project.get("learned") or project.get("goals").
  const learnings = project.learned ?? project.goals;
  if (learnings) {
    const upcoming = project.status === "upcoming";
    const learned = upcoming
      ? scanBlock("Czego się nauczę", "What I'll learn")
      : scanBlock("Czego się nauczyłem", "What I learned");
    addList(learned, null, null, learnings);
    body.append(learned);
  }

  content.append(body);

  // Proof of work: a link to the real thing (the essay PDF), if there is one
  if (project.link) {
    const link = document.createElement("a");
    link.classList.add("scan-link");
    // Only allow links to this site or to https:// pages. A typo or a bad
    // edit in projects.json can't turn the button into a "javascript:" link.
    link.href = safeHref(project.link.href);
    link.target = "_blank"; // opens in a new tab, so the site stays open
    link.rel = "noopener noreferrer";
    link.textContent = `${project.link.label} (${project.link.detail})`;
    content.append(link);
    // An optional short note next to the button, e.g. what's missing
    if (project.link.note) {
      const note = document.createElement("p");
      note.classList.add("scan-note");
      note.textContent = project.link.note;
      content.append(note);
    }
  }

  dialog.showModal();

  // Point the grow animation at the card's centre. Both boxes are measured
  // after showModal(), once the window has a position on screen.
  const cardBox = card.getBoundingClientRect();
  const dialogBox = dialog.getBoundingClientRect();
  const originX = cardBox.left + cardBox.width / 2 - dialogBox.left;
  const originY = cardBox.top + cardBox.height / 2 - dialogBox.top;
  dialog.style.setProperty("--origin", `${originX}px ${originY}px`);
}

// Plays the shrink animation, then really closes the window.
// { once: true } removes the listener after it runs one time.
function closeDialog() {
  if (reduceMotion || dialog.classList.contains("closing")) {
    dialog.close();
    return;
  }
  dialog.classList.add("closing");
  dialog.addEventListener("animationend", () => {
    dialog.classList.remove("closing");
    dialog.close();
  }, { once: true });
}

document.getElementById("dialog-close").addEventListener("click", closeDialog);

// Clicking the dark area outside the window closes it
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) {
    closeDialog();
  }
});

// Esc normally closes a dialog instantly. preventDefault() stops that, so
// the shrink animation can play first.
dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeDialog();
});

// Groups of projects to display on the page
const groups = [
  { status: "in progress", heading: "In progress" },
  { status: "completed", heading: "Completed" },
  { status: "upcoming", heading: "Upcoming" },
];

// Returns the address if it's a page on this site or an https:// page,
// otherwise "#". new URL() works out the full address, like Python's
// urllib.parse.urljoin(), so relative paths like "papers/x.pdf" pass.
function safeHref(href) {
  try {
    const url = new URL(href, location.href);
    if (url.origin === location.origin || url.protocol === "https:") {
      return url.href;
    }
  } catch {
    // new URL() throws an error if the address can't be read at all
  }
  return "#";
}

// Loads the projects from the JSON file and adds them to the page
let allProjects = []; // kept for the Terminal's "projects" command

async function loadProjects() {
  const response = await fetch("projects.json");
  const projects = await response.json();
  allProjects = projects;
  const list = document.getElementById("project-list");
  let cardCount = 0; // counts across all groups, for the start-up order
  // Sorts the projects by status and adds them to the page
  for (const group of groups) {
    const matching = projects.filter(p => p.status === group.status);
    if (matching.length === 0) continue;
    // Adds a heading for the group
    const heading = document.createElement("h3");
    heading.classList.add("group");
    heading.textContent = group.heading;
    list.append(heading);
    // Adds a grid of cards for the group
    const grid = document.createElement("div");
    grid.classList.add("card-grid");
    for (const project of matching) {
      grid.append(buildCard(project, cardCount));
      cardCount += 1;
    }
    list.append(grid);
  }
}
loadProjects();

// Terminal app ------------------------------------------------------------
// Visitors type a command, press Enter, and the answer is printed below.
const termOut = document.getElementById("term-out");
const termForm = document.getElementById("term-form");
const termIn = document.getElementById("term-in");
const typed = [];   // every command typed, for the arrow keys
let typedPos = 0;   // where the arrow keys are in that list

// Adds one line to the screen. "kind" picks a colour in the CSS.
function print(text, kind = "") {
  const line = document.createElement("p");
  line.textContent = text;
  if (kind) line.classList.add(kind);
  termOut.append(line);
}

// Opens one of the apps, the same way clicking it in the sidebar does
function openApp(name) {
  history.pushState(null, "", `#${name}`);
  showSection(`#${name}`, true);
}

// Each command is a function in this object, like a dict of functions in
// Python: commands["help"]() runs the help command.
// "args" is the list of words after the command name.
const commands = {
  help() {
    print("Commands:");
    print("  about       who I am");
    print("  projects    what I've built and what's next");
    print("  now         what I'm working on this term");
    print("  contact     how to reach me");
    print("  open <app>  open about, contact, projects or hobbies");
    print("  ls          list the apps");
    print("  cat         say hello to the cat");
    print("  date        today's date and time");
    print("  echo <text> print the text back");
    print("  clear       clear the screen");
  },
  about() {
    print("Kajetan Janiak");
    print("Foundation Year at the University of Sheffield International College,");
    print("progressing to Electrical and Electronic Engineering in 2027.");
    print("Python for around three years, learning JavaScript now.");
  },
  now() {
    // Reads the lines from the Now panel in About, so they're only written
    // once. querySelectorAll finds every matching element, like a list.
    print(document.querySelector(".now-date").textContent);
    for (const line of document.querySelectorAll(".now-list li")) {
      const [tag, text] = line.children; // unpacking, like tag, text = ... in Python
      print(`  ${tag.textContent.padEnd(10)}${text.textContent}`);
    }
  },
  contact() {
    // Reads the address from the Contact app, so it's only written once
    print(`Email      ${emailLink.textContent.trim()}`);
    print("GitHub     github.com/koiffish");
    print("Instagram  @koi_ffish");
    print("Type open contact to copy the email address.", "dim");
  },
  whoami() {
    print("gość (guest). The site belongs to Kajetan; type about.");
  },
  projects() {
    if (allProjects.length === 0) {
      print("Still loading, try again in a second.", "dim");
      return;
    }
    for (const project of allProjects) {
      // padEnd adds spaces until the text is 14 long, so the titles line up,
      // like Python's f"{status:<14}"
      print(`  ${project.status.padEnd(14)}${project.title}`);
    }
    print("Type open projects to see the details.", "dim");
  },
  ls() {
    print("about.txt  contact.txt  projects/  hobbies.txt");
  },
  open(args) {
    // "about.txt" and "projects/" work too, so ls and open fit together
    const name = (args[0] || "").replace(".txt", "").replace("/", "");
    if (["about", "contact", "projects", "hobbies"].includes(name)) {
      print(`Opening ${name}…`, "dim");
      setTimeout(() => openApp(name), 400);
    } else {
      print("Usage: open about | contact | projects | hobbies", "error");
    }
  },
  cat(args) {
    // In a real terminal, cat prints a file. Here it prints the cat.
    if (args.length > 0) {
      print(`cat: ${args[0]}: no such file. Did you mean the actual cat?`, "error");
      return;
    }
    print(" /\\_/\\");
    print("( o.o )  Miau!");
    print(" > ω <");
    meow(); // the logo in the sidebar meows too
  },
  kot(args) {
    commands.cat(args); // kot is Polish for cat
  },
  date() {
    print(new Date().toLocaleString("en-GB"));
  },
  echo(args) {
    print(args.join(" ")); // like " ".join(args) in Python
  },
  sudo() {
    print("Nice try. The cat is the only administrator here.", "error");
  },
  clear() {
    termOut.replaceChildren();
  },
};

// Runs one line of input
function runCommand(input) {
  print(`gość@kot-os:~$ ${input}`, "echo");
  // trim() is Python's strip(). split(/\s+/) splits on any run of spaces.
  const words = input.trim().split(/\s+/);
  const name = words[0].toLowerCase();
  const args = words.slice(1);
  if (name === "") return;
  // Object.hasOwn checks the command is really ours, like "name in commands"
  if (Object.hasOwn(commands, name)) {
    commands[name](args);
  } else {
    print(`${name}: command not found. Type help to see the commands.`, "error");
  }
  termOut.scrollTop = termOut.scrollHeight; // keep the newest line in view
}

termForm.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the browser reloading the page
  const input = termIn.value;
  if (input.trim()) typed.push(input);
  typedPos = typed.length;
  termIn.value = "";
  runCommand(input);
});

// Up and Down bring back earlier commands, as in a real terminal
termIn.addEventListener("keydown", (event) => {
  if (event.key === "ArrowUp" && typedPos > 0) {
    typedPos -= 1;
  } else if (event.key === "ArrowDown" && typedPos < typed.length) {
    typedPos += 1;
  } else {
    return;
  }
  event.preventDefault(); // stop the cursor jumping to the start
  termIn.value = typed[typedPos] || "";
});

// Clicking anywhere on the terminal puts the cursor in the input
document.querySelector(".term").addEventListener("click", () => {
  if (!window.getSelection().toString()) termIn.focus(); // unless selecting text
});

print("KOT OS terminal. Type help and press Enter.", "dim");

// Pop-up windows ---------------------------------------------------------------
// Education and Certificates open as small windows that you drag around by
// their title bar. They aren't "modal" (the rest of the page still works),
// so both can be open at once, and the one you touched last sits on top.
const floatWindows = document.querySelectorAll(".float-win");
let topLayer = 50; // z-index of the front window; goes up each time one is raised
let openCount = 0; // how many are open, so a new one opens slightly offset

function bringToFront(win) {
  topLayer += 1;
  win.style.zIndex = topLayer;
}

// Puts a window at x, y (pixels from the top-left of the screen), but stops
// it at the edges so it can't get lost off screen. Math.min and Math.max
// clamp the value, like min(max(x, low), high) in Python.
function placeWindow(win, x, y) {
  const maxX = window.innerWidth - win.offsetWidth;
  const maxY = window.innerHeight - 48; // keep the title bar on screen
  win.style.left = `${Math.min(Math.max(x, 0), Math.max(maxX, 0))}px`;
  win.style.top = `${Math.min(Math.max(y, 0), maxY)}px`;
}

function openWindow(win) {
  const opener = document.querySelector(`[data-opens="${win.id}"]`);
  if (win.hidden) {
    win.hidden = false;
    // It opens in the bottom-right corner of the app window. Each new one
    // sits a little further up and to the left, like a real desktop.
    const desk = document.querySelector(".win").getBoundingClientRect();
    const step = openCount * 32;
    placeWindow(win, desk.right - win.offsetWidth - 24 - step, desk.bottom - win.offsetHeight - 24 - step);
    openCount += 1;
  }
  opener?.setAttribute("aria-expanded", "true");
  bringToFront(win);
  win.focus(); // keyboard users land inside it; Tab reaches the title and ✕
}

function closeWindow(win) {
  win.hidden = true;
  openCount = Math.max(openCount - 1, 0);
  const opener = document.querySelector(`[data-opens="${win.id}"]`);
  if (opener) {
    opener.setAttribute("aria-expanded", "false");
    opener.focus(); // back to the button that opened it
  }
}

for (const button of document.querySelectorAll("[data-opens]")) {
  button.addEventListener("click", () => {
    const win = document.getElementById(button.dataset.opens);
    if (win.hidden) {
      openWindow(win);
    } else {
      closeWindow(win); // pressing the file again closes it
    }
  });
}

for (const win of floatWindows) {
  const bar = win.querySelector(".float-bar");
  const title = win.querySelector(".float-title");
  win.querySelector(".float-close").addEventListener("click", () => closeWindow(win));
  win.addEventListener("pointerdown", () => bringToFront(win));

  // Dragging. setPointerCapture keeps sending us the pointer's moves even
  // if it slips off the title bar, so a fast drag doesn't drop the window.
  let grab = null; // where on the window you grabbed it, while dragging
  bar.addEventListener("pointerdown", (event) => {
    if (event.target.closest(".float-close")) return; // a click on ✕, not a drag
    const box = win.getBoundingClientRect();
    grab = { x: event.clientX - box.left, y: event.clientY - box.top };
    bar.setPointerCapture(event.pointerId);
    win.classList.add("dragging");
  });
  bar.addEventListener("pointermove", (event) => {
    if (!grab) return;
    placeWindow(win, event.clientX - grab.x, event.clientY - grab.y);
  });
  const stopDrag = () => {
    grab = null;
    win.classList.remove("dragging");
  };
  bar.addEventListener("pointerup", stopDrag);
  bar.addEventListener("pointercancel", stopDrag);

  // Keyboard: when the title has focus, the arrow keys move the window.
  // Esc closes it from anywhere inside.
  title.addEventListener("keydown", (event) => {
    const moves = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault(); // stop the page scrolling
    const box = win.getBoundingClientRect();
    placeWindow(win, box.left + move[0], box.top + move[1]); // [dx, dy]
  });
  win.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeWindow(win);
  });
}

// If the browser window shrinks, pull any open windows back on screen
window.addEventListener("resize", () => {
  for (const win of floatWindows) {
    if (!win.hidden) {
      const box = win.getBoundingClientRect();
      placeWindow(win, box.left, box.top);
    }
  }
});

// PL/EN switch ---------------------------------------------------------------
// Every element with data-i18n="key" has a Polish version in pl.js. The
// English text is read from the page itself when it loads, so it's only
// written once (in index.html).
const os = document.querySelector(".os");
const langSwitch = document.getElementById("lang-switch");
const langHint = document.getElementById("lang-hint");
const translatable = document.querySelectorAll("[data-i18n]");
const english = {};
for (const element of translatable) {
  // dataset.i18n reads the data-i18n attribute
  english[element.dataset.i18n] = element.textContent;
}

// Puts every translatable element into one language
function applyLanguage(lang) {
  const words = lang === "pl" ? polish : english;
  for (const element of translatable) {
    element.textContent = words[element.dataset.i18n];
  }
  document.documentElement.lang = lang === "pl" ? "pl" : "en-GB";
  document.body.dataset.lang = lang;
  langHint.textContent = lang === "pl"
    ? "English / przełącz na angielski"
    : "Polski / switch to Polish";
  localStorage.setItem("lang", lang);
}

// The glitch: the window shakes and splits for 0.65 s. Halfway through,
// while it's at its messiest, the words are swapped, so you never see the
// change happen. The cat drops asleep and wakes up happy at the end.
const GLITCH_LENGTH = 650;
let glitchTimers = [];

function switchLanguage() {
  const next = document.body.dataset.lang === "pl" ? "en" : "pl";
  if (reduceMotion) {
    applyLanguage(next); // no shaking or flicker, just the new words
    return;
  }
  for (const timer of glitchTimers) clearTimeout(timer);
  os.classList.remove("glitching");
  void os.offsetWidth; // reading a size makes the browser restart the animation
  os.classList.add("glitching");
  setMood(catSvg, "asleep");
  glitchTimers = [
    setTimeout(() => applyLanguage(next), GLITCH_LENGTH / 2),
    setTimeout(() => {
      os.classList.remove("glitching");
      meow(); // back to life, happy
    }, GLITCH_LENGTH),
  ];
}

langSwitch.addEventListener("click", switchLanguage);
applyLanguage(localStorage.getItem("lang") === "pl" ? "pl" : "en");

// Contact: copy the email address -----------------------------------------
const emailLink = document.getElementById("email-link");
const copyButton = document.getElementById("copy-email");
const copyLabel = copyButton.querySelector(".label");
const copyStatus = document.getElementById("copy-status");
let copyTimer;

// The Clipboard API only exists on secure (https) pages, so the button is
// only shown when it will work. The email link still works either way.
if (navigator.clipboard) {
  copyButton.hidden = false;
}

// "async" lets the function wait for the copy with "await", without
// freezing the page, a bit like asyncio in Python.
async function copyEmail() {
  const email = emailLink.textContent.trim();
  try {
    await navigator.clipboard.writeText(email);
    showCopyResult("Copied", "Email address copied");
  } catch (error) {
    // Like Python's except: runs if the browser refused to copy
    showCopyResult("Failed", "Could not copy. The address is " + email);
  }
}

function showCopyResult(label, message) {
  copyLabel.textContent = label;
  copyButton.classList.toggle("done", label === "Copied");
  copyStatus.textContent = message;
  // Puts the button back to normal after 2 seconds
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    copyLabel.textContent = "Copy";
    copyButton.classList.remove("done");
    copyStatus.textContent = "";
  }, 2000);
}

copyButton.addEventListener("click", copyEmail);

// Back/Forward buttons: show the app in the URL
window.addEventListener("popstate", () => {
  showSection(location.hash);
});

// On page load: open the app in the URL, or the home screen (About on
// bigger screens)
showSection(location.hash);
