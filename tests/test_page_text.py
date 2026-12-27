"""Page texts: no heading is a question, no page cites its paper's own numbering,
and each emphasis mark keeps to its one use."""
import re
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).parent.parent
QUESTION = re.compile(
    r"(why|what|how|when|where|which|who|whose|is|are|was|were|does|do|did|can|could|should|will|would)\b", re.I)
PAPER_TAG = re.compile(
    r"\b(Theorem|Lemma|Proposition|Corollary|Eqs?\.|Table|Tab\.|Fig\.|Figure|Sec\.|Section|Appendix|Alg\.)"
    r"[~ ]*\(?([0-9]|[IVX]+\.[0-9])")


def bodies():
    out = []
    for name, key in (("publications", "papers"), ("works", "works")):
        try:
            data = yaml.safe_load((ROOT / "data" / f"{name}.yaml").read_text())
        except (UnicodeDecodeError, yaml.YAMLError):
            pytest.skip("data/ is not decrypted")
        out += [(e["id"], e["body"]) for e in data[key] if e.get("body")]
    return out


def test_no_heading_is_a_question():
    for pid, body in bodies():
        for line in body.splitlines():
            if line.startswith("#"):
                heading = line.lstrip("# ")
                assert not QUESTION.match(heading) and not heading.rstrip().endswith("?"), (pid, line)


def test_no_page_cites_a_number_of_its_paper():
    for pid, body in bodies():
        found = PAPER_TAG.search(body)
        assert not found, (pid, found.group(0))
    for src in (ROOT / "figures" / "papers").glob("*.tex"):
        shown = "\n".join(line for line in src.read_text().splitlines() if not line.lstrip().startswith("%"))
        found = PAPER_TAG.search(shown)
        assert not found, (src.name, found.group(0))


def prose(body):
    """A body without its code blocks and code spans."""
    return re.sub(r"`[^`\n]*`", "", re.sub(r"^```.*?^```", "", body, flags=re.S | re.M))


def units(body):
    """(kind, text) of a body's lead, paragraphs, list items, blocks and captions."""
    out, kind, buf, below = [], None, [], False

    def close():
        nonlocal kind, buf
        if buf:
            out.append((kind, " ".join(buf)))
        kind, buf = None, []

    for line in body.splitlines():
        s = line.strip()
        if not s or s.startswith("## ") or s.startswith("|"):
            close()
            below = below or s.startswith("## ")
        elif s.startswith("![") or s.startswith("Table: "):
            close()
            out.append(("caption", s))
        elif s.startswith("> ") or s == ">":
            if kind != "block":
                close()
                kind = "block"
            buf.append(s[2:])
        elif s.startswith("- ") or re.match(r"\d+\. ", line):
            close()
            kind = "item"
            buf.append(s)
        else:
            kind = kind or ("paragraph" if below else "lead")
            buf.append(s)
    close()
    return out


def test_no_paragraph_opens_with_a_question():
    for pid, body in bodies():
        for kind, text in units(prose(body)):
            opening = re.split(r"(?<=[.?!:])\s", text)[0]
            assert not opening.endswith("?"), (pid, opening)


def test_bold_is_a_measured_number():
    for pid, body in bodies():
        for said in re.findall(r"\*\*(.+?)\*\*", prose(body), re.S):
            assert re.search(r"\d", said), (pid, said)


def test_a_term_is_underlined_once_where_it_is_defined():
    for pid, body in bodies():
        terms = [t.lower() for t in re.findall(r"__(.+?)__", prose(body), re.S)]
        assert len(terms) == len(set(terms)), (pid, terms)
        assert all(len(t.split()) <= 4 for t in terms), (pid, terms)


def test_a_highlight_is_the_one_point_of_a_paragraph():
    for pid, body in bodies():
        for kind, text in units(prose(body)):
            points = re.findall(r"==(.+?)==", text)
            assert len(points) <= (1 if kind in ("paragraph", "item") else 0), (pid, kind, points)
            assert all(len(p.split()) >= 4 for p in points), (pid, points)


def test_a_block_is_the_message_of_its_section():
    for pid, body in bodies():
        sections = re.split(r"^## .*$", prose(body), flags=re.M)
        blocks = [[text for kind, text in units(part) if kind == "block"] for part in sections]
        # a formula has its own box, beside the one message of a section
        messages = [sum("\\begin{equation" not in text for text in part) for part in blocks]
        assert max(messages) <= 1 and sum(map(len, blocks)) <= 3, (pid, blocks)
