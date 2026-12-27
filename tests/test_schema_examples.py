"""Every field a data/ or meta/ header example names exists in meta/schema.yaml."""
import re
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parent.parent
SCHEMA = yaml.safe_load((ROOT / "meta" / "schema.yaml").read_text())
YAML_LINE = re.compile(r"^\s*(- )?[\w-]+:|^\s*- ")


def header_example(path):
    """The YAML after `Example:` in a file's leading comment, up to the
    first line that is prose or no longer parses; None when there is none
    or the file is encrypted."""
    raw = path.read_bytes()
    if raw.startswith(b"\x00GITCRYPT"):
        return None
    lines, seen = [], False
    for line in raw.decode().splitlines():
        if not line.startswith("#"):
            break
        if not seen:
            seen = "Example:" in line
            continue
        if not YAML_LINE.match(line[1:]):
            break
        try:
            yaml.safe_load("\n".join(lines + [line[1:]]))
        except yaml.YAMLError:
            break
        lines.append(line[1:])
    return yaml.safe_load("\n".join(lines)) if lines else None


def unknown_keys(value, spec, path=""):
    """Paths of the mapping keys in `value` that `spec` does not name."""
    if isinstance(spec, str):
        for s in spec.split("|"):
            if s.startswith("list:") and isinstance(value, list):
                return [k for item in value for k in unknown_keys(item, s[5:], path + "[]")]
            if s.startswith("record:") and isinstance(value, dict):
                return unknown_keys(value, SCHEMA["records"][s[7:]], path)
        return []
    if "one_of" in spec:
        return min((unknown_keys(value, s, path) for s in spec["one_of"]), key=len)
    if not isinstance(value, dict):
        return []
    if "map" in spec:
        return [k for v in value.values() for k in unknown_keys(v, spec["map"], path + ".*")]
    fields = {k.rstrip("!"): s for k, s in spec.items()}
    return [k for name, v in value.items()
            for k in ([f"{path}.{name}"] if name not in fields else unknown_keys(v, fields[name], f"{path}.{name}"))]


@pytest.mark.parametrize("file", sorted(SCHEMA["files"]))
def test_header_example_names_only_schema_fields(file):
    example = header_example(ROOT / file)
    if example is None:
        pytest.skip(f"{file}: no example, or still encrypted")
    assert unknown_keys(example, SCHEMA["files"][file]) == []


def test_an_unknown_field_is_reported():
    spec = SCHEMA["files"]["data/extracurricular.yaml"]
    assert unknown_keys({"certificates": [{"name": "x", "issuer": "y"}]}, spec) == [".certificates[].issuer"]
