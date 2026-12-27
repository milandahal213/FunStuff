#!/usr/bin/env python3
"""Build text/ (the chapter files read by text.html) from the Itihasa dataset.

  python3 tools/build_text.py mahabharata.json gita_verse.json

mahabharata.json  https://github.com/rahular/itihasa  (branch gh-pages, res/mahabharata.json)
gita_verse.json   https://github.com/gita/gita        (data/verse.json)

The Sanskrit in the dataset was scanned from print. Fixes made here are mechanical: see
clean_sn, clean_en and rescue_stranded. The Gita's Sanskrit lines are replaced by the
clean text of gita/gita, matched line by line, and carry tools/gita_literal.txt.
"""
import difflib, json, re, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "text"

# number, name, Devanagari, meaning, (volume, first index, end index)
BOOKS = [
    ("Adi", "आदि", "The Beginning", [("vol-i", 0, 234)]),
    ("Sabha", "सभा", "The Assembly Hall", [("vol-i", 234, None)]),
    ("Vana", "वन", "The Forest", [("vol-ii", 0, None)]),
    ("Virata", "विराट", "Virata’s Court", [("vol-iii", 0, 72)]),
    ("Udyoga", "उद्योग", "The Effort for Peace and War", [("vol-iii", 72, None)]),
    ("Bhishma", "भीष्म", "Bhishma’s Command", [("vol-iv", 0, None)]),
    ("Drona", "द्रोण", "Drona’s Command", [("vol-v", 0, None)]),
    ("Karna", "कर्ण", "Karna’s Command", [("vol-vi", 0, 96)]),
    ("Shalya", "शल्य", "Shalya’s Command", [("vol-vi", 96, 161)]),
    ("Sauptika", "सौप्तिक", "The Night Attack", [("vol-vi", 161, 179)]),
    ("Stri", "स्त्री", "The Women", [("vol-vi", 179, None)]),
    ("Shanti", "शान्ति", "Peace", [("vol-vii", 0, None), ("vol-viii", 0, None)]),
    ("Anushasana", "अनुशासन", "Instruction", [("vol-ix", 0, 168)]),
    ("Ashvamedhika", "आश्वमेधिक", "The Horse Sacrifice", [("vol-ix", 168, 260)]),
    ("Ashramavasika", "आश्रमवासिक", "Life in the Hermitage", [("vol-ix", 260, 299)]),
    ("Mausala", "मौसल", "The Clubs", [("vol-ix", 299, 307)]),
    ("Mahaprasthanika", "महाप्रस्थानिक", "The Great Journey", [("vol-ix", 307, 310)]),
    ("Svargarohanika", "स्वर्गारोहणिक", "The Ascent to Heaven", [("vol-ix", 310, None)]),
]

