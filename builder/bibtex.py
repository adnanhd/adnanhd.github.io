"""A paper's BibTeX record, with the key and the layout arXiv exports.

A paper with an arXiv link keeps its record in its `bibtex` field: arXiv's
own (curl -s https://arxiv.org/bibtex/<id>), and once the paper is published
the venue and the DOI beside the arXiv number. Any other paper gets a record
built from its fields in the same form.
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
    "thesis": ("mastersthesis", "school"),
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


def cited_detail(detail):
    """The fields in an APA detail such as "(Lecture Notes in Computer
    Science, Vol. 12925, pp. 152-157). Springer"."""
    inside, _, after = detail.partition("). ")
    series = re.match(r"\((.+), Vol\. (\d+), pp\. ", inside)
    return {"series": series and series.group(1), "volume": series and series.group(2),
            "publisher": after.split(". ")[0].rstrip(".")}


def record(paper, people, venue, volume=None, detail="", editors=""):
    """The record a paper publishes. `people` is its (surname, full name)
    pairs in order, `venue` the title of the journal, book or meeting,
    `detail` its APA detail and `editors` the "In A. Name & B. Name (Eds.),"
    before a book."""
    links = {ln["name"]: ln["url"] for ln in paper.get("links") or []}
    stored = (paper.get("bibtex") or "").strip()
    if "arXiv" in links:
        eprint = links["arXiv"].rstrip("/").rsplit("/", 1)[-1]
        if f"eprint={{{eprint}}}" not in stored:
            sys.exit(f"publications.yaml: {paper['id']}: bibtex must hold the arXiv "
                     f"number of https://arxiv.org/bibtex/{eprint}")
    if stored:
        return stored
    kind, container = ENTRY[paper["kind"]]
    year = str(paper["date"])[:4]
    where = paper.get("venue_detail") or ""
    issue = re.search(r"\((\d+)\), (\d+)-(\d+)", where)
    pages = issue or re.search(r"pp\. ()(\d+)-(\d+)", where)
    book = {} if issue else cited_detail(detail)
    named = re.fullmatch(r"In (.+) \(Eds?\.\),", editors)
    if kind == "mastersthesis":
        venue = venue.split(", ", 1)[-1]
    return entry(kind, key(people[0][0], year, paper["title"]), [
        ("title", paper["title"]),
        ("author", " and ".join(name for _, name in people)),
        ("editor", named and " and ".join(re.split(r", & |, | & ", named.group(1)))),
        (container, venue),
        ("year", year),
        ("series", book.get("series")),
        ("volume", volume or book.get("volume")),
        ("number", issue and issue.group(1)),
        ("pages", pages and f"{pages.group(2)}--{pages.group(3)}"),
        ("publisher", book.get("publisher")),
        ("doi", links.get("DOI", "").removeprefix("https://doi.org/")),
        ("url", next((links[n] for n in ("DOI", "OpenReview", "PDF", "Thesis", "ISBN") if n in links), None)),
    ])
