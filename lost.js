// 404 page: pressing the cat wakes it for a moment, then it dozes off again.
// Kept out of 404.html so the Content Security Policy can block inline scripts.
const svg = document.querySelector(".cat-svg");
const bubble = document.getElementById("cat-bubble");
let napTimer;
document.getElementById("cat").addEventListener("click", () => {
  clearTimeout(napTimer);
  svg.dataset.mood = "happy";
  bubble.textContent = "Miau?";
  napTimer = setTimeout(() => {
    svg.dataset.mood = "asleep";
    bubble.textContent = "";
  }, 1500);
});
