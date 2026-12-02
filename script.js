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
  console.log(projects);
}

loadProjects();
