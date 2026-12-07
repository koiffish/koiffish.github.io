# koiffish.github.io

My personal engineering portfolio, showcasing my past, present and future projects.

**Live site:** https://koiffish.github.io

## Built with
- HTML, CSS and vanilla JavaScript (no frameworks)
- Hosted on GitHub Pages

## What I've learned
- JavaScript basics: DOM, events, loading data from JSON
- Building an accessible pop-up window with `<dialog>`
- CSS animations and responsive layouts for phones
- Accessibility: semantic HTML, keyboard support, contrast
## Security notes
- Every page has a Content Security Policy (a `<meta>` tag in the `<head>`).
  It only allows scripts, styles and fonts from this site itself. So:
  - no `<script>` code or `style="..."` attributes inside the HTML: put
    scripts in a `.js` file and styles in `style.css`;
  - a new outside service (an embed, analytics, another font host) must be
    added to the policy, or the browser will block it.
- Text goes on the page with `textContent`, never `innerHTML`, so it is
  always shown as text and can't run as code.
- Links from `projects.json` must be on this site or start with `https://`.
- Fonts live in `fonts/` (with their licences), not on Google Fonts, so
  visitors' browsers never contact Google.
