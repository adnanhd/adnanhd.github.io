"""Paper figures: which TikZ files and plot scripts the figure build makes."""
import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location("figure_build", Path(__file__).parent.parent / "figures" / "build.py")
build = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build)


def test_a_shared_style_file_is_not_a_figure(tmp_path, monkeypatch):
    for name in ("b.tex", "a.tex", "a-style.tex", "c.py", "notes.txt"):
        (tmp_path / name).write_text("")
    monkeypatch.setattr(build, "PAPERS", tmp_path)
    assert build.paper_figures() == ["a", "b", "c"]
