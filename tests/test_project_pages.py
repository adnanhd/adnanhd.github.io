"""Project pages: where a page prints its links, a figure's caption, and the BibTeX record that closes a paper page."""
import re
import shutil

import pytest

from builder import build_projects, build_utils
from builder.build_html import render_plain_publication
from builder.build_utils import contents_html, link_headings, split_local, versioned

LINKS = [{"name": "arXiv", "url": "https://arxiv.org/abs/1"}]


def page(tmp_path, monkeypatch, **kwargs):
    (tmp_path / "assets" / "css").mkdir(parents=True, exist_ok=True)
    (tmp_path / "assets" / "css" / "style.css").write_text("")
    monkeypatch.setattr(build_projects, "BASE_DIR", tmp_path)
    build_projects._write("p", title="T", meta="", description="", back="..", back_label="Back",
                          **{"body": "<p>BODY</p>", "links": LINKS, **kwargs})
    return (tmp_path / kwargs.get("folder", "projects") / "p" / "index.html").read_text()


def test_links_close_a_page_by_default(tmp_path, monkeypatch):
    html = page(tmp_path, monkeypatch)
    assert html.count("publication-links") == 1
    assert html.index("BODY") < html.index("publication-links")


def test_links_first_puts_them_above_the_body(tmp_path, monkeypatch):
    html = page(tmp_path, monkeypatch, links_first=True)
    assert html.count("publication-links") == 1
    assert html.index("publication-links") < html.index("BODY")


def test_every_heading_has_its_own_address():
    html = link_headings('<h3>Method</h3><p id="results">x</p><h3 id="bibtex">BibTeX</h3><h3>Results</h3><h2 class="t">A <em>b</em>\n c</h2><h3>Method</h3>')
    ids = re.findall(r'<h[23][^>]* id="([^"]+)"', html)
    assert ids == ["method", "bibtex", "results-2", "a-b-c", "method-2"]
    assert re.findall(r'class="heading-link" href="#([^"]+)"', html) == ids
    assert link_headings(html) == html


def test_the_contents_list_every_heading_down_to_h3():
    html = contents_html(link_headings('<h2>One <a href="x">two</a></h2><h3>Three</h3><h4>Four</h4><h2 id="refs-2">References</h2>'))
    assert re.findall(r'<a href="(#[^"]+)"( class="sub")?>([^<]+)</a>', html) == [
        ("#one-two", "", "One two"), ("#three", ' class="sub"', "Three"), ("#refs-2", "", "References")]
    assert contents_html("<p>No heading.</p>") == ""


def test_a_page_links_the_headings_of_its_body(tmp_path, monkeypatch):
    html = page(tmp_path, monkeypatch, body="<h3>Method</h3><p>x</p>")
    assert '<h3 id="method">Method<a class="heading-link" href="#method"' in html
    assert '<nav aria-label="Contents"><a href="#method">Method</a></nav>' in html


def test_bibtex_section_escapes_the_record():
    html = build_projects._bibtex_html("@misc{k,\n  title={A & B <c>},\n}")
    # a section that a reader view leaves out, as it does the references
    assert html.startswith('<section class="supplemental"><h3 id="bibtex">BibTeX</h3>')
    assert "A &amp; B &lt;c&gt;" in html
    assert "bibtex-copy" in html and "Raw" not in html
    assert 'href="../../static/bib/k.txt"' in build_projects._bibtex_html("@misc{k}", "../../static/bib/k.txt")


def test_no_record_gives_no_bibtex_section():
    assert build_projects._bibtex_html(None) == ""
    assert build_projects._bibtex_html("") == ""


def test_figure_caption_keeps_its_math_and_the_alt_text_drops_the_delimiters():
    html = build_projects._render_summary("![Prior \\(P\\) and \\(w < 1\\).](assets/img/a.png)")
    assert "<figcaption>Prior \\(P\\) and \\(w &lt; 1\\).</figcaption>" in html
    assert 'data-caption="Prior \\(P\\) and \\(w &lt; 1\\)."' in html
    assert 'alt="Prior P and w &lt; 1."' in html


