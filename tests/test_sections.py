"""The lists of sections in bio.yaml, and the papers that its texts cite."""
import copy
import re

import pytest

from builder import build_cv, build_html
from builder.build_utils import _letter_labels, cite, load_data


@pytest.fixture(scope="module")
def data():
    return load_data()


def with_bio(data, **keys):
    changed = copy.deepcopy(data)
    changed["bio"].update(keys)
    return changed


def test_a_label_names_one_paper(data):
    papers = data["publications"]["papers"]
    assert len({p["label"] for p in papers}) == len(papers)
    assert all(p["label"].startswith("submitted") == (p["stage"] == "submitted") for p in papers)


def test_papers_of_one_venue_and_year_take_letters():
    papers = [{"label": label, "date": date} for label, date in
              (("CVPR 2026", "2026-07"), ("CVPR 2026", "2026-06"), ("ICLR 2026", "2026-04"), ("submitted", "2027"), ("submitted", "2026"))]
    _letter_labels(papers)
    assert [p["label"] for p in papers] == ["CVPR 2026b", "CVPR 2026a", "ICLR 2026", "submitted b", "submitted a"]


def test_each_citation_leads_to_its_line(data):
    names = [*data["bio"]["texts"], "publications"]
    everything = with_bio(data, cv={"page": names, "pdf": names})
    page = build_html.render_cv_sections(everything).replace("&nbsp;", " ")
    tex = build_cv.render_sections(everything)
    cited = re.findall(r'<a href="#pub-([\w-]+)">([^<]+)</a>', page)
    assert cited and cited == re.findall(r"\\hyperlink\{pub-([\w-]+)\}\{\\textcolor\{linkblue\}\{([^}]+)\}", tex.replace("~", " "))
    assert {pid for pid, _ in cited} <= set(re.findall(r'id="pub-([\w-]+)"', page))
    assert {pid for pid, _ in cited} <= set(re.findall(r"\\hypertarget\{pub-([\w-]+)\}", tex))


def test_the_page_and_the_pdf_follow_their_own_lists(data):
    changed = with_bio(data, cv={"page": ["publications", "education"], "pdf": ["bio", "interests", "education", "publications"]})
    assert re.findall(r"<h2>([^<]+)</h2>", build_html.render_cv_sections(changed)) == ["Publications", "Education"]
    assert re.findall(r"\\section\*\{([^}]+)\}", build_cv.render_sections(changed)) == ["About Me", "Education", "Publications"]


def test_the_page_groups_the_papers_as_the_pdf_does(data):
    page, tex = build_html.render_cv_papers(data), build_cv.render_publications(data)
    assert re.findall(r'<h3 class="pub-group">([^<]+)</h3>', page) == re.findall(r"\\subsection\*\{([^}]+)\}", tex)
    assert re.findall(r'id="pub-([\w-]+)"', page) == re.findall(r"\\hypertarget\{pub-([\w-]+)\}", tex)


def test_a_text_stands_where_the_about_page_names_it(data):
    changed = with_bio(data, home={**data["bio"]["home"], "sections": ["bio", "interests", "news", "background"]})
    page = build_html.render_home(changed)
    assert re.findall(r"<h2>([^<]+)</h2>", page) == ["About Me", "News", data["bio"]["texts"]["background"]["title"]]
    assert 'href="?tab=cv#pub-' in page


def test_citations_side_by_side_share_the_parentheses(data):
    labels = {p["id"]: p["label"] for p in data["publications"]["papers"]}
    assert cite("learned [@fwnkf][@cofinn].", data, lambda pid, label: label) == f"learned ({labels['fwnkf']}; {labels['cofinn']})."


def test_a_hidden_paper_is_not_cited(data):
    hidden = {**data, "publications": {**data["publications"], "hidden": {"secret"}}}
    assert cite("learned [@fwnkf][@secret].", hidden, lambda pid, label: pid) == "learned (fwnkf)."
    assert cite("learned [@secret].", hidden, lambda pid, label: pid) == "learned."


def test_a_paper_in_press_has_no_year(data):
    paper = {**next(p for p in data["publications"]["papers"] if p["stage"] == "published"), "in_press": True}
    assert ' (in press). ' in re.sub(r"<[^>]+>", "", build_html.render_compact_publication(paper))
    assert " (in press). " in build_cv._render_pub_item(paper, 1, "")


def test_an_unknown_paper_stops_the_build(data):
    with pytest.raises(SystemExit, match="the closest is fwnkf"):
        cite("a text[@fwnkff]", data, lambda pid, label: "")
