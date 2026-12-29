/* The text, line by line: Sanskrit with Dutt's English under each passage, and a literal
   English line under every Sanskrit line of the Bhagavad Gita. Chapters are small scripts in
   text/<book>/<chapter>.js, loaded when opened, so the page also works straight from disk.
   Story view runs Dutt's English together in paragraphs; Listen reads it aloud with the
   browser's own voices or the natural ones in voice.js, sentence by sentence, and carries on into the next chapter.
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
  const tidy = t => t.replace(/^((?:The |O )?[A-Z][\w'’-]+(?: [\w'’-]+){0,3}? said)\s*[:,.-]?\s*(?=["“'‘]?[A-Z])/, "$1: ");
  const sentences = t => tidy(t).match(/.*?[.?!]+["'”’)\]]*(?=\s|$)\s*|.+$/g) || [t];
  const sentence = (text, n) => h("span", { class: "s", "data-n": n }, text);

  // Paragraphs break where someone starts to speak, and at the next full stop once they are long
  function storyParagraphs(rows) {
    const paras = [];
    let p = null, length = 0, ended = true;
    rows.forEach(([, english], k) => sentences(english).forEach((text, j) => {
      const speaker = j === 0 && /^.{1,45} said: /.test(text);
      if (!p || (speaker && ended) || (length > 550 && ended)) { paras.push(p = h("p", { class: "en" })); length = 0; }
      const span = sentence(text.trimEnd() + " ", k + 1);
      if (j === 0) span.id = `p${k + 1}`;
      p.append(span);
      length += text.length;
      ended = /[.?!]["'”’)\]]*$/.test(text.trimEnd());
    }));
    return paras;
  }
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
    body.append(h("p", { class: "en" }, ...sentences(english).map(t => sentence(t, n))));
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
  let shown = null, request = 0, page = null, story = false;
  try { story = localStorage.getItem("mb-story") === "1"; } catch (e) { /* storage blocked */ }
  function draw() {
    const { b, i, id, key, rows, g } = page, book = books[b - 1], title = book.chapters[i][1];
    $("layers").hidden = story;
    $("story").setAttribute("aria-pressed", String(story));
    main.classList.toggle("storyview", story);
    main.replaceChildren(h("div", { class: `textinner${g ? " gita" : ""}` },
      h("header", { class: "chaphead" },
        h("p", { class: "crumb" }, `Book ${b}, ${book.name} Parva · ${subOf(book, i)} Parva`),
        h("h1", {}, `Chapter ${chapterName(id)}`),
        title ? h("p", { class: "chaptitle" }, title) : null,
        g ? h("p", { class: "span" }, `Bhagavad Gita, chapter ${g}`) : null),
      ...(story ? storyParagraphs(rows) : rows.map((r, k) => passage(r, key, k + 1))), pager(b, i)));
  }
  // The passage at the top of the window, so switching view or pressing Listen keeps your place
  function firstVisible() {
    const line = Math.max(main.getBoundingClientRect().top, bar.getBoundingClientRect().bottom);
    const s = [...main.querySelectorAll(".s")].find(e => e.getBoundingClientRect().bottom > line + 4);
    return s ? +s.dataset.n : 1;
  }
  async function showChapter(b, id, target) {
    const book = books[b - 1], i = book.chapters.findIndex(c => c[0] === id), key = `${b}.${id}`;
    if (shown !== key) {
      const mine = ++request;
      let rows;
      try { rows = await load(key); } catch (e) {
        if (mine !== request) return;
        shown = null; bar.hidden = true; reader.stop();
        main.replaceChildren(h("div", { class: "textinner" }, h("p", {}, "This chapter could not be loaded. Check your connection and "), h("a", { class: "btn", href: "" }, "Reload the page")));
        return;
      }
      if (mine !== request) return;
      const g = gitaChapter(b, id);
      bar.hidden = false;
      document.querySelector('[data-show="lit"]').hidden = !g;
      bookSel.value = b;
      fillChapters(b, id);
      document.title = `${g ? `Bhagavad Gita ${g}` : `${book.name} Parva ${chapterName(id)}`} · Mahabharata`;
      const carryOn = reader.carry;
      reader.stop();
      page = { b, i, id, key, rows, g };
      draw();
      shown = key;
      if (!target) top();
      if (carryOn) reader.start(1);
    }
    const old = main.querySelector(".target"); if (old) old.classList.remove("target");
    let hit = target && $(target);
    if (!hit && target && story && target.startsWith("gita-"))      // Gita verses have no element of their own here
      hit = $(`p${page.rows.findIndex(([lines]) => lines.some(l => l[2] === target.slice(5) + "a")) + 1}`);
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

  $("story").addEventListener("click", () => {
    const n = firstVisible(), playing = reader.at();
    story = !story;
    try { localStorage.setItem("mb-story", story ? "1" : "0"); } catch (e) { /* storage blocked */ }
    draw();
    if (n > 1) $(`p${n}`).scrollIntoView({ block: "center" }); else top();
    reader.redraw(playing);
  });

  /* ---------- reading aloud ---------- */
  const reader = (() => {
    const synth = window.speechSynthesis;
    let units = [], now = -1, run = 0, playing = false, live = null;   // live keeps the utterance from being collected mid-sentence
    const api = { carry: false, stop, start, at: () => now, redraw };
    const device = !!(synth && window.SpeechSynthesisUtterance), audio = new Audio();
    const NEURAL = "natural:";                                  // prefix that marks a natural voice in the menu
    const natural = () => $("voice").value.startsWith(NEURAL) ? $("voice").value.slice(NEURAL.length) : null;
    const hint = t => { $("playhint").textContent = t; };
    const hush = () => { audio.pause(); if (device) synth.cancel(); };
    $("listen").hidden = !device;

    // Some browsers cut off long speech, so long sentences go out in pieces, split at commas
    const pieces = t => (t.replace(/[()[\]]/g, "").match(/.{1,220}(?:[,;:.?!]["'”’]*(?=\s|$)|\s|$)|.{1,220}/g) || [])
      .map(p => p.trim()).filter(p => /[\p{L}\p{N}]/u.test(p));
    function mark() {
      main.querySelectorAll(".speaking").forEach(e => e.classList.remove("speaking"));
      const e = units[now];
      if (!e) return;
      e.classList.add("speaking");
      const r = e.getBoundingClientRect(), above = Math.max(main.getBoundingClientRect().top, bar.getBoundingClientRect().bottom);
      const p = $("player").getBoundingClientRect(), below = p.top > above ? p.top : innerHeight;   // on phones the player is at the bottom
      if (r.top < above || r.bottom > below - 20) e.scrollIntoView({ block: "center", behavior: MB.reduce ? "auto" : "smooth" });
    }
    function say() {
      const mine = ++run;
      hush();
      mark();
      const failed = () => { if (mine === run) { pause(); hint("The voice stopped. Press Resume, or try another voice."); } };
      const queue = pieces(units[now].textContent.trim());
      const next = () => {
        if (mine !== run) return;
        if (!queue.length) return now + 1 < units.length ? (now++, say()) : finish();
        const text = queue.shift();
        if (natural()) return sayNaturally(text, queue, mine, next, failed);
        live = new SpeechSynthesisUtterance(text);
        const voice = voices.find(v => v.voiceURI === $("voice").value);
        live.lang = voice ? voice.lang : "en"; if (voice) live.voice = voice;
        live.rate = +$("rate").value;
        // A blocked or broken voice can "end" at once without starting; don't race through the book
        let started = false;
        const asked = performance.now();
        live.onstart = () => { started = true; };
        live.onend = () => started || performance.now() - asked > 200 ? next() : failed();
        live.onerror = failed;
        synth.speak(live);
      };
      next();
    }
    async function sayNaturally(text, queue, mine, next, failed) {
      const voice = natural();
      try {
        if (!MB.neural.ready) {
          hint("Preparing the natural voice…");
          await MB.neural.load(voice, p => { if (playing && natural()) hint(p < 100 ? `Downloading the natural voice: ${Math.round(p)}%` : "Preparing the natural voice…"); });
        }
      } catch (e) {
        if (mine !== run) return;
        const fallback = voices.length ? preferred() : null;
        if (!fallback) return failed();
        $("voice").value = fallback.voiceURI;                    // for now only; the saved choice stays
        offerNatural();
        say();
        return hint("The natural voice could not load, so this is the device’s voice.");
      }
      if (mine !== run) return;
      try {
        const clip = MB.neural.clip(text, voice);
        // Make the next few pieces while this one plays
        [...queue, ...units.slice(now + 1, now + 3).flatMap(e => pieces(e.textContent))].slice(0, 3).forEach(t => MB.neural.clip(t, voice).catch(() => {}));
        const url = await clip;
        if (mine !== run) return;
        audio.src = url;
        audio.defaultPlaybackRate = audio.playbackRate = +$("rate").value;
        audio.onended = next;
        audio.onerror = failed;
        await audio.play();
        if (mine === run) hint("");
      } catch (e) { failed(); }
    }
    function finish() {
      const next = main.querySelector(".pager .next");
      if (!next) return stop();
      api.carry = true;
      location.hash = next.getAttribute("href");
    }
    function show(on) { playing = on; $("pause").textContent = on ? "Pause" : "Resume"; hint(""); }
    // Pausing cancels and Resume repeats the sentence: the browsers' own pause is unreliable
    function pause() { run++; hush(); show(false); }
    function play() { show(true); say(); }
    function start(n) {
      const dutt = document.querySelector('[data-show="en"]');
      if (!story && !isOn(dutt)) dutt.click();
      api.carry = false;
      units = [...main.querySelectorAll(".s")];
      now = Math.max(0, units.findIndex(e => +e.dataset.n >= n));
      $("player").hidden = false; $("listen").hidden = true;
      if (units.length) play();
    }
    function stop() {
      api.carry = false;
      if (now < 0) return;
      run++; hush(); playing = false; now = -1; mark(); units = [];
      $("player").hidden = true; $("listen").hidden = false;
    }
    // Both views hold the same sentences in the same order, so the place carries over
    function redraw(at) { if (at >= 0) { units = [...main.querySelectorAll(".s")]; now = at; mark(); } }
    const go = k => { now = Math.min(units.length - 1, Math.max(0, k)); playing ? say() : mark(); };

    $("listen").addEventListener("click", () => start(firstVisible()));
    $("pause").addEventListener("click", () => playing ? pause() : play());
    $("stop").addEventListener("click", () => { stop(); $("listen").focus(); });
    $("back").addEventListener("click", () => go(now - 1));
    $("ahead").addEventListener("click", () => go(now + 1));
    $("rate").addEventListener("change", () => { if (natural()) audio.playbackRate = +$("rate").value; else if (playing) say(); });
    const offerNatural = () => { $("natural").hidden = !neural || !!natural(); };
    $("natural").addEventListener("click", () => {
      $("voice").value = NEURAL + MB.neural.voices[0][0];
      $("voice").dispatchEvent(new Event("change"));
      if (!playing) play();
    });
    $("voice").addEventListener("change", () => {
      try { localStorage.setItem("mb-voice", $("voice").value); } catch (e) { /* storage blocked */ }
      offerNatural();
      if (playing) say();
    });
    main.addEventListener("click", e => {                       // while listening, click a sentence to read from there
      const s = now >= 0 && e.target.closest(".s");
      if (s && !String(getSelection())) go(units.indexOf(s));
    });
    addEventListener("pagehide", hush);

    let voices = [], neural = false;
    const preferred = () => voices.find(v => /natural|neural|premium|enhanced/i.test(v.name)) || voices.find(v => v.default)
      || voices.find(v => v.lang.replace("_", "-") === navigator.language) || voices[0];
    function listVoices() {
      const chosen = $("voice").value;
      voices = device ? synth.getVoices().filter(v => /^en\b/i.test(v.lang)) : [];
      $("voice").replaceChildren(
        ...(neural ? [h("optgroup", { label: `Natural (one ${neural} download)` }, ...MB.neural.voices.map(([id, name]) => h("option", { value: NEURAL + id }, name)))] : []),
        ...(voices.length ? [h("optgroup", { label: "On this device" }, ...voices.map(v => h("option", { value: v.voiceURI }, v.name)))] : []));
      let saved = null;
      try { saved = localStorage.getItem("mb-voice"); } catch (e) { /* storage blocked */ }
      const has = u => u && [...$("voice").options].some(o => o.value === u);
      // A saved choice wins until the reader has started listening; voices arrive in stages
      const pick = (now < 0 ? [saved, chosen] : [chosen, saved]).find(has) || (preferred() || {}).voiceURI;
      if (pick) $("voice").value = pick;
      $("voicebox").hidden = $("voice").options.length < 2;
      offerNatural();
    }
    listVoices();
    MB.neural.available().then(yes => {
      if (!yes) return;
      neural = MB.neural.size;
      $("natural").textContent = `Use a natural voice (${neural} download)`;
      $("listen").hidden = now >= 0;
      listVoices();
    });
    if (device && synth.addEventListener) synth.addEventListener("voiceschanged", listVoices);
    return api;
  })();

  function route() {
    const hash = decodeURIComponent(location.hash.slice(1));
    let m = hash.match(/^gita-(\d+)\.(\d+)$/);
    if (m && +m[1] >= 1 && +m[1] <= 18) return showChapter(GITA.book, String(+m[1] + GITA.from - 1), hash);
    m = hash.match(/^(\d+)\.(\d+[a-z]?)(?:\.(\d+))?$/);
    if (m && books[m[1] - 1] && books[m[1] - 1].chapters.some(c => c[0] === m[2])) return showChapter(+m[1], m[2], m[3] && `p${m[3]}`);
    request++; shown = null; reader.stop();
    showContents();
  }
  addEventListener("hashchange", route);
  route();
})();
