"""Fetch plot/crime summaries from Wikipedia and save them to the corpus/ directory.

Uses the `wikipedia-api` package (no API key required). Run from anywhere:

    python backend/rag/fetch_summaries.py

For each entry we pull the relevant section (plot/synopsis for fiction, the
murder/crime section for true crime), skip anything that 404s or comes back too
short, and write the rest to corpus/<prefix>_<slug>.txt at the project root.

Wikipedia is inconsistent about section names ("Plot" vs "Plot summary" vs
"Synopsis"; "Murders" vs "Murder" vs "Murders and correspondence"), so we match
section titles by keyword rather than exact name and pick the longest match. A
few requested titles are disambiguation pages or stubs, so those are mapped to
the correct article via FETCH_TITLE_OVERRIDES while keeping the original name
for the output filename.
"""

import re
import unicodedata
from pathlib import Path

import wikipediaapi

# corpus/ lives at the project root (two levels up from this file).
PROJECT_ROOT = Path(__file__).resolve().parents[2]
CORPUS_DIR = PROJECT_ROOT / "corpus"

MIN_WORDS = 100
USER_AGENT = "whodunnit-rag/1.0 (https://github.com/JuanTheMan21/whodunnit)"

# Some requested titles point at a disambiguation page or a stub. Fetch the real
# article instead, but keep the requested title for the output filename.
FETCH_TITLE_OVERRIDES = {
    "Rebecca": "Rebecca (novel)",
    "Glass Onion": "Glass Onion: A Knives Out Mystery",
    "Ted Bundy murders": "Ted Bundy",
    "The Düsseldorf Ripper": "Peter Kürten",
}

# (prefix, [section-title keywords, in priority order], [requested titles])
CATEGORIES = [
    (
        "mystery",
        ["plot", "synopsis"],
        [
            "And Then There Were None",
            "Murder on the Orient Express",
            "The ABC Murders",
            "Evil Under the Sun",
            "Rebecca",
            "The Moonstone",
            "The Big Bow Mystery",
            "The Red House Mystery",
            "Trent's Last Case",
            "The Cask of Amontillado",
            "The Mystery of the Blue Train",
            "A Caribbean Mystery",
            "Death on the Nile",
            "The Seven Dials Mystery",
            "Lord Peter Wimsey",
            "The Name of the Rose",
        ],
    ),
    (
        "movie",
        ["plot", "synopsis"],
        [
            "Seven (1995 film)",
            "Rear Window",
            "Identity (2003 film)",
            "Knives Out",
            "Clue (film)",
            "Gosford Park",
            "Witness for the Prosecution (1957 film)",
            "The Wicker Man (1973 film)",
            "Sleuth (1972 film)",
            "Dial M for Murder",
            "The Last of Sheila",
            "Deathtrap (film)",
            "Coherence (film)",
            "The Prestige (film)",
            "Murder by Death",
            "Glass Onion",
        ],
    ),
    (
        "truecrime",
        ["murder", "crime", "victim"],
        [
            "Jack the Ripper",
            "Ted Bundy murders",
            "Zodiac Killer",
            "Black Dahlia",
            "The Axeman of New Orleans",
            "Lizzie Borden",
            "H. H. Holmes",
            "The Düsseldorf Ripper",
            "Thames Torso Murders",
            "Bible John",
            "The Stoneman murders",
        ],
    ),
]


def slugify(title):
    """Filename-safe slug: strip accents, then keep letters/digits only."""
    normalized = unicodedata.normalize("NFKD", title)
    ascii_only = normalized.encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9]", "", ascii_only.lower())


def full_section_text(section):
    """Section text including all nested subsections.

    `Section.text` only returns the text directly under a heading, so articles
    that split a section into subsections (e.g. Lizzie Borden's "Murders of
    Andrew and Abby") would otherwise look empty.
    """
    parts = [section.text] if section.text.strip() else []
    for sub in section.sections:
        sub_text = full_section_text(sub)
        if sub_text:
            parts.append(sub_text)
    return "\n\n".join(parts)


def find_section(page, keywords):
    """Return text of the best top-level section matching a keyword.

    Keywords are tried in priority order; for the first keyword that matches any
    top-level section title (case-insensitive substring), the longest matching
    section's text (including subsections) is returned. This handles "Plot" vs
    "Plot summary" and the variants true-crime articles use for their murders.
    """
    for keyword in keywords:
        matches = [
            text
            for s in page.sections
            if keyword in s.title.lower()
            for text in [full_section_text(s)]
            if text.strip()
        ]
        if matches:
            return max(matches, key=len)
    return None


def word_count(text):
    return len(text.split())


def main():
    CORPUS_DIR.mkdir(parents=True, exist_ok=True)
    wiki = wikipediaapi.Wikipedia(user_agent=USER_AGENT, language="en")

    saved = 0
    skipped = 0

    for prefix, keywords, titles in CATEGORIES:
        for title in titles:
            fetch_title = FETCH_TITLE_OVERRIDES.get(title, title)
            page = wiki.page(fetch_title)

            if not page.exists():
                print(f"SKIP: {title}")
                skipped += 1
                continue

            text = find_section(page, keywords)
            if not text or word_count(text) < MIN_WORDS:
                print(f"SKIP: {title}")
                skipped += 1
                continue

            filename = f"{prefix}_{slugify(title)}.txt"
            (CORPUS_DIR / filename).write_text(text, encoding="utf-8")
            print(f"saved: {filename} ({word_count(text)} words)")
            saved += 1

    print(f"\n{saved} saved, {skipped} skipped")


if __name__ == "__main__":
    main()