def test_a_file_on_disk_gets_its_hash_as_version(tmp_path):
    (tmp_path / "a.png").write_bytes(b"one")
    first = versioned("a.png", tmp_path)
    assert first.startswith("a.png?v=") and len(first) == len("a.png?v=") + 8
    (tmp_path / "a.png").write_bytes(b"two")
    assert versioned("a.png", tmp_path) != first
    assert versioned("gone.png", tmp_path) == "gone.png"


def test_local_papers_leave_the_public_list_and_stay_only_in_a_local_build():
    papers = [{"id": "a"}, {"id": "b", "local": True}]
    assert split_local(papers, local=False) == ([{"id": "a"}], [])
    assert split_local(papers, local=True) == ([{"id": "a"}], [{"id": "b", "local": True}])


def test_a_local_page_is_written_under_local(tmp_path, monkeypatch):
    assert "BODY" in page(tmp_path, monkeypatch, folder="local")
    assert not (tmp_path / "projects").exists()


PAPER = {"title": "T & U", "kind": "proceedings", "stage": "published", "date": "2027-04",
         "venue": "A Meeting (AM)", "image": "assets/img/a.png",
         "author_list": [{"name": "Ada Lovelace", "url": "https://a.example"}, {"name": "B. Cam", "url": ""}]}


def test_authors_are_full_names_linked_to_their_pages():
    html = build_projects._authors_html(PAPER["author_list"])
    assert html == ('<a href="https://a.example" class="author-link" target="_blank" '
                    'rel="noopener noreferrer">Ada Lovelace</a>, B. Cam')


def test_a_published_paper_carries_scholar_and_preview_tags():
    head = build_projects._paper_head(PAPER, "https://s.example/projects/t/", "One claim.", "https://s.example")
    assert '<link rel="canonical" href="https://s.example/projects/t/" />' in head
    assert '<meta name="citation_title" content="T &amp; U" />' in head
    assert head.count('name="citation_author"') == 2
    assert '<meta name="citation_publication_date" content="2027" />' in head
    assert '<meta name="citation_conference_title" content="A Meeting (AM)" />' in head
    assert '<meta property="og:image" content="https://s.example/assets/img/a.png" />' in head
    assert "robots" not in head
    assert "citation_conference_title" not in build_projects._paper_head({**PAPER, "kind": "thesis"}, "u", "d", "s")


def test_a_submitted_or_local_paper_carries_no_scholar_tags():
    head = build_projects._paper_head({**PAPER, "stage": "submitted"}, "u", "d", "s")
    assert "citation_" not in head
    head = build_projects._paper_head({**PAPER, "local": True}, "u", "d", "s")
    assert "citation_" not in head and '<meta name="robots" content="noindex" />' in head


def test_scholar_date_is_full_when_the_day_is_known():
    assert build_projects._scholar_date("2026-11-16") == "2026/11/16"
    assert build_projects._scholar_date("2025-05") == "2025"


def test_the_first_sentence_of_a_body_is_its_description():
    body = "## Abstract\nFilters \\(k\\) bands\nper sensor. Second sentence.\n\n![c](assets/a.png)\n"
    assert build_projects._first_sentence(body) == "Filters k bands per sensor."
    assert build_projects._first_sentence("![c](assets/a.png)\n## A\n") == ""


def test_marked_lines_make_one_highlighted_block():
    html = build_projects._render_summary("Lead.\n\n> The main \\(x\\)\n> result.\n\nText.")
    assert html == '<p>Lead.</p><div class="project-block"><p>The main \\(x\\) result.</p></div><p>Text.</p>'


def test_math_and_code_libraries_load_only_where_used(tmp_path, monkeypatch):
    plain = page(tmp_path, monkeypatch, body="<p>text</p>")
    assert "mathjax" not in plain and "highlight.min.js" not in plain
    math = page(tmp_path, monkeypatch, body="<p>\\(x\\)</p>")
    assert 'tags: "ams"' in math and "highlight.min.js" not in math
    code = page(tmp_path, monkeypatch, body='<pre><code class="language-python">x</code></pre>')
    assert "highlight.min.js" in code and "mathjax" not in code


def test_bold_and_underline_marks_stay_out_of_math():
    html = build_projects._emphasis("**15 of 18** on a __prior \\(P\\)__, not \\(a**b**c\\)")
    assert html == "<strong>15 of 18</strong> on a <u>prior \\(P\\)</u>, not \\(a**b**c\\)"


