"""A paper's BibTeX record, with the key and the layout arXiv exports.

A paper with an arXiv link publishes arXiv's own record, kept verbatim
in its `bibtex` field (curl -s https://arxiv.org/bibtex/<id>). Any other
paper gets a record built from its fields in the same form.
"""
import re
import sys
from pathlib import Path

# The words arXiv leaves out of a key (arxiv-browse, browse/formatting/cite.py).
STOPWORDS = frozenset((Path(__file__).parent / "arxiv_stopwords.txt").read_text().split())

# paper kind -> (entry type, the field that names where it appeared)
ENTRY = {
    "proceedings": ("inproceedings", "booktitle"),
    "article": ("article", "journal"),
    "chapter": ("incollection", "booktitle"),
    "thesis": ("misc", "howpublished"),
}


def key(surname, year, title):
    """arXiv's key: the surname, the year and the first four title words
    that are not stopwords, letters and digits only, lowercase."""
    words = [w for w in title.split(" ") if w.lower() not in STOPWORDS][:4]
    return "".join(c for c in f"{surname}{year}{''.join(words)}" if c.isalnum()).lower()


def entry(kind, key, fields):
    """One record in arXiv's layout from (name, value) pairs; a pair
    without a value is left out."""
    lines = [f"      {name}={{{value}}}," + (" " if name in ("title", "url") else "")
             for name, value in fields if value]
    return "@" + kind + "{" + key + ",\n" + "\n".join(lines) + "\n}"


def record(paper, people, venue, volume=None):
    """The record a paper publishes. `people` is its (surname, full name)
    pairs in order, `venue` the title of the journal, book or meeting."""
    links = {ln["name"]: ln["url"] for ln in paper.get("links") or []}
    stored = (paper.get("bibtex") or "").strip()
    if "arXiv" in links:
        eprint = links["arXiv"].rstrip("/").rsplit("/", 1)[-1]
        if f"eprint={{{eprint}}}" not in stored:
            sys.exit(f"publications.yaml: {paper['id']}: bibtex must hold the record "
                     f"of https://arxiv.org/bibtex/{eprint}")
    if stored:
        return stored
    kind, container = ENTRY[paper["kind"]]
    year = str(paper["date"])[:4]
    detail = paper.get("venue_detail") or ""
    issue = re.search(r"\((\d+)\), (\d+)-(\d+)", detail)
    pages = issue or re.search(r"pp\. ()(\d+)-(\d+)", detail)
    return entry(kind, key(people[0][0], year, paper["title"]), [
        ("title", paper["title"]),
        ("author", " and ".join(name for _, name in people)),
        (container, venue),
        ("year", year),
        ("volume", volume),
        ("number", issue and issue.group(1)),
        ("pages", pages and f"{pages.group(2)}--{pages.group(3)}"),
        ("doi", links.get("DOI")),
        ("url", next((links[n] for n in ("DOI", "OpenReview", "PDF", "Thesis", "ISBN") if n in links), None)),
    ])
