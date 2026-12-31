"""Checks of the footnotes that build_blogs merges and renumbers."""
import re

from builder.build_blogs import _merge_footnotes


def page(*notes):
    marks = "".join(f'<a href="#fn{i}" class="footnote-ref" id="fnref{i}" role="doc-noteref"><sup>{i}</sup></a> '
                    for i in range(1, len(notes) + 1))
    items = "\n".join(f'<li id="fn{i}"><p>{n}<a href="#fnref{i}" class="footnote-back" role="doc-backlink">b</a></p></li>'
                      for i, n in enumerate(notes, 1))
    return f'<p>{marks}</p><section id="footnotes" class="footnotes"><hr />\n<ol>\n{items}\n</ol>\n</section>'


def test_every_mark_has_its_note():
    for notes in (["a"], ["a", "b"], ["a", "b", "a"], ["a", "a"]):
        html = _merge_footnotes(page(*notes))
        kept = re.findall(r'<li id="fn(\d+)"><p>(\w)', html)
        assert [n for _, n in kept] == sorted(set(notes))
        assert set(re.findall(r'href="#fn(\d+)"', html)) == {i for i, _ in kept}