def test_the_highlight_mark():
    assert build_projects._emphasis("so ==no gradient \\(g\\) arrives==.") == "so <mark>no gradient \\(g\\) arrives</mark>."


def test_the_marker_of_a_list_item_is_its_text():
    html = build_projects._render_summary("1. First\n   goes on\n2. Second\n\n- a point\n")
    assert html == ('<div class="marked" role="list"><p role="listitem"><span class="marker">1.</span> First goes on</p>'
                    '<p role="listitem"><span class="marker">2.</span> Second</p></div>'
                    '<div class="marked" role="list"><p role="listitem"><span class="marker">-</span> a point</p></div>')


def test_equations_are_numbered_and_referenced_without_a_script():
    html = build_projects._render_summary(
        "By \\eqref{eq:b},\n\\begin{equation}\\label{eq:a} x \\end{equation}\n"
        "and\n\\begin{equation}\\label{eq:b} y \\end{equation}\n")
    html = build_projects._resolve_refs(html, build_projects._Floats())
    assert '<a class="xref" href="#eq:b">Eq.&nbsp;(2)</a>' in html
    assert '<span id="eq:a"></span>\\begin{equation}\\tag{1}\\label{eq:a}' in html
    assert '<span id="eq:b"></span>\\begin{equation}\\tag{2}\\label{eq:b}' in html
    with pytest.raises(ValueError):
        build_projects._resolve_refs(build_projects._emphasis("\\eqref{eq:none}"), build_projects._Floats())


def test_a_number_inside_a_paragraph_starts_no_list():
    html = build_projects._render_summary("The accuracy is\n50. The rest follows.\n")
    assert html == "<p>The accuracy is 50. The rest follows.</p>"


def test_an_equation_reference_reads_eq_n():
    assert build_projects._emphasis("see \\eqref{eq:a}") == "see Eq.&nbsp;\\eqref{eq:a}"
    assert build_projects._emphasis("\\(x \\eqref{eq:a}\\)") == "\\(x \\eqref{eq:a}\\)"


def test_the_lead_is_the_opening_paragraph_of_a_body_with_sections():
    assert build_projects._split_lead("One\ntwo.\n\n## A\nText.") == ("One two.", "## A\nText.")
    assert build_projects._split_lead("## A\nText.") == ("", "## A\nText.")
    assert build_projects._split_lead("Only a paragraph.") == ("", "Only a paragraph.")


def test_figures_and_tables_are_numbered_and_referred_to_by_label():
    floats = build_projects._Floats()
    html = build_projects._render_summary(
        "![First.](assets/a.png){#fig:a}\n\nSee \\ref{fig:b} and \\ref{tab:t}.\n\n"
        "Table: Scores. {#tab:t}\n| A | B |\n|---|---|\n| 1 | 2 |\n\n![Second.](assets/b.png){#fig:b}", floats)
    html = build_projects._resolve_refs(html, floats)
    assert '<figure class="project-figure" id="fig:a">' in html
    assert '<figcaption><span class="float-label">Figure 1.</span> First.</figcaption>' in html
    assert 'data-caption="Figure 2. Second."' in html
    assert '<div class="blog-table" id="tab:t"><table><caption><span class="float-label">Table 1.</span> Scores.</caption>' in html
    assert '<a class="xref" href="#fig:b">Fig.&nbsp;2</a>' in html
    assert '<a class="xref" href="#tab:t">Table&nbsp;1</a>' in html


def test_an_unknown_label_or_a_caption_without_a_table_stops_the_build():
    floats = build_projects._Floats()
    with pytest.raises(ValueError):
        build_projects._resolve_refs("\\ref{fig:none}", floats)
    with pytest.raises(ValueError):
        build_projects._render_summary("Table: Alone.\n\nText.", floats)


@pytest.mark.skipif(not shutil.which("pandoc"), reason="pandoc is not installed")
def test_citations_resolve_against_the_page_records():
    bib = "@misc{a2020, author={Able, Ann and Baker, Bo}, title={A Work}, year={2020}, url={https://example.org/a}}"
    html, refs = build_projects._cite("<p>As shown [cite:@a2020].</p>", bib)
    assert '<a href="#ref-a2020" role="doc-biblioref">Able and Baker 2020</a>' in html
    assert refs.startswith('<section class="supplemental"><h3 id="references">References</h3>')
    assert 'id="ref-a2020"' in refs and 'href="https://example.org/a"' in refs
    assert build_projects._cite("<p>No citation.</p>", bib) == ("<p>No citation.</p>", "")
    with pytest.raises(ValueError):
        build_projects._cite("<p>[cite:@missing]</p>", bib)


