"""BibTeX records: arXiv's key and layout, and which record a paper publishes."""
import pytest
from hypothesis import given, strategies as st

from builder import bibtex

# (surname, year, title, authors, eprint, class, key) as https://arxiv.org/bibtex/<eprint> gave them on 2026-12-17.
ARXIV = [
    ("Doğan", "2026", "CoFINN: Conservation Flux Informed Neural Networks for Physics Problems Governed by Conservation Laws",
     "Adnan Harun Doğan and Mert Deniz and Hande Alemdar and Özgür Uğraş Baran", "2607.06587", "cs.CV",
     "doğan2026cofinnconservationfluxinformed"),
    ("Dogan", "2026", "FW-NKF: Frequency-Weighted Neural Kalman Filters",
     "Adnan Harun Dogan and Berken Utku Demirel and Christian Holz", "2606.02251", "cs.RO",
     "dogan2026fwnkffrequencyweightedneuralkalman"),
    ("Demirel", "2025",
     "Beyond Subjectivity: Continuous Cybersickness Detection Using EEG-based Multitaper Spectrum Estimation",
     "Berken Utku Demirel and Adnan Harun Dogan and Juliete Rossie and Max Moebus and Christian Holz",
     "2503.22024", "cs.HC", "demirel2025subjectivitycontinuouscybersicknessdetection"),
    ("Yavuz", "2024", "Bucketed Ranking-based Losses for Efficient Training of Object Detectors",
     "Feyza Yavuz and Baris Can Cam and Adnan Harun Dogan and Kemal Oksuz and Emre Akbas and Sinan Kalkan",
     "2407.14204", "cs.CV", "yavuz2024bucketedrankingbasedlossesefficient"),
]
PAPER = {"id": "p", "kind": "article", "date": "2023-06", "title": "A Dataset for the Detection of Misuse",
         "venue_detail": "(2), 383-388", "links": [{"name": "DOI", "url": "https://doi.org/10.1/x"}]}
PEOPLE = [("Sever", "Y. Sever"), ("Dogan", "Adnan Harun Dogan")]


@pytest.mark.parametrize("surname, year, title, authors, eprint, primary, key", ARXIV)
def test_key_and_layout_are_arxivs(surname, year, title, authors, eprint, primary, key):
    assert bibtex.key(surname, year, title) == key
    assert bibtex.entry("misc", key, [
        ("title", title), ("author", authors), ("year", year), ("eprint", eprint), ("archivePrefix", "arXiv"),
        ("primaryClass", primary), ("doi", None), ("url", f"https://arxiv.org/abs/{eprint}"),
    ]) == (f"@misc{{{key},\n      title={{{title}}}, \n      author={{{authors}}},\n      year={{{year}}},\n"
           f"      eprint={{{eprint}}},\n      archivePrefix={{arXiv}},\n      primaryClass={{{primary}}},\n"
           f"      url={{https://arxiv.org/abs/{eprint}}}, \n}}")


@given(st.text(), st.text(), st.text())
def test_key_is_lowercase_letters_and_digits(surname, year, title):
    key = bibtex.key(surname, year, title)
    assert all(c.isalnum() for c in key) and key == key.lower()


def test_record_is_built_from_the_fields():
    assert bibtex.record(PAPER, PEOPLE, "Journal of Examples", "4") == (
        "@article{sever2023datasetdetectionmisuse,\n"
        "      title={A Dataset for the Detection of Misuse}, \n"
        "      author={Y. Sever and Adnan Harun Dogan},\n"
        "      journal={Journal of Examples},\n"
        "      year={2023},\n"
        "      volume={4},\n"
        "      number={2},\n"
        "      pages={383--388},\n"
        "      doi={10.1/x},\n"
        "      url={https://doi.org/10.1/x}, \n"
        "}")


def test_a_stored_record_is_published_as_it_is():
    assert bibtex.record({**PAPER, "bibtex": "@misc{mine,\n}\n"}, PEOPLE, "Journal of Examples") == "@misc{mine,\n}"


def test_an_arxiv_paper_needs_its_arxiv_number():
    arxiv = {**PAPER, "links": [{"name": "arXiv", "url": "https://arxiv.org/abs/2407.14204"}]}
    with pytest.raises(SystemExit):
        bibtex.record(arxiv, PEOPLE, "arXiv")
    with pytest.raises(SystemExit):
        bibtex.record({**arxiv, "bibtex": "@misc{k,\n      eprint={2407.00000},\n}"}, PEOPLE, "arXiv")
    stored = "@misc{k,\n      eprint={2407.14204},\n}"
    assert bibtex.record({**arxiv, "bibtex": stored}, PEOPLE, "arXiv") == stored


def test_a_book_paper_names_its_series_publisher_and_editors():
    paper = {**PAPER, "kind": "chapter", "venue_detail": "pp. 3-9"}
    got = bibtex.record(paper, PEOPLE, "A Book", None, "(Notes, Vol. 7, pp. 3-9). Springer. ISBN 1", "In A. One & B. Two (Eds.),")
    for line in ("editor={A. One and B. Two}", "series={Notes}", "volume={7}", "pages={3--9}", "publisher={Springer}"):
        assert f"      {line},\n" in got
