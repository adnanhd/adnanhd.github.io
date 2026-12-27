"""The bullet width check of the CV page."""
from builder import check_lines




def test_every_bullet_fits_one_line_of_the_cv_page():
    from builder.build_utils import load_data
    assert check_lines.web_wrapped(load_data()) == []


def test_a_long_bullet_is_named_as_wrapping_on_the_cv_page():
    data = {"research": {"research": [{"id": "x", "bullets": ["short", "long words " * 20]}]}}
    assert [eid for eid, _, _ in check_lines.web_wrapped(data)] == ["x"]