def test_a_paper_link_is_a_badge_with_the_identifier_of_its_address():
    arxiv = build_utils.badge({"name": "arXiv", "url": "https://arxiv.org/abs/2606.02251"})
    assert '<span class="link-badge-name">arXiv</span>' in arxiv
    assert '<span class="link-badge-value" style="background:#b31b1b">2606.02251</span>' in arxiv
    assert ">10.1109/TVCG.2025.3549132</span>" in build_utils.badge(
        {"name": "DOI", "url": "https://doi.org/10.1109/TVCG.2025.3549132"})
    code = build_utils.badge({"name": "Code", "url": "https://github.com/a/b"})
    assert "fa-github" in code and ">GitHub</span>" in code
    pinned = build_utils.badge({"name": "Code", "url": "https://github.com/a/b/", "commit": "4e58aeb75c51"})
    assert ">4e58aeb</span>" in pinned and 'href="https://github.com/a/b/tree/4e58aeb75c51"' in pinned
    assert ">siplab.org</span>" in build_utils.badge({"name": "Project", "url": "https://www.siplab.org/p/x"})
    assert "link-badge-value" not in build_utils.badge({"name": "PDF", "url": "../../static/papers/a.pdf"})


def test_the_description_drops_citation_and_emphasis_marks():
    body = "A __filter__ [cite:@k1960] is **optimal** only for white noise. More.\n\n## A\n"
    assert build_projects._first_sentence(body) == "A filter is optimal only for white noise."


def test_a_reference_takes_the_letter_of_a_panel():
    floats = build_projects._Floats()
    html = build_projects._render_summary("![Two.](assets/img/a.png){#fig:a}\n\nIn \\ref{fig:a}b and \\ref{fig:a} alone.", floats)
    html = build_projects._resolve_refs(html, floats)
    assert '>Fig.&nbsp;1b</a> and <a' in html and '>Fig.&nbsp;1</a> alone' in html


def test_a_block_with_an_equation_is_a_box():
    html = build_projects._render_summary("> The formula:\n> \\begin{equation} x = 1 \\end{equation}")
    assert html.startswith('<div class="project-block formula"><p>The formula:')


def test_a_block_takes_several_paragraphs():
    html = build_projects._render_summary("> One\n> line.\n>\n> Two.")
    assert html == '<div class="project-block"><p>One line.</p><p>Two.</p></div>'


def test_a_card_moves_and_opens_the_still_figure():
    paper = {"title": "T", "image": "assets/img/a.png", "image_motion": "assets/img/a.gif", "image_caption": "C"}
    html = render_plain_publication(paper)
    assert '<source srcset="assets/img/a.png' in html and 'media="(prefers-reduced-motion: reduce)"' in html
    assert re.search(r'<img src="assets/img/a\.gif[^"]*" data-full="assets/img/a\.png', html)
    assert "<picture>" not in render_plain_publication({**paper, "image_motion": None})


def test_webp_copies_equal_their_png():
    from PIL import Image
    from builder.build_config import BASE_DIR
    for copy in (BASE_DIR / "assets" / "img").rglob("*.webp"):
        with Image.open(copy) as a, Image.open(copy.with_suffix(".png")) as b:
            assert a.convert("RGB").tobytes() == b.convert("RGB").tobytes(), copy.name


def test_web_image_prefers_the_webp_copy(tmp_path):
    from builder.build_utils import web_image
    (tmp_path / "a.png").write_bytes(b"png")
    assert web_image("a.png", tmp_path).startswith("a.png?v=")
    (tmp_path / "a.webp").write_bytes(b"webp")
    assert web_image("a.png", tmp_path).startswith("a.webp?v=")


def test_a_local_build_keeps_local_papers_off_the_blog_list():
    from builder.build_utils import load_data
    titles = [{b["title"] for b in load_data(local=on)["blogs"]["blogs"]} for on in (False, True)]
    assert titles[0] == titles[1]
