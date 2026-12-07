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

// Happy meow: squeezed eyes, open mouth, a little hop and "Miau!"
function meow() {
  clearTimeout(meowTimer);
  setMood(catSvg, "happy");
  catBubble.textContent = "Miau!";
  meowTimer = setTimeout(() => {
    setMood(catSvg, "idle");
    catBubble.textContent = "";
  }, MEOW_LENGTH);
  restartSleepTimer();
}

// Puts the cat to sleep, cancelling a meow that's still showing
function fallAsleep() {
  clearTimeout(meowTimer);
  catBubble.textContent = "";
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

// Eyes that follow you: the pupils slide a little towards the pointer.
// Math.atan2(dy, dx) gives the angle to the pointer, the same as Python's
// math.atan2. The CSS reads --ex and --ey and moves each eye by that much.
const EYE_REACH = 3.5; // how far the eyes can move, in the SVG's own units
let lookFrame = null;  // stops us measuring more than once per frame
let glancing = false;  // true while the cat is looking at an app it opened

function lookAt(x, y) {
  const box = catSvg.getBoundingClientRect();
  if (box.width === 0) return; // the cat is hidden (phone app view)
  const dx = x - (box.left + box.width / 2);
  const dy = y - (box.top + box.height / 2);
  const angle = Math.atan2(dy, dx);
  // Close to the cat the eyes move less, so they don't flick about
  const reach = Math.min(Math.hypot(dx, dy) / 150, 1) * EYE_REACH;
  catSvg.style.setProperty("--ex", `${Math.cos(angle) * reach}px`);
  catSvg.style.setProperty("--ey", `${Math.sin(angle) * reach}px`);
}

if (!reduceMotion) {
  window.addEventListener("pointermove", (event) => {
    if (glancing || lookFrame) return;
    // requestAnimationFrame waits for the next screen refresh, so a fast
    // mouse (hundreds of events a second) only moves the eyes 60 times a second
    lookFrame = requestAnimationFrame(() => {
      lookAt(event.clientX, event.clientY);
      lookFrame = null;
    });
  }, { passive: true });
}

// When you open an app, the cat glances at it and says something about it.
// This bubble is only decoration, so screen readers skip it (aria-hidden).
const catSay = document.getElementById("cat-say");
const appLines = {
  about: "To ja!",    // "That's me!"
  contact: "Napisz!", // "Write to me!"
  projects: "Patrz!", // "Look!"
  hobbies: "Gramy?",  // "Shall we play?"
};
let reactTimer;

function reactToApp(id) {
  restartSleepTimer(); // wakes the cat if it was asleep
  clearTimeout(reactTimer);
  catSay.textContent = appLines[id] || "";
  if (!reduceMotion) {
    const win = document.getElementById(id).getBoundingClientRect();
    lookAt(win.left + win.width / 2, win.top + 120);
    glancing = true;
  }
  reactTimer = setTimeout(() => {
    catSay.textContent = "";
    glancing = false;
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
    netLabel.innerHTML = '<span lang="pl">Połączono</span> / connected';
  } else {
    netLabel.innerHTML = '<span lang="pl">Offline</span> / offline';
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
// "main > section" means only the sections directly inside main, so the
// "system info" panel inside About doesn't count as an app
const sections = document.querySelectorAll("main > section");

// Opens an app. An empty hash or "#home" means the phone home screen; on a
// bigger screen there's no home screen, so About shows instead.
// moveFocus is true when you opened it yourself, so keyboard and screen
// reader users land on the app's title instead of staying in the sidebar.
function showSection(hash, moveFocus = false) {
  const isHome = hash === "" || hash === "#home";
  // getElementById takes the name without the "#"; slice(1) cuts it off,
  // like hash[1:] in Python
  let target = isHome ? null : document.getElementById(hash.slice(1));
  // A link to something inside an app (like #education) opens that app
  if (target) {
    target = target.closest("main > section");
  }
  if (!target && !isHome) return; // not an app, e.g. the skip link's #main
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
    target.querySelector(".win-title").focus();
    window.scrollTo(0, 0);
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
// to sorted(key=...) in Python. If you click again mid-fade, the first
// switch is skipped and only the newest one happens.
let pendingSwitch = null;

function leaveThen(next) {
  const current = document.querySelector("main > section.active");
  const onHomeScreen = document.body.dataset.view === "home";
  if (pendingSwitch) {
    pendingSwitch.section.classList.remove("leaving");
    pendingSwitch = null;
  }
  if (reduceMotion || onHomeScreen || !current) {
    next();
    return;
  }
  pendingSwitch = { section: current };
  const thisSwitch = pendingSwitch;
  current.classList.add("leaving");
  current.addEventListener("animationend", () => {
    if (pendingSwitch !== thisSwitch) return; // a newer click took over
    current.classList.remove("leaving");
    pendingSwitch = null;
    next();
  }, { once: true });
}

// App and Back links: update the URL, then show that app (or home)
for (const link of document.querySelectorAll(".apps a, .back")) {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const hash = link.getAttribute("href");
    // Remember which app was open, before showSection changes it
    const cameFrom = document.querySelector('.apps a[aria-current="page"]');
    if (hash === `#${document.querySelector("main > section.active")?.id}` &&
        document.body.dataset.view === "app") {
      return; // that app is already open
    }
    history.pushState(null, "", hash);
    leaveThen(() => {
      showSection(hash, true);
      if (hash === "#home" && cameFrom) {
        // Back on the home screen, put focus on the tile you came from
        cameFrom.focus();
      }
    });
  });
}

// Adds a list of items to the parent element, with a heading
function addList(parent, label, items) {
  if (!items) return;

  const heading = document.createElement("h3");
  heading.textContent = label;
  parent.append(heading);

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

  const title = document.createElement("h2");
  title.textContent = project.title;
  content.append(title);

  const summary = document.createElement("p");
  summary.textContent = project.summary;
  content.append(summary);

  addList(content, "Parts", project.parts);
  addList(content, "Goals", project.goals);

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

// Loads the projects from the JSON file and adds them to the page
async function loadProjects() {
  const response = await fetch("projects.json");
  const projects = await response.json();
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
