// Runs before the page is first drawn: on phones, pick the home screen or an
// app straight away, so the layout doesn't jump when script.js loads
// (Lighthouse calls that a "layout shift"). It's a separate file, not inline
// in index.html, so the Content Security Policy can block all inline scripts.
document.body.dataset.view =
  location.hash === "" || location.hash === "#home" ? "home" : "app";
