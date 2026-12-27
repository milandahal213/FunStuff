/* The text, line by line: Sanskrit with Dutt's English under each passage, and a literal
   English line under every Sanskrit line of the Bhagavad Gita. Chapters are small scripts in
   text/<book>/<chapter>.js, loaded when opened, so the page also works straight from disk.
   Links: #contents, #6.26 (book.chapter), #6.26.50 (passage), #gita-2.47 (Gita verse). */
(function () {
  const books = MB.textBooks, cache = {}, waiting = {};
  const $ = id => document.getElementById(id);
  const bar = $("bar"), bookSel = $("book"), chapSel = $("chapter"), main = $("scroll");
  const GITA = { book: 6, from: 25, to: 42 };                  // Gita 1–18 are Bhishma 25–42
  const SPEAKERS = { "धृतराष्ट्र उवाच": "Dhritarashtra said", "सञ्जय उवाच": "Sanjaya said", "संजय उवाच": "Sanjaya said", "अर्जुन उवाच": "Arjuna said", "श्रीभगवानुवाच": "The Blessed One said" };

  const h = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    e.append(...kids.filter(k => k != null));
    return e;
  };
  const sa = (cls, text) => h("p", { class: cls, lang: "sa" }, text);
  const gitaChapter = (b, id) => b === GITA.book && +id >= GITA.from && +id <= GITA.to ? +id - GITA.from + 1 : null;
  const chapterName = id => /[a-z]$/.test(id) ? `${parseInt(id, 10)}, part ${id.charCodeAt(id.length - 1) - 96}` : id;
  const subOf = (book, i) => book.subs.reduce((name, [at, n]) => at <= i ? n : name, "");
  const top = () => { main.scrollTop = 0; window.scrollTo(0, 0); };   // the page itself scrolls on phones

  /* ---------- loading ---------- */
  MB.textChapter = (key, rows) => { cache[key] = rows; };
  const load = key => cache[key] ? Promise.resolve(cache[key]) : waiting[key] = waiting[key] || new Promise((ok, fail) => {
    const [b, id] = key.split("."), s = document.createElement("script");
    s.src = `text/${b.padStart(2, "0")}/${id}.js`;
    const done = () => { s.remove(); delete waiting[key]; cache[key] ? ok(cache[key]) : fail(new Error("Could not load " + key)); };
    s.onload = done; s.onerror = done;
    document.head.append(s);
  });

  /* ---------- contents ---------- */
  function chapterLinks(book, b) {
    return book.subs.map(([from, name], k) => {
      const to = k + 1 < book.subs.length ? book.subs[k + 1][0] : book.chapters.length;
      return h("section", {}, h("h3", {}, `${name} Parva`),
        h("ol", { class: "chaplist" }, ...book.chapters.slice(from, to).map(([id, title]) =>
          h("li", {}, h("a", { href: `#${b}.${id}` }, h("b", {}, chapterName(id)), h("span", {}, title || "Untitled in the source"))))));
    });
  }
  function showContents() {
    bar.hidden = true;
    document.title = "The Mahabharata, Line by Line";
    const list = h("div", { class: "booklist" }, ...books.map((book, i) => {
      const d = h("details", { class: "bookitem" },
        h("summary", {}, h("span", { class: "num" }, String(i + 1)),
          h("span", { class: "bname" }, h("b", {}, `${book.name} Parva`), h("span", { lang: "sa" }, `${book.dev}पर्व`)),
          h("span", { class: "bmean" }, book.meaning),
          h("span", { class: "bcount" }, `${book.chapters.length} chapters`)));
      d.addEventListener("toggle", () => { if (d.open && d.children.length === 1) d.append(h("div", { class: "bookchaps" }, ...chapterLinks(book, i + 1))); });
      return d;
    }));
    const gita = h("nav", { class: "gitalinks", "aria-label": "Bhagavad Gita chapters" },
      ...Array.from({ length: 18 }, (_, i) => h("a", { class: "chip", href: `#6.${GITA.from + i}` }, String(i + 1))));
    main.replaceChildren(h("div", { class: "textinner" },
      h("h1", {}, "The text, line by line"),
      h("p", { class: "lede" }, "All eighteen books in Sanskrit, with an English translation under each passage. Books, sub-books and chapters follow the original. Pick a book to see its chapters."),
      h("section", { class: "gitabox" }, h("h2", {}, "Bhagavad Gita"),
        h("p", {}, "Chapters 25 to 42 of the Bhishma Parva. Here every Sanskrit line also has its own literal English line."), gita),
      list,
      h("div", { class: "caveat" },
        h("p", {}, "English: Manmatha Nath Dutt’s prose translation (1895–1905). It is close to the Sanskrit but not word for word, and it uses the language and attitudes of its time."),
        h("p", {}, "The literal Gita was translated by Claude, an AI model, and has not been checked by a Sanskrit scholar. Its English is deliberately stiff, because it stays as near as it can to the order and wording of each line."),
        h("p", {}, "The Sanskrit outside the Gita was scanned from print and contains errors, so check another edition before quoting it. Passages are numbered in the order they appear here. Those numbers, and some chapter numbers, differ from other editions. Page numbers depend on the printed edition and are not included."),
        h("p", {}, "Sources: the ", h("a", { href: "https://github.com/rahular/itihasa" }, "Itihāsa corpus"), " (Aralikatte and others, 2021) for the Sanskrit and Dutt’s English; ", h("a", { href: "https://github.com/gita/gita" }, "gita/gita"), " for the Gita’s Sanskrit."))));
    top();
  }

  /* ---------- one chapter ---------- */
  function passage(row, key, n) {
    const [lines, english] = row, isGita = Array.isArray(lines[0]);
    const body = h("div", { class: "pbody" });
    let label = String(n);
    if (isGita) {
      const verses = [...new Set(lines.map(l => l[2].slice(0, -1)))];
      label = verses.length > 1 ? `${verses[0]}–${verses[verses.length - 1].split(".")[1]}` : verses[0];
      for (const [who, text, ref, literal] of lines) {
        if (who) body.append(sa("sa who", who), h("p", { class: "lit who" }, SPEAKERS[who] || ""));
        body.append(h("div", { class: "pair", id: ref.endsWith("a") ? `gita-${ref.slice(0, -1)}` : null }, sa("sa", text), h("p", { class: "lit" }, literal)));
      }
    } else {
      if (lines[0]) body.append(sa("sa who", lines[0]));
      body.append(...lines.slice(1).map(l => sa("sa", l)));
    }
    body.append(h("p", { class: "en" }, english));
    return h("article", { class: "passage", id: `p${n}` },
      h("a", { class: "pnum", href: `#${key}.${n}`, "aria-label": `Link to passage ${label}` }, label), body);
  }
  function pager(b, i) {
    const flat = (bb, ii) => books[bb - 1] && books[bb - 1].chapters[ii] && [bb, ii];
    const prev = i > 0 ? [b, i - 1] : b > 1 ? flat(b - 1, books[b - 2].chapters.length - 1) : null;
    const next = flat(b, i + 1) || flat(b + 1, 0);
    const link = (to, word, cls) => to
      ? h("a", { class: `btn ${cls}`, href: `#${to[0]}.${books[to[0] - 1].chapters[to[1]][0]}` }, `${word}: ${to[0] === b ? "" : books[to[0] - 1].name + " "}${chapterName(books[to[0] - 1].chapters[to[1]][0])}`)
      : h("span");
    return h("nav", { class: "pager", "aria-label": "Chapters" }, link(prev, "Previous", "prev"), link(next, "Next", "next"));
  }
  let shown = null, request = 0;
  async function showChapter(b, id, target) {
    const book = books[b - 1], i = book.chapters.findIndex(c => c[0] === id), key = `${b}.${id}`;
    if (shown !== key) {
      const mine = ++request;
      let rows;
      try { rows = await load(key); } catch (e) {
        if (mine !== request) return;
        shown = null; bar.hidden = true;
        main.replaceChildren(h("div", { class: "textinner" }, h("p", {}, "This chapter could not be loaded. Check your connection and "), h("a", { class: "btn", href: "" }, "Reload the page")));
        return;
      }
      if (mine !== request) return;
      const g = gitaChapter(b, id), title = book.chapters[i][1];
      bar.hidden = false;
      document.querySelector('[data-show="lit"]').hidden = !g;
      bookSel.value = b;
      fillChapters(b, id);
      document.title = `${g ? `Bhagavad Gita ${g}` : `${book.name} Parva ${chapterName(id)}`} · Mahabharata`;
      main.replaceChildren(h("div", { class: `textinner${g ? " gita" : ""}` },
        h("header", { class: "chaphead" },
          h("p", { class: "crumb" }, `Book ${b}, ${book.name} Parva · ${subOf(book, i)} Parva`),
          h("h1", {}, `Chapter ${chapterName(id)}`),
          title ? h("p", { class: "chaptitle" }, title) : null,
          g ? h("p", { class: "span" }, `Bhagavad Gita, chapter ${g}`) : null),
        ...rows.map((r, k) => passage(r, key, k + 1)), pager(b, i)));
      shown = key;
      if (!target) top();
    }
    const old = main.querySelector(".target"); if (old) old.classList.remove("target");
    const hit = target && $(target);
    if (hit) { hit.classList.add("target"); hit.scrollIntoView({ block: "center" }); }
    else if (target) top();
  }

  /* ---------- controls ---------- */
  function fillChapters(b, id) {
    const book = books[b - 1];
    if (chapSel.dataset.book !== String(b)) {
      chapSel.replaceChildren(...book.subs.map(([from, name], k) => h("optgroup", { label: `${name} Parva` },
        ...book.chapters.slice(from, k + 1 < book.subs.length ? book.subs[k + 1][0] : undefined).map(([cid, t]) => {
          const g = gitaChapter(b, cid);
          return h("option", { value: cid }, `${chapterName(cid)}. ${g ? `Gita ${g}: ` : ""}${t}`);
        }))));
      chapSel.dataset.book = b;
    }
    chapSel.value = id;
  }
  bookSel.append(...books.map((x, i) => h("option", { value: i + 1 }, `${i + 1}. ${x.name} Parva`)));
  bookSel.addEventListener("change", () => { location.hash = `${bookSel.value}.${books[bookSel.value - 1].chapters[0][0]}`; });
  chapSel.addEventListener("change", () => { location.hash = `${bookSel.value}.${chapSel.value}`; });

  // Which layers to show; Sanskrit, literal and Dutt can each be hidden, but never all of them
  const chips = [...document.querySelectorAll("[data-show]")];
  const isOn = c => c.getAttribute("aria-pressed") === "true";
  chips.forEach(c => c.addEventListener("click", () => {
    if (isOn(c) && !chips.some(o => o !== c && o.dataset.show !== "lit" && isOn(o))) return;
    c.setAttribute("aria-pressed", String(!isOn(c)));
    main.classList.toggle(`hide-${c.dataset.show}`, !isOn(c));
  }));

  function route() {
    const hash = decodeURIComponent(location.hash.slice(1));
    let m = hash.match(/^gita-(\d+)\.(\d+)$/);
    if (m && +m[1] >= 1 && +m[1] <= 18) return showChapter(GITA.book, String(+m[1] + GITA.from - 1), hash);
    m = hash.match(/^(\d+)\.(\d+[a-z]?)(?:\.(\d+))?$/);
    if (m && books[m[1] - 1] && books[m[1] - 1].chapters.some(c => c[0] === m[2])) return showChapter(+m[1], m[2], m[3] && `p${m[3]}`);
    request++; shown = null;
    showContents();
  }
  addEventListener("hashchange", route);
  route();
})();
