/* ==========================================================================
   main.js: the small amount of behaviour the site needs.

   1. Build the email link without the address ever appearing in the HTML.
   2. Read data/publications.json and draw one card per paper.
   3. Show or hide a paper's BibTeX, and copy it to the clipboard.
   4. Keep the footer year current.

   The <script> tag uses "defer", so this runs after the HTML is parsed and
   every element below can be found with document.querySelector.
   ========================================================================== */

// "use strict" turns some silent mistakes (like typos in variable names) into errors.
"use strict";

const MY_NAME = "Kunal Chelani";


/* 1. Obfuscated email ------------------------------------------------------
   index.html stores the user name and domain reversed in data-* attributes.
   Here we reverse them back and build "mailto:user@domain". Simple bots that
   scan the raw HTML for "something@something" find nothing. */
function setUpEmailLinks() {
  const reverse = (text) => text.split("").reverse().join("");

  document.querySelectorAll(".js-email").forEach((link) => {
    const address = reverse(link.dataset.u) + "@" + reverse(link.dataset.d);
    link.href = "mailto:" + address;
  });
}


/* 2. Publications ------------------------------------------------------------
   fetch() downloads a file and returns a Promise (a value that arrives later).
   "async/await" lets us write that waiting as if it were normal, top-to-bottom
   code. Note: fetch() does not work when you open the file by double-clicking
   (file://). Use a local server: python3 -m http.server */
async function loadPublications() {
  const list = document.getElementById("publication-list");
  if (!list) return;   // this page has no publication list (e.g. about.html)

  try {
    const response = await fetch("data/publications.json");
    if (!response.ok) throw new Error("HTTP " + response.status);
    const papers = await response.json();   // text → JavaScript array of objects

    papers.forEach((paper, index) => list.appendChild(renderPaper(paper, index)));
  } catch (error) {
    list.textContent = "Could not load the publication list. ";
    console.error(error);   // details go to the browser's developer console (F12)
  }
}

/* Small helper: create an element with a class and optional text.
   We use textContent, never innerHTML, so text from the JSON can't inject HTML. */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function link(label, url) {
  const a = el("a", "", label);
  a.href = url;
  return a;
}

/* Builds this HTML for one paper:
   <article class="pub">
     <img class="pub-teaser">
     <div class="pub-body">
       <span class="venue">CVPR 2023</span>
       <h3>Title</h3>
       <p class="authors">… <strong>Kunal Chelani</strong> …</p>
       <div class="pub-links">Paper · Code · BibTeX</div>
       <pre class="bibtex" hidden>…</pre>
     </div>
   </article> */
function renderPaper(paper, index) {
  const card = el("article", "pub");

  if (paper.teaser) {
    const img = el("img", "pub-teaser");
    img.src = paper.teaser;
    img.alt = paper.teaserAlt || "";
    img.loading = "lazy";   // the browser only downloads it when it scrolls into view
    card.appendChild(img);
  }

  const body = el("div", "pub-body");
  body.appendChild(el("span", "venue", paper.venue));
  body.appendChild(el("h3", "", paper.title));

  // Authors, with my name in bold. "Kunal Chelani*" also counts (equal contribution).
  const authors = el("p", "authors");
  paper.authors.forEach((name, i) => {
    if (i > 0) authors.append(", ");
    authors.append(name.startsWith(MY_NAME) ? el("strong", "", name) : name);
  });
  if (paper.note) authors.append(" (" + paper.note + ")");
  body.appendChild(authors);

  // Links row. Only the links a paper actually has are shown.
  const links = el("div", "pub-links");
  if (paper.links.paper) links.appendChild(link("Paper", paper.links.paper));
  if (paper.links.code) links.appendChild(link("Code", paper.links.code));
  if (paper.links.project) links.appendChild(link("Project page", paper.links.project));

  if (paper.bibtex) {
    const bib = el("pre", "bibtex", paper.bibtex);
    bib.id = "bibtex-" + index;
    bib.hidden = true;

    const toggle = el("button", "link-button", "BibTeX");
    toggle.type = "button";
    // aria-expanded/aria-controls tell screen readers this button opens a panel.
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", bib.id);
    toggle.addEventListener("click", () => {
      bib.hidden = !bib.hidden;
      toggle.setAttribute("aria-expanded", String(!bib.hidden));
      copyButton.hidden = bib.hidden;
    });

    const copyButton = el("button", "link-button", "Copy");
    copyButton.type = "button";
    copyButton.hidden = true;
    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(paper.bibtex);
        copyButton.textContent = "Copied!";
      } catch {
        copyButton.textContent = "Select and copy manually";
      }
      setTimeout(() => (copyButton.textContent = "Copy"), 2000);
    });

    links.append(toggle, copyButton);
    body.append(links, bib);
  } else {
    body.appendChild(links);
  }

  card.appendChild(body);
  return card;
}


/* 4. Footer year ------------------------------------------------------------ */
function setYear() {
  document.querySelectorAll(".js-year").forEach((span) => {
    span.textContent = new Date().getFullYear();
  });
}


// Run everything.
setUpEmailLinks();
loadPublications();
setYear();
