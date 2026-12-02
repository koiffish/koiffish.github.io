const clock = document.getElementById("clock");
function updateClock() {
    const now = new Date();
    clock.textContent = now.toLocaleTimeString("en-GB");
}

setInterval(updateClock, 1000);
updateClock();

const year = document.getElementById("year");
year.textContent = new Date().getFullYear();