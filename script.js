// Start-up screen: plays on the first visit, and again from the replay button.
// The CSS shows a different frame for each value of data-step.
const boot = document.getElementById("boot");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const seenBoot = localStorage.getItem("seenBoot");

// Timers are kept in a list so skipping can cancel the ones still waiting
const bootTimers = [];

// Each frame: when it starts (in ms) and which step it shows
const frames = [
  { at: 600, step: "2" },    // loading bar
  { at: 1500, step: "3" },   // "Cześć!"
  { at: 2100, step: "out" }, // fade out
];

// Shows the start-up screen and books each frame
function playBoot() {
  boot.dataset.step = "1";
  boot.hidden = false;
  for (const frame of frames) {
    bootTimers.push(setTimeout(() => {
      boot.dataset.step = frame.step;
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
  boot.hidden = true;
  boot.removeEventListener("dblclick", endBoot);
  document.removeEventListener("keydown", skipWithKey);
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
}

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
function buildCard(project) {
  const panel = document.createElement("article");

  const title = document.createElement("h4");
  const titleButton = document.createElement("button");
  titleButton.textContent = project.title;
  titleButton.classList.add("card-link");
  titleButton.addEventListener("click", () => openProject(project));
  title.append(titleButton);
  panel.append(title);

  const status = document.createElement("p");
  status.textContent = project.status;
  status.classList.add("chip", project.status.replace(" ", "-"));
  panel.append(status);

  return panel;
}
// Opens the project details dialog
const dialog = document.getElementById("project-dialog");
const content = document.getElementById("dialog-content");

// Opens the project details dialog and populates it with the project data
function openProject(project) {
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
}

// Closes the project details dialog
document.getElementById("dialog-close").addEventListener("click", () => dialog.close());
//Wraps the entire card in a button that closes the project card
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) {
    dialog.close();
  }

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
      grid.append(buildCard(project));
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