# Sub-book headings by (book, index within book). The scan spells them many ways and drops
# some; a heading runs until the next one.
SUBS = {
    1: [(0, "Anukramanika"), (1, "Parva Sangraha"), (2, "Paushya"), (3, "Pauloma"), (12, "Astika"), (58, "Anshavatarana"),
        (64, "Sambhava"), (140, "Jatugriha"), (151, "Hidimba-vadha"), (156, "Baka-vadha"), (164, "Chaitraratha"),
        (183, "Svayamvara"), (192, "Vaivahika"), (199, "Viduragamana-Rajyalabha"), (212, "Arjuna-vanavasa"),
        (218, "Subhadra-harana"), (220, "Harana-harana"), (221, "Khandava-daha")],
    2: [(0, "Sabhakriya"), (4, "Lokapala-sabhakhyana"), (12, "Rajasuyarambha"), (19, "Jarasandha-vadha"), (24, "Digvijaya"),
        (32, "Rajasuya"), (35, "Arghabhiharana"), (39, "Shishupala-vadha"), (45, "Dyuta"), (73, "Anudyuta")],
    3: [(0, "Aranyaka"), (10, "Kirmira-vadha"), (11, "Arjunabhigamana"), (37, "Kairata"), (41, "Indralokagamana"),
        (52, "Nalopakhyana"), (79, "Tirthayatra"), (158, "Yaksha-yuddha"), (164, "Nivatakavacha-yuddha"), (175, "Ajagara"),
        (181, "Markandeya-samasya"), (232, "Draupadi-Satyabhama-samvada"), (235, "Ghosha-yatra"), (257, "Mriga-svapnodbhava"),
        (258, "Vrihi-draunika"), (261, "Draupadi-harana"), (271, "Jayadratha-vimokshana"), (272, "Ramopakhyana"),
        (292, "Pativrata-mahatmya"), (299, "Kundala-harana"), (310, "Araneya")],
    4: [(0, "Pandava-pravesha"), (13, "Kichaka-vadha"), (24, "Go-harana"), (69, "Vaivahika")],
    5: [(0, "Sainyodyoga"), (19, "Sanjaya-yana"), (32, "Prajagara"), (40, "Sanat-sujata"), (46, "Yanasandhi"),
        (71, "Bhagavad-yana"), (148, "Sainya-niryana"), (157, "Uluka-dutagamana"), (161, "Rathatiratha-sankhyana"),
        (169, "Ambopakhyana")],
    6: [(0, "Jambukhanda-vinirmana"), (10, "Bhumi"), (12, "Bhagavadgita"), (42, "Bhishma-vadha")],
    7: [(0, "Dronabhisheka"), (16, "Samshaptaka-vadha"), (32, "Abhimanyu-vadha"), (71, "Pratijna"), (84, "Jayadratha-vadha"),
        (152, "Ghatotkacha-vadha"), (184, "Drona-vadha")],
    8: [(0, "Karna")],
    9: [(0, "Shalya"), (31, "Gada-yuddha")],
    10: [(0, "Sauptika")],
    11: [(0, "Jalapradanika")],
    12: [(0, "Rajadharmanushasana"), (130, "Apaddharmanushasana"), (173, "Mokshadharma")],
    13: [(0, "Anushasanika")],
    14: [(0, "Ashvamedhika"), (15, "Anugita")],
    15: [(0, "Ashramavasika"), (28, "Putradarshana"), (36, "Naradagamana")],
    16: [(0, "Mausala")],
    17: [(0, "Mahaprasthanika")],
    18: [(0, "Svargarohanika")],
}

DEV = r"\u0900-\u097f"
SPEAKER = re.compile(rf"^((?:[{DEV}]+ ){{1,2}}(?:उवाच|ऊचुः)|(?:श्री ?)?भगवानुवाच)[ ।]+(?=[{DEV}])")
# "he said", "then said": the verb belongs to the verse, not to a speaker heading
NOT_SPEAKER = {"स", "सा", "तं", "तां", "ततः", "अथ", "इति", "एवं", "पुनः", "पुनर्", "च", "तु", "वाक्यं", "वचनं", "इदं", "तदा", "तान्", "तौ", "ते", "एनं", "मां", "प्रीत्या", "यदुवाच", "न"}


def clean_sn(s):
    s = s.replace("\u200c", "").replace("\u200d", "").replace("|", "।")
    s = re.sub(rf"(?<=[{DEV}]):", "ः", s)          # visarga scanned as a colon
    s = re.sub(rf"(?<=[ोे])['’](?=[{DEV}])", "ऽ", s)  # avagraha scanned as an apostrophe
    s = re.sub(r"[A-Za-z0-9०-९ā•→«»¥`#*_\\{}\[\]/]", "", s)
    s = re.sub(r"ःः+", "ः", s)
    s = re.sub(r"[।॥]\s*॥|॥\s*।|।\s*।", "॥", s)
    parts = s.split("॥")
    s = "॥".join(p.replace("!", "।") if p.count("!") == 1 and "।" not in p else p for p in parts)
    s = re.sub(r"\s+([।॥,!?])", r"\1", s)
    s = re.sub(rf"([।॥])(?=[{DEV}])", r"\1 ", s)
    s = re.sub(r"(?<=[।॥])[ .,;:-]+(?=[।॥]|$)", "", s)
    return re.sub(r"\s+", " ", s).strip()


def clean_en(s):
    s = s.translate(str.maketrans({"ı": "i", "О": "O", "ł": "l", "ſ": "f", "Ş": "S"}))
    s = re.sub(r"[।॥]", " ", s)                      # dandas that strayed in from the facing column
    s = re.sub(r"\s+", " ", s).replace("Sannnyasa", "Sannyasa")
    s = re.sub(r"\s+([,.;?!])", r"\1", s)
    return s.strip()


