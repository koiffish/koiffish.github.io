// Adds the live clock to the page
const clock = document.getElementById("clock");
function updateClock() {
    const now = new Date();
    clock.textContent = now.toLocaleTimeString("en-GB");
}

setInterval(updateClock, 1000);
updateClock();
// Updates the year in the footer
const year = document.getElementById("year");
year.textContent = new Date().getFullYear();



const links = document.querySelectorAll("nav a");
const sections = document.querySelectorAll("main section");

for (const link of links) {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const target = document.querySelector(link.getAttribute("href"));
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
    link.setAttribute("aria-current", "page");
  });
}
function addList(parent, label, items) {
  if (!items) return;

  const heading = document.createElement("h5");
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

const dialog = document.getElementById("project-dialog");
const content = document.getElementById("dialog-content");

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

document.getElementById("dialog-close").addEventListener("click", () => dialog.close());
//Wraps the entire card in a button that closes the project card
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) {
    dialog.close();
  }

});
const groups = [
  { status: "in progress", heading: "In progress" },
  { status: "completed", heading: "Completed" },
  { status: "upcoming", heading: "Upcoming" },
];

async function loadProjects() {
  const response = await fetch("projects.json");
  const projects = await response.json();
  const list = document.getElementById("project-list");

  for (const group of groups) {
    const matching = projects.filter(p => p.status === group.status);
    if (matching.length === 0) continue;

    const heading = document.createElement("h3");
    heading.textContent = group.heading;
    list.append(heading);

    const grid = document.createElement("div");
    grid.classList.add("card-grid");
    for (const project of matching) {
      grid.append(buildCard(project));
    }
    list.append(grid);
  }
}
loadProjects();