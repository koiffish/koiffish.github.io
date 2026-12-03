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
  });
}
// Grabs the projects from the JSON file and logs them to the console
function buildCard(project) {
  const panel = document.createElement("article");

  const title = document.createElement("h4");
  title.textContent = project.title;
  panel.append(title);

  const status = document.createElement("p");
  status.textContent = project.status;
  status.classList.add("chip", project.status.replace(" ", "-"));
  panel.append(status);

  const summary = document.createElement("p");
  summary.textContent = project.summary;
  panel.append(summary);

  return panel;
}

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