def clean_title(c):
    t = c["description"] or ""
    m = re.search(r"\)\s*(?:-|—)?\s*Continued\.?\s*(.*)$", c["parva"] or "")
    if m:                                             # "…PARVA)-Continued Title (rest"
        t = (m.group(1) + ")" + (" " + t if t else "")).strip()
    t = re.sub(r"^was \(DYUTA(?: PARVA)?\) |^(?:[A-Z]{4,} )*PARVA\b", "", t)   # heading run into the title
    t = re.sub(r"^[\s.,:—–-]*(?:(?:cont(?:d|inued)?|confinued|continue|continuous|concluded)\b[\s.,:—–-]*)?", "", t, flags=re.I)
    t = clean_en(t).rstrip(" .,:-")
    return t[:1].upper() + t[1:]


def rescue_stranded(sn, en):
    """Some English passages end with the first line of the next Sanskrit verse. Move it back."""
    n = 0
    for i in range(len(en)):
        m = re.search(rf"[{DEV}][{DEV}\s।॥:'-]*$", en[i])
        if not m or len(m.group()) < 12:
            continue
        frag = m.group().strip()
        if i + 1 == len(sn):
            print("  stranded line at a chapter's end:", frag)
        en[i] = en[i][:m.start()].rstrip()
        if i + 1 < len(sn) and frag[:14] not in sn[i + 1]:
            sn[i + 1] = frag + " " + sn[i + 1]
            n += 1
    return n


def split_lines(s):
    """-> (speaker or None, [lines]) with a line ending at each danda."""
    who = None
    m = SPEAKER.match(s)
    if m and m.group(1).split()[0] not in NOT_SPEAKER:
        who, s = m.group(1), s[m.end():]
    return who, [x.strip() for x in re.findall(r"[^।॥]+[।॥]*", s) if x.strip()]


def number(c):
    return int(c["chapter"].replace("O", "0"))


# ---------- the Gita ----------
norm = lambda s: re.sub(r"[^\u0904-\u0939\u093e-\u094c]", "", s)


# Lines the clean text breaks in the middle of a joined word
JOINS = ["कदाचि न्नायं", "कश्चिदेन माश्चर्य", "शासितार मणो", "चिन्त्यरूप मादित्य", "सुरेन्द्रलोक मश्नन्ति",
         "मनन्तवीर्य मनन्त", "समन्ता ल्लोकान्", "पुराण स्त्वमस्य", "चक्रहस्त मिच्छामि", "दानै र्न", "संज्ञै र्गच्छ",
         "कमलासनस्थ मृषींश्च", "मूल मसङ्ग"]


def fix_gita(t):
    t = re.sub(r"्ि([क-ह](?:्[क-ह])*)", r"्\1ि", t)      # vowel sign typed before its consonant
    t = t.replace("श्रृणवन्", "शृण्वन्").replace("श्रृ", "शृ").replace("तृ़", "तॄ").replace("\u093c", "")
    t = t.replace("परिमार्गितव्य यस्मिन्", "परिमार्गितव्यं यस्मिन्")
    for j in JOINS:
        t = t.replace(j, j.replace(" ", ""))
    return t


def load_gita(verse_file):
    """-> {chapter: [(verse label, half, speaker, line)]} from the clean text."""
    out = {}
    for v in json.loads(Path(verse_file).read_text()):
        ch, n = v["chapter_number"], v["verse_number"]
        if ch == 13:                                  # this edition lacks the extra opening verse
            if n == 1:
                continue
            n -= 1
        t = re.sub(r"[।॥|]+\s*\d+\.\d+.*$", "", v["text"].strip(), flags=re.S)
        t = fix_gita(re.sub(r"\s+", " ", t)).replace("श्री भगवानुवाच", "श्रीभगवानुवाच")
        m = re.match(r"(श्रीभगवानुवाच|\S+ उवाच)\s*", t)
        who = m.group(1) if m else None
        if m:
            t = t[m.end():]
        halves = [h.strip() for h in re.split("[।॥]+", t) if h.strip()]
        assert len(halves) == 2, (ch, n, halves)
        out.setdefault(ch, []).append((n, "a", who, halves[0] + "।"))
        out[ch].append((n, "b", None, halves[1] + "॥"))
    return out


