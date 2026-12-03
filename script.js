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
async function loadProjects() {
  const response = await fetch("projects.json");
  const projects = await response.json();
  const list = document.getElementById("project-list");

for (const project of projects) {
  const panel = document.createElement("article");

  const title = document.createElement("h3");
  title.textContent = project.title;
  panel.append(title);

  // Project status
  const status = document.createElement("p");
  status.textContent = project.status;
  status.classList.add("chip",
     project.status.replace(" ", "-"));
  panel.append(status);

  // Project summary
  const summary = document.createElement("p");
  summary.textContent = project.summary;
  panel.append(summary);

  list.append(panel);
}
}

loadProjects();
