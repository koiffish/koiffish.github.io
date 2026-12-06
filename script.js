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
// Updates the year in the footer
const year = document.getElementById("year");
year.textContent = new Date().getFullYear();

// Adds the current section to the URL hash when scrolling
const links = document.querySelectorAll("nav a");
const sections = document.querySelectorAll("main section");

// Shows one section and marks its tab as current
function showSection(hash) {
    const target = document.querySelector(hash);
    if (!target) return;
    //removes the active class from all sections
    for (const section of sections) {
      section.classList.remove("active");
    }
    //adds the active class to the target section
    target.classList.add("active");
    // marks the clicked tab as the current one
    for (const other of links) {
      other.removeAttribute("aria-current");
    }
    const link = document.querySelector(`nav a[href="${hash}"]`);
    if (link) {
      link.setAttribute("aria-current", "page");
    }
    moveTabBar();
}

// Sliding tab underline: one bar that glides to whichever tab is current.
// getBoundingClientRect() gives an element's position and size on screen,
// a bit like asking for a sprite's rect in Pygame.
const navList = document.querySelector("nav ul");
const tabBar = document.createElement("span");
tabBar.classList.add("tab-bar");
tabBar.setAttribute("aria-hidden", "true");
navList.append(tabBar);
navList.classList.add("has-tab-bar"); // CSS hides the old static underline

function moveTabBar() {
  const current = document.querySelector('nav a[aria-current="page"]');
  if (!current) return;
  const listBox = navList.getBoundingClientRect();
  const linkBox = current.getBoundingClientRect();
  // CSS custom properties (--x etc.) are variables the stylesheet can read
  tabBar.style.setProperty("--x", `${linkBox.left - listBox.left}px`);
  tabBar.style.setProperty("--y", `${linkBox.bottom - listBox.top - 2}px`);
  tabBar.style.setProperty("--w", `${linkBox.width}px`);
}

// The tabs move when the window is resized (they wrap on phones), and change
// width once the web fonts arrive, so measure again whenever that happens.
// ResizeObserver calls our function each time the element changes size.
new ResizeObserver(moveTabBar).observe(navList);
document.fonts.ready.then(moveTabBar);

// Tab clicks: update the URL, then show that section
for (const link of links) {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const hash = link.getAttribute("href");
    history.pushState(null, "", hash);
    showSection(hash);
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
  // Its place in the list, so the CSS can start each card a little later
  panel.style.setProperty("--i", index);

  const title = document.createElement("h4");
  const titleButton = document.createElement("button");
  titleButton.textContent = project.title;
  titleButton.classList.add("card-link");
  titleButton.addEventListener("click", () => openProject(project, panel));
  title.append(titleButton);
  panel.append(title);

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

// Back/Forward buttons: show the section in the URL
window.addEventListener("popstate", () => {
  showSection(location.hash || "#about");
});

// On page load: open the section in the URL, or About
showSection(location.hash || "#about");
