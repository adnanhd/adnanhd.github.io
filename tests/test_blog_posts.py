"""Checks of the blog posts in data/blogs/: how they open, their captions, their tables and their wording."""
import re
from pathlib import Path

import pytest

from builder.build_blogs import BLOGS

POSTS = [b.source for b in BLOGS if b.source.exists()]
ASKS = re.compile(r"(why|what|how|when|where|which|who|whose|is|are|was|were|does|do|did|can|could|should)\b", re.I)
WORN = re.compile(r"\b(rather than|not merely|not just|not only|it turns out|key insight|delve\w*|leverag\w+|comprehensive\w*|"
                  r"seamless\w*|paradigm\w*|landscape|ledger|spine|this chapter|this part|the field converged|"
                  r"emerged|paved the way|game.chang\w+|crucial\w*|pivotal|notably|importantly|in essence|"
                  r"at its core|the story|worth noting|testament|underscor\w+|showcas\w+|reinstat\w+)\b", re.I)


def plain(text):
    """The text without citations, link targets and emphasis marks."""
    text = re.sub(r"\[cite(?:/t)?:[^\]]*\]", "", text)
    text = re.sub(r"\[\[[^\]]*\]\[([^\]]*)\]\]", r"\1", text)
    return re.sub(r"\s+", " ", text).strip()


def paragraphs(post):
    body = re.sub(r"\\begin\{.*?\\end\{[^}]*\}", "", post.read_text(), flags=re.S)
    body = re.sub(r"^(\*+ .*)$", r"\n\1\n", body, flags=re.M)
    return [p for p in re.split(r"\n\s*\n", body) if p.strip() and not re.match(r"\s*(\||#\+|\*+ |\[fn:|\[\[file:)", p)]


post = pytest.mark.parametrize("post", POSTS, ids=lambda p: p.stem)


@post
def test_headings_are_noun_phrases(post):
    for line in re.findall(r"^\*+\s+(.*)$", post.read_text(), re.M):
        assert not ASKS.match(line) and not line.endswith("?"), line
        assert len(line.split()) <= 7, line


@post
def test_no_paragraph_opens_with_a_question(post):
    for p in paragraphs(post):
        assert not re.split(r"(?<=[.?!])\s", plain(p))[0].endswith("?"), p[:80]


@post
def test_captions_are_one_short_line(post):
    for caption in re.findall(r"^#\+caption.*?:\s*(.*)$", post.read_text(), re.M | re.I):
        text = plain(caption)
        assert len(text) <= 90 and ". " not in text, text


@post
def test_table_cells_hold_no_sentences(post):
    for line in post.read_text().splitlines():
        if line.startswith("|") and not line.startswith("|-"):
            for cell in line.strip("|").split("|"):
                cell = re.sub(r"\\\(.*?\\\)", "x", plain(cell))
                assert len(cell.split()) <= 6, cell


@post
def test_wording_is_plain(post):
    text = plain(post.read_text())
    assert not WORN.findall(text)
    assert not re.search(r"[\u2013\u2014\u2192\u2026\u00d7\u2248\u2264\u2265]", text)
    assert len(re.findall(r"\bintroduc\w+", text, re.I)) <= 2


@post
def test_post_is_a_blog_post_and_not_a_chapter(post):
    words = sum(len(plain(p).split()) for p in paragraphs(post))
    assert 250 <= words <= 1800, words


@post
def test_floats_are_named_in_the_text(post):
    text = post.read_text()
    prose = " ".join(paragraphs(post))
    for name in re.findall(r"^#\+name:\s*((?:tbl|fig):\S+)", text, re.M | re.I):
        kind = "Table" if name.startswith("tbl") else "Figure"
        assert f"{kind} [[{name}]]" in prose, name


@post
def test_links_and_citations_resolve(post):
    text = post.read_text()
    bib = next(b.bib for b in BLOGS if b.source == post)
    assert "[[id:" not in text
    if bib.exists():
        have = set(re.findall(r"@\w+\{([^,\s]+),", bib.read_text()))
        used = set(re.findall(r"@([\w:./-]+)", " ".join(re.findall(r"\[cite(?:/t)?:([^\]]+)\]", text))))
        assert used <= have, used - have
    names = set(re.findall(r"^#\+name:\s*(\S+)", text, re.M | re.I))
    assert set(re.findall(r"\[\[((?:tbl|fig|eq):[^\]]+)\]\]", text)) <= names


@post
def test_names_are_not_printed_twice(post):
    """Authors named in a sentence come from [cite/t:@key], which prints them once."""
    for names in re.findall(r"(?:et\s+al\.|and\s+colleagues)\s+\[cite:@[^\]]+\]", post.read_text()):
        pytest.fail(names)