def load_literal():
    """tools/gita_literal.txt: '## chapter', then 'n first line / second line'."""
    out, ch = {}, None
    f = ROOT / "tools" / "gita_literal.txt"
    for line in f.read_text().splitlines() if f.exists() else []:
        if line.startswith("## "):
            ch = int(line[3:].split()[0])
        elif m := re.match(r"(\d+) (.+?) / (.+)$", line):
            out[(ch, int(m[1]), "a")], out[(ch, int(m[1]), "b")] = m[2], m[3]
        elif line.strip() and not line.startswith("#"):
            raise SystemExit(f"bad line in gita_literal.txt: {line}")
    return out


def align(clean, passages):
    """Give every clean Gita line to the scanned passage it matches best, keeping order."""
    P = [norm("".join(split_lines(s)[1])) for s in passages]
    L = [norm(x[3]) for x in clean]
    INF = float("-inf")
    def score(l, p):
        m = difflib.SequenceMatcher(None, l, p, autojunk=False)
        return sum(b.size for b in m.get_matching_blocks() if b.size > 1) / len(l)
    n, k = len(L), len(P)
    best = [[INF] * k for _ in range(n)]
    back = [[0] * k for _ in range(n)]
    for i in range(n):
        for j in range(k):
            if abs(i / n - j / k) > .25:
                continue
            if i == 0:
                prev, b = (0, 0) if j == 0 else (INF, 0)
            else:
                prev, b = max((best[i - 1][q], q) for q in (j, j - 1) if q >= 0)
            if prev > INF:
                best[i][j], back[i][j] = prev + score(L[i], P[j]), b
    j, owner = k - 1, [0] * n
    for i in range(n - 1, -1, -1):
        owner[i] = j
        j = back[i][j]
    low = [(clean[i][:2], round(score(L[i], P[owner[i]]), 2)) for i in range(n) if score(L[i], P[owner[i]]) < .6]
    return owner, low


def js(x):
    return json.dumps(x, ensure_ascii=False, separators=(",", ":"))


def main(data_file, gita_file):
    data = json.loads(Path(data_file).read_text())
    gita, literal = load_gita(gita_file), load_literal()
    lines = {(ch, n, h) for ch, ls in gita.items() for n, h, *_ in ls}
    if lines != set(literal):
        raise SystemExit(f"Gita lines without a match in gita_literal.txt or the reverse: {sorted(lines ^ set(literal))[:9]}")
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    index, total, rescued = [], 0, 0
    for b, (name, dev, meaning, parts) in enumerate(BOOKS, 1):
        chapters = [c for v, lo, hi in parts for c in data[v][lo:hi]]
        if b == 6:
            del chapters[15]                          # a stray partial copy of chapter 16
        folder = OUT / f"{b:02d}"
        folder.mkdir()
        listing, seen = [], {}
        for i, c in enumerate(chapters):
            n = number(c)
            seen[n] = seen.get(n, 0) + 1
            cid = str(n) + ("" if seen[n] == 1 else chr(96 + seen[n]))
            sn, en = list(c["sn"]), list(c["en"])
            rescued += rescue_stranded(sn, en)
            sn, en = [clean_sn(s) for s in sn], [clean_en(e) for e in en]
            g = n - 24 if b == 6 and 25 <= n <= 42 else None
            rows = []
            if g:
                owner, low = align(gita[g], sn)
                if low:
                    print("  weak Gita match", low)
                for j, e in enumerate(en):
                    rows.append([[[who, line, f"{g}.{v}{h}", literal[g, v, h]]
                                  for (v, h, who, line), o in zip(gita[g], owner) if o == j], e])
                assert all(r[0] for r in rows), f"Gita {g}: empty passage"
            else:
                for s, e in zip(sn, en):
                    who, lines = split_lines(s)
                    rows.append([([who] if who else [0]) + lines, e])
            total += len(rows)
            (folder / f"{cid}.js").write_text(f'MB.textChapter("{b}.{cid}",{js(rows)});\n')
            listing.append([cid, clean_title(c), len(rows)])
        index.append({"name": name, "dev": dev, "meaning": meaning, "subs": SUBS[b], "chapters": listing})
    (OUT / "index.js").write_text("/* Generated by tools/build_text.py */\nMB.textBooks=" + js(index) + ";\n")
    print(f"{sum(len(x['chapters']) for x in index)} chapters, {total} passages, {rescued} stranded lines moved back,"
          f" {len(literal)} literal Gita lines")


if __name__ == "__main__":
    main(*sys.argv[1:3])
