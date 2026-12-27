"""Paper links: the names meta/schema.yaml allows, and the one order every page prints them in."""
import pytest
import yaml
from hypothesis import given, strategies as st

from builder.build_config import META_DIR
from builder.build_utils import PRINTED_LINKS, pdf_links, sort_links, web_links
from builder.schema import Invalid, Validator

SCHEMA = yaml.safe_load((META_DIR / "schema.yaml").read_text())
NAMES = SCHEMA["records"]["link"]["name!"][len("enum:"):].split(",")
VALIDATOR = Validator(SCHEMA, {})
LINKS = st.lists(st.fixed_dictionaries({"name": st.sampled_from(NAMES), "url": st.text(min_size=1)}))


@pytest.mark.parametrize("name", NAMES)
def test_schema_accepts_each_of_its_link_names(name):
    VALIDATOR.check("record:link", {"name": name, "url": "https://example.org"}, "link")


def test_schema_refuses_another_link_name():
    with pytest.raises(Invalid):
        VALIDATOR.check("record:link", {"name": "Website", "url": "https://example.org"}, "link")


@given(LINKS)
def test_sort_links_orders_by_name_and_keeps_every_link(links):
    out = sort_links(links)
    names = [ln["name"].casefold() for ln in out]
    assert names == sorted(names)
    assert sorted(map(repr, out)) == sorted(map(repr, links))


def test_web_links_put_bibtex_in_its_place():
    paper = {"id": "p", "bibtex": "@misc{p,\n}", "links": [{"name": "Code", "url": "c"}, {"name": "arXiv", "url": "a"}]}
    assert [ln["name"] for ln in web_links(paper)] == ["arXiv", "BibTeX", "Code"]
    assert web_links(paper, "../../")[1]["url"] == "../../static/bib/p.txt"
    assert [ln["name"] for ln in web_links({"id": "q", "links": paper["links"]})] == ["arXiv", "Code"]
    assert [ln["name"] for ln in web_links(paper, bibtex=False)] == ["arXiv", "Code"]


def test_a_file_of_the_site_is_relative_on_the_pages_and_full_in_the_pdfs():
    paper = {"id": "p", "links": [{"name": "PDF", "url": "static/papers/p.pdf"}, {"name": "DOI", "url": "https://doi.org/1"}]}
    assert [ln["url"] for ln in web_links(paper)] == ["https://doi.org/1", "static/papers/p.pdf"]
    assert [ln["url"] for ln in web_links(paper, "../../")] == ["https://doi.org/1", "../../static/papers/p.pdf"]
    assert pdf_links(paper, "https://example.org/") == [("PDF", "https://example.org/static/papers/p.pdf"),
                                                        ("DOI", "https://doi.org/1")]


def test_the_pdfs_print_only_their_own_link_names():
    assert PRINTED_LINKS <= set(NAMES)
    paper = {"id": "p", "links": [{"name": n, "url": f"https://example.org/{n}"} for n in NAMES]}
    assert {name for name, _ in pdf_links(paper, "https://example.org")} == PRINTED_LINKS
