"""
Shared utilities: escaping, date parsing, author highlighting, data loading.
"""

import difflib
import hashlib
import itertools
import re
import sys
from datetime import date, datetime
from html import escape
from pathlib import Path

import yaml

from .build_config import BASE_DIR, AUTHOR_DISPLAY_NAME, AUTHOR_NAME, AUTHOR_NAME_ALT, DATA_DIR, META_DIR
from . import bibtex
from .schema import validate


# ---------------------------------------------------------------------------
# Text helpers
# ---------------------------------------------------------------------------

def file_hash(path, length=8):
    """Return a short content hash for cache busting."""
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()[:length]


def versioned(path, base=BASE_DIR):
    """A site-relative file path with its content hash as ?v=, so a browser
    fetches a changed file again; the path alone when the file is not there."""
    f = Path(base) / path
    return f"{path}?v={file_hash(f)}" if f.is_file() else path


def web_image(path, base=BASE_DIR):
    """A figure as a page loads it: its lossless .webp copy beside the .png
    when there is one (figures/build.py), versioned."""
    copy = Path(path).with_suffix(".webp")
    return versioned(copy.as_posix() if (Path(base) / copy).is_file() else path, base)


def esc(s):
    """HTML-escape a string."""
    if not s:
        return ""
    return escape(str(s))


def slugify(text):
    """URL slug from a title: 'Bucketed Ranking Loss' -> 'bucketed-ranking-loss'."""
    s = re.sub(r"[^\w\s-]", "", str(text).lower())
    return re.sub(r"[\s_-]+", "-", s).strip("-")


_HEADING = re.compile(r"<(h[2-4])(\s[^>]*)?>(.*?)</\1>", re.S)


def link_headings(html):
    """Give every h2 to h4 of a page body its own address, as figures have: an
    id from its text, unless it has one, and an empty link to that id, which
    the stylesheet lays over the heading. A reader view and a copy of the text
    hold the heading alone."""
    taken = set(re.findall(r'\sid="([^"]+)"', html))

    def linked(m):
        tag, attrs, said = m.group(1), m.group(2) or "", m.group(3)
        if 'class="heading-link"' in said:
            return m.group(0)
        known = re.search(r'\sid="([^"]+)"', attrs)
        name = known.group(1) if known else slugify(re.sub(r"<[^>]+>", "", said)) or "section"
        if not known:
            first, n = name, 2
            while name in taken:
                name, n = f"{first}-{n}", n + 1
            taken.add(name)
            attrs += f' id="{esc(name)}"'
        return f'<{tag}{attrs}>{said}<a class="heading-link" href="#{name}" aria-label="Link to this section"></a></{tag}>'

    return _HEADING.sub(linked, html)


_CONTENTS_ICON = (
    '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M1 2.5h2v2H1zm4 .25h10v1.5H5zM1 7h2v2H1zm4'
    ' .25h10v1.5H5zM1 11.5h2v2H1zm4 .25h10v1.5H5z"/></svg>')


def contents_html(html):
    """The contents of a page body as an icon that opens a list of its h2 and
    h3, each a link to the heading, for the right end of the line that leads
    back. `html` has been through link_headings. "" for a body without one."""
    heads = [(int(m.group(1)[1]), re.search(r'\sid="([^"]+)"', m.group(2)).group(1),
              re.sub(r"</?a\b[^>]*>", "", m.group(3)).strip())
             for m in _HEADING.finditer(html) if m.group(1) != "h4"]
    if not heads:
        return ""
    top = min(level for level, _, _ in heads)
    links = "".join(f'<a href="#{name}"{" class=" + chr(34) + "sub" + chr(34) if level > top else ""}>{said}</a>'
                    for level, name, said in heads)
    return (f'<details class="page-contents"><summary aria-label="Contents" title="Contents">{_CONTENTS_ICON}</summary>'
            f'<nav aria-label="Contents">{links}</nav></details>'
            # a choice, or a press anywhere else, closes the list
            '<script>addEventListener("click", (e) => { const d = document.querySelector(".page-contents"); '
            'if (d.open && (!d.contains(e.target) || e.target.closest("nav a"))) d.open = false; });</script>')


def highlight_author(text):
    """Bold the author's name in a text string. Input should already be escaped."""
    pattern = re.escape(esc(AUTHOR_NAME)) + "|" + re.escape(esc(AUTHOR_NAME_ALT))
    return _linkify_authors_html(re.sub(pattern, f"<strong>{esc(AUTHOR_NAME)}</strong>", text))


def highlight_author_span(text):
    """Wrap author name in span.author-me. Input should already be escaped."""
    pattern = re.escape(esc(AUTHOR_NAME)) + "|" + re.escape(esc(AUTHOR_NAME_ALT))
    return _linkify_authors_html(
        re.sub(pattern, f'<span class="author-me">{esc(AUTHOR_NAME)}</span>', text))


# ---------------------------------------------------------------------------
# Date parsing
# ---------------------------------------------------------------------------

MONTHS = {
    "Jan": 1, "Feb": 2, "Mar": 3, "Apr": 4, "May": 5, "Jun": 6,
    "Jul": 7, "Aug": 8, "Sep": 9, "Oct": 10, "Nov": 11, "Dec": 12,
    "January": 1, "February": 2, "March": 3, "April": 4,
    "June": 6, "July": 7, "August": 8, "September": 9,
    "October": 10, "November": 11, "December": 12,
    "Spring": 3, "Fall": 9,
}

MONTH_NAMES = [
    "", "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
]

SHORT_MONTH_NAMES = [
    "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
]


def format_date(value, short=False, day=True):
    """Render an ISO (full or partial) date as human-readable text.

    Defaults to long month names ('March 2025'); set short=True for
    three-letter month abbreviations ('Mar 2025'). Set day=False to drop
    the day component from full dates ('Mar 12, 2025' -> 'Mar 2025').
    'Present' is normalized; unknown strings (e.g. 'Spring 2019') pass
    through.
    """
    if value is None:
        return ""
    s = str(value).strip()
    if not s:
        return ""
    if s.lower() == "present":
        return "Present"
    names = SHORT_MONTH_NAMES if short else MONTH_NAMES
    # Datetime "YYYY-MM-DD HH:MM(:SS)" -> "Mon D, YYYY, HH:MM"
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})", s)
    if m and 1 <= int(m.group(2)) <= 12:
        base = f"{names[int(m.group(2))]} {int(m.group(3))}, {m.group(1)}"
        return f"{base}, {m.group(4)}:{m.group(5)}" if day else f"{names[int(m.group(2))]} {m.group(1)}"
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})$", s)
    if m and 1 <= int(m.group(2)) <= 12:
        if not day:
            return f"{names[int(m.group(2))]} {m.group(1)}"
        return f"{names[int(m.group(2))]} {int(m.group(3))}, {m.group(1)}"
    m = re.match(r"^(\d{4})-(\d{2})$", s)
    if m and 1 <= int(m.group(2)) <= 12:
        return f"{names[int(m.group(2))]} {m.group(1)}"
    if re.match(r"^\d{4}$", s):
        return s
    return s


def parse_date(date_str):
    """Parse a date string into a datetime for sorting."""
    if not date_str:
        return datetime(1970, 1, 1)
    s = str(date_str).strip()
    if s.lower() == "present":
        return datetime.now()

    # ISO datetime "YYYY-MM-DD HH:MM(:SS)"
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$", s)
    if m:
        return datetime(int(m.group(1)), int(m.group(2)), int(m.group(3)),
                        int(m.group(4)), int(m.group(5)), int(m.group(6) or 0))

    # ISO "YYYY-MM-DD" / "YYYY-MM"
    m = re.match(r"^(\d{4})-(\d{2})(?:-(\d{2}))?$", s)
    if m:
        return datetime(int(m.group(1)), int(m.group(2)), int(m.group(3) or 1))

    # Academic-year range "YYYY-YYYY" -> sort by the end year (when awarded)
    m = re.match(r"^(\d{4})-(\d{4})$", s)
    if m:
        return datetime(int(m.group(2)), 1, 1)

    # "Mon YYYY"
    m = re.match(r"^([A-Za-z]+)\s+(\d{4})$", s)
    if m:
        return datetime(int(m.group(2)), MONTHS.get(m.group(1), 1), 1)

    # "YYYY"
    m = re.match(r"^(\d{4})$", s)
    if m:
        return datetime(int(m.group(1)), 1, 1)

    # "DD Mon YYYY" or "DD Month YYYY"
    for fmt in ("%d %b %Y", "%d %B %Y"):
        try:
            return datetime.strptime(s, fmt)
        except ValueError:
            continue

    return datetime(1970, 1, 1)


# ---------------------------------------------------------------------------
# Data loading
# ---------------------------------------------------------------------------

YAML_FILES = [
    "bio", "education", "teaching", "experience",
    "research", "extracurricular", "publications",
    "blogs", "works", "social_posts",
]
BIBTEX_DIR = "static/bib"  # one plain-text record per paper, written by the build
META_FILES = ["venues", "authors", "courses", "institutions", "projects"]


def split_local(papers, local):
    """The papers of the public site, and the `local: true` ones, which only
    a --local build keeps, for pages under local/ that git ignores."""
    return ([p for p in papers if not p.get("local")],
            [p for p in papers if p.get("local")] if local else [])


def load_data(local=False):
    """Load all YAML data files from the data/ directory. `local` keeps the
    `local: true` papers, apart from the others, as publications.local_papers."""
    data = {}
    for name, path in ([(n, DATA_DIR / f"{n}.yaml") for n in YAML_FILES]
                       + [(n, META_DIR / f"{n}.yaml") for n in META_FILES]):
        try:
            with open(path) as f:
                data[name] = yaml.safe_load(f) or {}
        except FileNotFoundError:
            print(f"Warning: {path} not found, using empty data", file=sys.stderr)
            data[name] = {}
        except yaml.YAMLError as e:
            print(f"Error: {path} has invalid YAML: {e}", file=sys.stderr)
            sys.exit(1)
    validate(data, META_DIR / "schema.yaml")
    set_author_pool((data.get("authors") or {}).get("authors") or {})
    _normalize_publications(data)
    pubs = data.get("publications") or {}
    for p in pubs.get("papers") or []:  # a Code link with a commit opens the repository at it, everywhere
        for ln in p.get("links") or []:
            if ln.get("commit") and "/tree/" not in ln["url"]:
                ln["url"] = f"{ln['url'].rstrip('/')}/tree/{ln['commit']}"
    pubs["hidden"] = {p["id"] for p in pubs.get("papers") or [] if p.get("local")}
    pubs["papers"], pubs["local_papers"] = split_local(pubs.get("papers") or [], local)
    # the post of a `local: true` paper stays off the public lists and feed
    hidden_titles = {
        p["data"]["title"] for p in (yaml.safe_load(open(DATA_DIR / "publications.yaml")) or {}).get("papers") or []
        if p.get("local")}
    bd = data.get("blogs") or {}
    bd["blogs"] = [b for b in bd.get("blogs") or [] if b.get("title") not in hidden_titles]
    _letter_labels(pubs["papers"])
    _normalize_sections(data)
    _normalize_coursework(data)
    orgs = (data.get("institutions") or {}).get("institutions") or {}
    for aff in (data.get("bio") or {}).get("affiliations") or []:
        aff["institution"] = _org(orgs, aff.get("org"), "bio.yaml: affiliations")["name"]
    _normalize_keywords(data)
    for w in (data.get("works") or {}).get("works") or []:
        if not w.get("id"):
            sys.exit(f"works.yaml: {w.get('title')!r} has no id (its project-page slug)")
    bd = data.get("blogs") or {}
    tree = bd.get("tag_tree") or {}
    known = set(tree) | {c for v in tree.values() for c in (v or [])}
    for b in bd.get("blogs") or []:
        for tag in b.get("tags") or []:
            if tag not in known:
                sys.exit(f"blogs.yaml: {b.get('title')!r}: tag {tag!r} is not in tag_tree")
    for h in (data.get("extracurricular") or {}).get("honors") or []:
        _normalize_award(h, orgs, "extracurricular.yaml")
    for c in (data.get("extracurricular") or {}).get("certificates") or []:
        _normalize_certificate(c, orgs)
    return data


def _issuer(a, orgs):
    """An award's or certificate's `org`: a key of meta/institutions.yaml
    gives `name (short)` and the institution's logo, any other value is
    the issuer's plain name. Sets the derived `organization`."""
    org = a.get("org")
    if org in orgs:
        a["organization"] = _org_plain(orgs[org])
        if orgs[org].get("logo"):
            a.setdefault("logo", orgs[org]["logo"])
    elif org:
        a["organization"] = org


def _normalize_certificate(c, orgs):
    """A certificate: its issuer, `expires` after `date`, and a warning on
    stderr once it has expired."""
    _issuer(c, orgs)
    if c.get("expires"):
        if parse_date(c["expires"]) <= parse_date(c["date"]):
            sys.exit(f"extracurricular.yaml: certificate {c['name']!r}: expires {c['expires']} is not after {c['date']}")
        if parse_date(c["expires"]) < datetime.now():
            print(f"Warning: extracurricular.yaml: certificate {c['name']!r} expired on {c['expires']}", file=sys.stderr)


def certificate_line(c):
    """The plain text both CVs print for a certificate: score,
    organization, month taken and the last valid month."""
    parts = [c.get("score"), c.get("organization"), format_date(c.get("date"), day=False)]
    if c.get("expires"):
        parts.append("valid until " + format_date(c["expires"], day=False))
    return ", ".join(p for p in parts if p)


def linked(item):
    """A skills item, plain text or {name, url}, as markdown text."""
    return f"[{item['name']}]({item['url']})" if isinstance(item, dict) else item


def _span(value, where):
    """ISO interval 2022-09-12/2025-01-10 (open end `..`) -> (start, end)."""
    m = re.match(r"^(\d{4}-\d{2}(?:-\d{2})?)/(\d{4}-\d{2}(?:-\d{2})?|\.\.)$", str(value))
    if not m:
        sys.exit(f"{where}: dates {value!r} is not START/END or START/..")
    return m.group(1), "Present" if m.group(2) == ".." else m.group(2)


def _show(item, where):
    """`show: [...]` -> the set of its tokens."""
    show = item.pop("show", None)
    if not isinstance(show, list):
        sys.exit(f"{where}: show {show!r} must be a list")
    return set(show)


def _org(orgs, key, where):
    org = orgs.get(key)
    if org is None:
        sys.exit(f"{where}: org {key!r} is not a key in meta/institutions.yaml")
    return org


def _org_line(orgs, key):
    """The card line: `name ([short](url)), <parent short or name>`."""
    o = orgs[key]
    line = o["name"]
    if o.get("short"):
        line += f" ([{o['short']}]({o['url']}))" if o.get("url") else f" ({o['short']})"
    if o.get("parent"):
        p = _org(orgs, o["parent"], f"meta/institutions.yaml: {key}")
        line += f", {p.get('short') or p['name']}"
    return line


def _org_plain(o):
    """The plain form for awards: `name (short)`."""
    return f"{o['name']} ({o['short']})" if o.get("short") else o["name"]


def _normalize_sections(data):
    """Hoist the `data` record of education / experience / research /
    teaching entries into flat fields; `show` sets the timeline and resume
    flags, `dates` the start_date / end_date."""
    orgs = (data.get("institutions") or {}).get("institutions") or {}
    for section in ("education", "experience", "research", "teaching"):
        for item in (data.get(section) or {}).get(section) or []:
            where = f"{section}.yaml: {item.get('id')}"
            if "meta" in item:
                sys.exit(f"{where}: `meta` is gone; flags go in `show`, the rest beside `data`")
            for k, v in (item.pop("data", None) or {}).items():
                item.setdefault(k, v)
            show = _show(item, where)
            item["timelined"], item["resume"] = "timeline" in show, "resume" in show
            if item.get("dates"):
                item["start_date"], item["end_date"] = _span(item.pop("dates"), where)
            _normalize_people_and_load(item, data, section)
            key = item.pop("org", None)
            org = _org(orgs, key, where)
            item["institution" if section == "education" else "company"] = _org_line(orgs, key)
            # The parts the CV prints separately: the unit's linked short name
            # and the institution it belongs to.
            short = org.get("short") or org["name"]
            item["org_short"] = f"[{short}]({org['url']})" if org.get("url") else short
            parent = _org(orgs, org["parent"], where) if org.get("parent") else org
            item["org_parent"] = parent.get("short") or parent["name"]
            item["org_parent_name"] = parent["name"]
            # The unit alone, `name ([short](url))`, without its parent.
            item["org_unit"] = (f"{org['name']} ([{org['short']}]({org['url']}))" if org.get("short") and org.get("url")
                                else f"{org['name']} ({org['short']})" if org.get("short") else org["name"])
            pkey = item.pop("project", None)
            if pkey:
                proj = ((data.get("projects") or {}).get("projects") or {}).get(pkey)
                if proj is None:
                    sys.exit(f"{where}: project {pkey!r} is not a key in meta/projects.yaml")
                item["project"] = proj
                head = f"{proj['name']} ([{proj['short']}]({proj['url']}))" if proj.get("url") else f"{proj['name']} ({proj['short']})"
                item["company"] = f"{head}, {item['org_parent']}"
                if proj.get("logo"):
                    item["logo"] = proj["logo"]
            if item.get("links"):
                item["links"] = sort_links(item["links"])
            for k in ("location", "logo"):
                if org.get(k):
                    item.setdefault(k, org[k])
            item["place"] = _place(parent, item.get("location", ""))
            item["place_inst"] = _place_inst(parent, item.get("location", ""))
            if org.get("url"):
                item.setdefault("logo_link", org["url"])
            if section == "teaching":
                _normalize_teaching(item, (data.get("courses") or {}).get("courses") or {})
            # A co-advisor folds into the advisor line everywhere.
            if item.get("co_advisor"):
                item["advisor"] = (
                    f"{item.get('advisor', '')}, Co-advisor: {item.pop('co_advisor')}".lstrip(", "))


def _place(inst, location):
    """The place column of an entry (CV PDF, resume): the city and country
    only (Ankara, Turkey; Zürich, Switzerland; Irvine, California, USA);
    the institution is already named in the entry's own lines."""
    return str(location)


def _place_inst(inst, location):
    """The place with the institution first, for entries whose own lines
    name only the unit (employment): the institution's short form, then
    the location without its city when the name already carries it:
    METU, Ankara, Turkey; ETH Zürich, Switzerland; UC Irvine, California, USA."""
    short = inst.get("place_name") or inst.get("short") or inst["name"]
    parts = [p for p in str(location).split(", ") if p]
    if parts and (parts[0] in inst["name"] or parts[0] in short):
        parts = parts[1:]
    return ", ".join([short] + parts)


_LOGO_ASPECT = {}


def logo_size(logo, max_w, max_h, side, k=0.3):
    """(width, height) in px that gives every logo the area of a side x side
    square, kept inside max_w x max_h: a wide wordmark comes out wider and
    flatter, a square emblem stays square, so no logo looks bigger than the
    rest."""
    if logo not in _LOGO_ASPECT:
        from PIL import Image
        with Image.open(BASE_DIR / logo) as im:
            _LOGO_ASPECT[logo] = im.width / im.height
    r = _LOGO_ASPECT[logo]
    # k = 0.5 would give every logo the same area; 0.3 lets a wide wordmark
    # keep more height so it stays legible next to square emblems.
    h = side / r ** k
    w = h * r
    k = min(1.0, max_w / w, max_h / h)
    return round(w * k), round(h * k)


def _months(start, end):
    """Inclusive month count between two ISO dates ('Present' is today)."""
    def ym(s):
        if str(s).lower() == "present":
            d = date.today()
            return d.year, d.month
        y, m = str(s).split("-")[:2]
        return int(y), int(m)
    (y0, m0), (y1, m1) = ym(start), ym(end)
    return (y1 - y0) * 12 + (m1 - m0) + 1


def _duration(start, end):
    """Length of a finished position. Month-precision dates count whole
    months, inclusive; day-precision dates (2025-04-19/2025-09-25) count
    the days, in weeks under three months."""
    if re.match(r"^\d{4}-\d{2}-\d{2}$", str(start)) and re.match(r"^\d{4}-\d{2}-\d{2}$", str(end)):
        days = (date.fromisoformat(str(end)) - date.fromisoformat(str(start))).days
        if days < 90:
            return f"{round(days / 7)} weeks"
        n = round(days / 30.44)
    else:
        n = _months(start, end)
    return f"{n} months" if n < 18 else f"{round(n / 12)} years"


def _normalize_people_and_load(item, data, section):
    """Advisor keys -> the advisor line (titles from meta/authors.yaml, a
    co-advisor appended); load / hours / remote / course -> the commitment
    line, with the duration of a finished position derived from its dates."""
    pool = (data.get("authors") or {}).get("authors") or {}

    def people(keys):
        out = []
        for k in keys:
            a = pool.get(k)
            if not a or not a.get("title"):
                sys.exit(f"{section}.yaml: {item.get('id')}: advisor {k!r} needs a key with a title in meta/authors.yaml")
            out.append(f"{a['title']} {a['name']}")
        return ", ".join(out)
    if item.get("advisors"):
        item["advisor"] = people(item.pop("advisors"))
    if item.get("co_advisors"):
        item["co_advisor"] = people(item.pop("co_advisors"))

    parts = []
    if item.pop("remote", False):
        parts.append("Remote")
    load, hours = item.pop("load", None), item.pop("hours", None)
    if load == "full-time":
        parts.append("Full-time" if not parts else "full-time")
    elif load:
        sys.exit(f"{section}.yaml: {item.get('id')}: load {load!r} is not full-time")
    if hours:
        parts.append(f"{hours} hours/week")
    course = item.pop("course", None)
    if course:
        c = ((data.get("courses") or {}).get("courses") or {}).get(course)
        if not c:
            sys.exit(f"{section}.yaml: {item.get('id')}: course {course!r} is not a key in meta/courses.yaml")
        parts.append(f"{c['code']} term project")
    end = item.get("end_date")
    if parts and item.get("start_date") and end and str(end).lower() != "present" and section != "teaching":
        parts.append(_duration(item["start_date"], end))
    if parts:
        item["commitment"] = ", ".join(parts)

    if isinstance(item.get("thesis"), str):
        papers = {p.get("id"): p for p in (data.get("publications") or {}).get("papers") or []}
        paper = papers.get(item["thesis"])
        if not paper:
            sys.exit(f"{section}.yaml: {item.get('id')}: thesis {item['thesis']!r} is not a paper id in publications.yaml")
        link = next((l["url"] for l in paper.get("links") or [] if l.get("name") == "Thesis"), None)
        item["thesis"] = {"title": paper["title"], **({"url": link} if link else {})}
    thesis = item.get("thesis") or {}
    if thesis.get("url"):
        item.setdefault("link", thesis["url"])

    orgs = (data.get("institutions") or {}).get("institutions") or {}
    for a in item.get("awards") or []:
        _normalize_award(a, orgs, f"{section}.yaml: {item.get('id')}")


def _normalize_award(a, orgs, where):
    """An award or honor: `show` -> the resume / timelined flags; `org` ->
    organization (and logo); an ISO year range 2022/2023 -> the 2022-2023
    the renderers print."""
    show = _show(a, f"{where}: {a.get('name')}")
    a["resume"] = "resume" in show
    a["timelined"] = "timeline" in show
    _issuer(a, orgs)
    m = re.match(r"^(\d{4})/(\d{4})$", str(a.get("date", "")))
    if m:
        a["date"] = f"{m.group(1)}-{m.group(2)}"


_SMALL_WORDS = {"and", "through", "of", "for", "the", "a", "in", "on"}


def _title_case(phrase):
    words = []
    for i, w in enumerate(phrase.split()):
        if i and w in _SMALL_WORDS:
            words.append(w)
        else:
            words.append("-".join(p[:1].upper() + p[1:] for p in w.split("-")))
    return " ".join(words)


def _normalize_keywords(data):
    """bio.yaml research_keywords (group -> phrases) -> derived.keywords,
    the flat list cv.pdf prints, and derived.research_areas, one resume
    line per group titled by coursework_groups.<group>.resume, with the
    group's course topics first."""
    bio = data.get("bio") or {}
    kw = bio.get("research_keywords") or {}
    groups = bio.get("coursework_groups") or {}
    derived = data.setdefault("derived", {})
    derived["keywords"], derived["research_areas"] = [], {}
    for g, phrases in kw.items():
        derived["keywords"] += phrases
        derived["research_areas"][groups[g]["resume"]] = [_title_case(p) for p in (groups[g].get("topics") or []) + phrases]


def _normalize_coursework(data):
    """Collect each degree's `coursework` (group -> course keys) into
    derived.coursework (group title -> course lines) and
    derived.coursework_areas (group title -> resume area), in the order
    of bio.yaml coursework_groups."""
    bio = data.get("bio") or {}
    groups = bio.get("coursework_groups") or {}
    pool = (data.get("courses") or {}).get("courses") or {}
    lines = {}
    for edu in (data.get("education") or {}).get("education") or []:
        for g, keys in (edu.pop("coursework", None) or {}).items():
            if g not in groups:
                sys.exit(f"education.yaml: {edu.get('id')}: coursework group {g!r} is not in bio.yaml coursework_groups")
            for k in keys:
                c = pool.get(k)
                if not c:
                    sys.exit(f"education.yaml: {edu.get('id')}: course {k!r} is not a key in meta/courses.yaml")
                lines.setdefault(g, []).append(f"{c['name']} ([{c['code']}]({c['url']}))")
    derived = data.setdefault("derived", {})
    derived["coursework"] = {groups[g]["title"]: lines[g] for g in groups if g in lines}
    derived["coursework_areas"] = {groups[g]["title"]: groups[g]["resume"] for g in groups if g in lines}


# A term's first and last month; fall runs into January of the next year.
_TERM_MONTHS = {"spring": ((0, 2), (0, 6)), "summer": ((0, 7), (0, 8)), "fall": ((0, 10), (1, 1))}


def _term_bounds(term):
    m = re.match(r"^(\d{4})-(spring|summer|fall)$", str(term))
    if not m:
        sys.exit(f"teaching.yaml: term {term!r} is not YYYY-spring|summer|fall")
    y = int(m.group(1))
    (dy0, m0), (dy1, m1) = _TERM_MONTHS[m.group(2)]
    return f"{y + dy0}-{m0:02d}", f"{y + dy1}-{m1:02d}"


def _term_label(term):
    year, season = str(term).split("-")
    return f"{season.capitalize()} {year}"


def _normalize_teaching(item, pool):
    """Resolve `courses: [{course, terms}]` against meta/courses.yaml into
    the course lines the renderers print (newest term first), and derive
    start_date / end_date (ISO) and date_label (a term range) from the
    terms; the end is Present while the last term is still running."""
    rows = []
    for c in item.pop("courses", None) or []:
        info = pool.get(c.get("course"))
        if not info:
            sys.exit(f"teaching.yaml: {item.get('id')}: course {c.get('course')!r} is not a key in meta/courses.yaml")
        terms = sorted(c.get("terms") or [], key=lambda t: _term_bounds(t)[0])
        rows.append((_term_bounds(terms[-1])[0], info, terms))
    rows.sort(key=lambda r: r[0], reverse=True)
    item["bullets"] = [f"[{i['code']}]({i['url']}) - {i['name']} ({', '.join(_term_label(t) for t in ts)})"
                       for _, i, ts in rows]
    every = sorted({t for _, _, ts in rows for t in ts}, key=lambda t: _term_bounds(t)[0])
    first, last = every[0], every[-1]
    item["start_date"] = _term_bounds(first)[0]
    running = _term_bounds(last)[1] >= date.today().strftime("%Y-%m")
    item["end_date"] = "Present" if running else _term_bounds(last)[1]
    item["date_label"] = f"{_term_label(first)} - {'Present' if running else _term_label(last)}"


def _sentence_case(title, proper):
    """APA sentence case: lowercase everything except the first word, the
    word after a colon, acronyms / mixed-case words (EEG, CoFINN), and
    the proper nouns listed in publications.yaml."""
    out, cap_next = [], True
    for tok in str(title).split(" "):
        parts = []
        for part in tok.split("-"):
            core = re.sub(r"[^\w]", "", part)
            if core in proper or any(c.isupper() for c in core[1:]):
                parts.append(part)
            else:
                parts.append(part.lower())
        w = "-".join(parts)
        if cap_next and w:
            w = w[0].upper() + w[1:]
        cap_next = w.endswith(":")
        out.append(w)
    return " ".join(out)


def _join_authors(names):
    """["A, B.", "C, D."] -> "A, B., & C, D." (APA ampersand form)."""
    names = [str(n) for n in names]
    if len(names) <= 1:
        return "".join(names)
    return ", ".join(names[:-1]) + ", & " + names[-1]


def _site_file(url):
    """True for a link to a file of this site (static/papers/x.pdf)."""
    return not re.match(r"(https?|mailto):", url)


def sort_links(links):
    """Links in the order of their names, letter case ignored."""
    return sorted(links, key=lambda ln: ln["name"].casefold())


def web_links(paper, root="", bibtex=True):
    """A paper's links for a web page that reaches the site root through
    `root`, the link to its BibTeX record among them unless `bibtex` is
    False (a page that prints the record itself)."""
    links = [{**ln, "url": root + ln["url"]} if _site_file(ln["url"]) else ln for ln in paper.get("links") or []]
    if bibtex and paper.get("bibtex"):
        links.append({"name": "BibTeX", "url": f"{root}{BIBTEX_DIR}/{paper['id']}.txt"})
    return sort_links(links)


# The link names the CV and resume PDFs print; any other name is for the web pages only.
PRINTED_LINKS = {"DOI", "ISBN", "arXiv", "PDF", "Thesis", "Code", "Data"}


def pdf_links(paper, site):
    """A paper's (name, address) pairs for the CV and resume PDFs: the
    printed names only, a file of this site with its full address."""
    return [(ln["name"], f"{site.rstrip('/')}/{ln['url']}" if _site_file(ln["url"]) else ln["url"])
            for ln in paper.get("links") or [] if ln["name"] in PRINTED_LINKS]


def paper_groups(data):
    """(heading, papers) of each group of the CV's list, newest first."""
    groups = {"Selected publications": [], "Other publications": [], "Theses": []}
    for p in sorted((data.get("publications") or {}).get("papers", []),
                    key=lambda p: -parse_date(p.get("date")).toordinal()):
        groups["Theses" if p.get("kind") == "thesis" else
               "Selected publications" if p.get("selected") else "Other publications"].append(p)
    return [(heading, group) for heading, group in groups.items() if group]


def section_runs(names, texts):
    """The section NAMES in order, those of `texts` that stand side by side as
    one list: they make one section."""
    for is_text, run in itertools.groupby(names, texts.__contains__):
        yield from [list(run)] if is_text else run


def apa_year(paper):
    """What APA puts after the authors: the year, or `in press`."""
    return "in press" if paper.get("in_press") else str(paper.get("date", ""))[:4]


def cite(text, data, mark):
    """TEXT with the labels of the papers [@id] in parentheses, those side by
    side in one pair, each label as mark(id, label)."""
    labels = {p["id"]: p["label"] for p in (data.get("publications") or {}).get("papers", [])}
    hidden = (data.get("publications") or {}).get("hidden") or set()

    def group(m):
        ids = [pid for pid in re.findall(r"[\w-]+", m[0]) if pid not in hidden or pid in labels]
        return f" ({'; '.join(map(one, ids))})" if ids else ""

    def one(pid):
        if pid not in labels:
            near = difflib.get_close_matches(pid, labels, 1)
            sys.exit(f"bio.yaml texts: no paper {pid}" + (f"; the closest is {near[0]}" if near else ""))
        return mark(pid, labels[pid])
    # a citation of a `local: true` paper drops out of the public site
    return re.sub(r" ?(?:\[@[\w-]+\])+", group, text)


def _letter_labels(papers):
    """Papers of one venue and year take a letter, the oldest `a`: CVPR 2026a.
    A submitted paper has no venue to tell apart, so it takes none."""
    same = {}
    for p in sorted(papers, key=lambda p: parse_date(p.get("date")).toordinal()):
        if p["stage"] != "submitted":
            same.setdefault(p["label"], []).append(p)
    for group in same.values():
        if len(group) > 1:
            for i, p in enumerate(group):
                p["label"] += ("" if p["label"][-1].isdigit() else " ") + chr(ord("a") + i)


def _paper_link(paper, names):
    for name in names:
        for ln in paper.get("links") or []:
            if ln.get("name") == name:
                return ln["url"]
    return None


def _news_text(paper, entry, venue_key, item, pid):
    """The generated line for an `accepted` or `preprint` news item."""
    title = paper.get("short_title") or paper["title"]
    topic = item.get("topic") or paper.get("topic")
    on = f" on {topic}" if topic else ""
    year = str(item.get("date") or paper.get("date", ""))[:4]
    if item["event"] == "preprint":
        url = _paper_link(paper, ["arXiv"])
        if not url:
            sys.exit(f"publications.yaml: {pid}: a preprint news item needs an arXiv link")
        return f'Our preprint "[{title}]({url})"{on} is on arXiv'
    url = _paper_link(paper, ["arXiv", "DOI", "PDF"])
    if not url:
        sys.exit(f"publications.yaml: {pid}: accepted news needs an arXiv, DOI or PDF link")
    if not entry or not entry.get("short"):
        sys.exit(f"publications.yaml: {pid}: accepted news needs a venue from meta/venues.yaml")
    city = item.get("where") or (entry.get("cities") or {}).get(int(year)) if year.isdigit() else None
    if not city:
        sys.exit(f"publications.yaml: {pid}: no city for {venue_key} {year}; add venues.{venue_key}.cities.{year} or where:")
    return f'Our paper "[{title}]({url})"{on} accepted at **{entry["short"]} {year}** in {city}'


def _plain_lead(body):
    """The opening sentences of a paper page body, up to 400 characters, as plain text."""
    para = []
    for line in (body or "").splitlines():
        t = line.strip()
        if t and t[0] not in "#!|->":
            para.append(t)
        elif para:
            break
    text = re.sub(r"\s*\[cite:[^\]]*\]", "", " ".join(para))
    text = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"\\[()]|\*\*|__|==|\*", "", text).strip()
    out = ""
    for sent in re.split(r"(?<=\.) ", text):
        if out and len(out) + len(sent) > 400:
            break
        out = f"{out} {sent}".strip()
    return out


def _normalize_paper_news(paper, entry, venue_key):
    """`news: true` -> one generated item at the paper's date (accepted when
    published, preprint when a preprint, nothing while submitted); a list
    keeps free {date, text} items and expands {date, event, where, topic}."""
    pid = paper.get("id")
    news = paper.get("news")
    if news is True:
        event = {"published": "accepted", "preprint": "preprint"}.get(paper.get("stage"))
        news = [{"date": paper.get("date"), "event": event}] if event else []
    elif news is False or news is None:
        news = []
    out = []
    for item in news:
        if "event" in item:
            out.append({"date": item["date"], "text": _news_text(paper, entry, venue_key, item, pid)})
        else:
            out.append(item)
    year = str(paper.get("date", ""))[:4]
    cities = (entry or {}).get("cities") or {}
    if year.isdigit() and cities.get(int(year)):
        paper["city"] = cities[int(year)]
    for item in out:
        city = item.get("where") or (cities.get(int(year)) if year.isdigit() else None)
        topic = item.get("topic") or paper.get("topic")
        item["note"] = _plain_lead(paper.get("body")) or ". ".join(
            x for x in (paper.get("title"), topic and f"On {topic}", city) if x)
    paper["news"] = out


def _normalize_publications(data):
    """Expand the publication grammar (see the header of
    data/publications.yaml) into the flat fields the renderers consume:
    hoist `data`, turn `show` into the front / selected / resume /
    timelined flags, resolve author keys against meta/authors.yaml and
    join them, derive the sentence-case APA title, and resolve `venue`
    (or, for a submitted paper, `target`) against meta/venues.yaml into
    venue / venue_short / venue_link / venue_prefix / venue_detail."""
    keys = (data.get("authors") or {}).get("authors") or {}
    pool = (data.get("venues") or {}).get("venues") or {}
    proper = set((data.get("publications") or {}).get("proper_nouns") or [])
    orgs = (data.get("institutions") or {}).get("institutions") or {}
    for paper in (data.get("publications") or {}).get("papers") or []:
        pid = paper.get("id")
        for a in paper.get("awards") or []:
            _issuer(a, orgs)
        for k, v in (paper.pop("data", None) or {}).items():
            paper.setdefault(k, v)
        paper.setdefault("stage", "published")
        # An accepted paper is a published one dated ahead: it shows
        # "Accepted" until its date, then reads as published.
        # One in press has no year yet; apa_year says so.
        paper["in_press"] = paper["stage"] == "in_press"
        if paper["stage"] in ("accepted", "in_press"):
            paper["stage"] = "published"
        show = paper.pop("show")
        paper["front"] = "front" in show
        paper["resume"] = "resume" in show
        paper["timelined"] = "timeline" in show

        names, people = [], []
        for a in paper.get("authors") or []:
            if "," in a:
                names.append(a)
                surname, given = a.split(", ", 1)
                people.append((surname, f"{given} {surname}", ""))
            elif a in keys:
                names.append(keys[a]["apa"])
                people.append((keys[a]["apa"].split(",")[0], keys[a]["name"],
                               keys[a].get("site") or keys[a].get("scholar") or ""))
            else:
                sys.exit(f"publications.yaml: {pid}: author {a!r} is neither an APA string nor a key in authors.yaml")
        paper["authors"] = _join_authors(names)
        # full names in order, each with the author's own page, for a paper page
        paper["author_list"] = [{"name": full, "url": url} for _, full, url in people]
        people = [(surname, full) for surname, full, _ in people]
        if paper.get("title"):
            paper.setdefault("title_apa", _sentence_case(paper["title"], proper))

        if paper["stage"] == "submitted" and paper.get("venue"):
            sys.exit(f"publications.yaml: {pid}: a submitted paper names its target, not a venue")
        # A submitted paper is listed under its target; any other paper
        # under the venue it appeared in.
        raw = paper.get("target") if paper["stage"] == "submitted" else paper.get("venue")
        spec = raw if isinstance(raw, dict) else {}
        key = spec.get("id") if spec else raw
        entry = pool.get(key) if isinstance(key, str) else None
        for k, v in (("venue or target", key), ("target", paper.get("target"))):
            if isinstance(v, str) and v not in pool:
                sys.exit(f"publications.yaml: {pid}: {k} {v!r} is not a key in venues.yaml")

        name = spec.get("name") or (entry or {}).get("name") or (key if isinstance(key, str) else "")
        for ln in paper.get("links") or []:
            if _site_file(ln["url"]) and not (BASE_DIR / ln["url"].split("#")[0]).is_file():
                sys.exit(f"publications.yaml: {pid}: link {ln['url']!r} is not a file of the site")
        if paper.get("links"):
            paper["links"] = sort_links(paper["links"])
        # BibTeX names the volume the paper is in (apa_name) when there is one.
        official = spec.get("apa_name") or ""
        cited_in = name if official[:1] in ("", "[") else official
        if spec.get("volume"):
            name = f"{name}, {spec['volume']}"
        if name:
            paper["venue"] = name
        if spec.get("prefix"):
            paper["venue_prefix"] = spec["prefix"]
        if spec.get("detail"):
            paper["venue_detail"] = spec["detail"]
        if paper["stage"] != "submitted":
            paper["bibtex"] = bibtex.record(
                paper, people, cited_in, spec.get("volume"),
                spec.get("apa_detail") or spec.get("detail") or "", spec.get("prefix") or "")
        # The APA reference names the proceedings volume, not the meeting:
        # apa_name / apa_prefix / apa_detail override the venue in the
        # reference lists (CV PDF, web CV) and leave the cards alone.
        for k in ("apa_name", "apa_prefix", "apa_detail"):
            if spec.get(k):
                paper[f"venue_{k}"] = spec[k]
        if spec.get("apa_name") and spec.get("volume"):
            paper["venue_apa_name"] = f"{spec['apa_name']}, {spec['volume']}"
        link = spec.get("url") or (entry or {}).get("url")
        if link:
            paper.setdefault("venue_link", link)
        if (entry or {}).get("double_blind"):
            paper["venue_double_blind"] = True
        if "selected" not in paper:
            paper["selected"] = bool((entry or {}).get("selected"))

        if not paper.get("venue_short"):
            if spec.get("short"):
                year = str(paper.get("date", ""))[:4]
                paper["venue_short"] = f"{spec['short']} {year}" if year else spec["short"]
            elif entry and entry.get("short"):
                yy = str(paper.get("date", ""))[:4][-2:]
                if entry.get("short_year") is False or not yy:
                    paper["venue_short"] = entry["short"]
                else:
                    paper["venue_short"] = f"{entry['short']}'{yy}"
        # What a citation prints: the venue without its sponsor, and the year.
        if paper["stage"] == "submitted":
            paper["label"] = "submitted"  # the target stays unnamed
        else:
            short = spec.get("short") or (entry or {}).get("short") or ""
            label = spec.get("label") or (entry or {}).get("label") or short.split("/")[-1]
            paper["label"] = f"{label} {str(paper.get('date', ''))[:4]}"
        _normalize_paper_news(paper, entry, key)


# ---------------------------------------------------------------------------
# Author pool - names in `authors` strings that should carry links
# ---------------------------------------------------------------------------

_AUTHOR_POOL = {}


def set_author_pool(pool):
    """Index the pool by APA form; an author's link is the first of site,
    scholar, github."""
    global _AUTHOR_POOL
    _AUTHOR_POOL = {}
    for v in pool.values():
        link = v.get("site") or v.get("scholar") or v.get("github")
        if link:
            _AUTHOR_POOL[v["apa"]] = {**v, "link": link}


def get_author_pool():
    return _AUTHOR_POOL


def get_name_links():
    """Full name -> link, for advisor strings ("Prof. Dr. Sinan Kalkan")."""
    return {v["name"]: v["link"] for v in _AUTHOR_POOL.values() if v.get("name")}


def linkify_names_html(html):
    """Wrap pool full names in plain anchors. Input is already-escaped
    HTML that contains no anchors of its own."""
    for name, url in get_name_links().items():
        needle = esc(name)
        if needle in html:
            html = html.replace(
                needle,
                f'<a href="{esc(url)}" target="_blank" rel="noopener noreferrer">{needle}</a>')
    return html


def _linkify_authors_html(text):
    """Wrap pool author names (already-escaped text) in understated links
    to their Google Scholar profiles; an author without one stays plain."""
    for apa, info in _AUTHOR_POOL.items():
        needle = esc(apa)
        if info.get("scholar") and needle in text:
            text = text.replace(
                needle,
                f'<a href="{esc(info["scholar"])}" class="author-link" '
                f'target="_blank" rel="noopener noreferrer">{needle}</a>',
            )
    return text


# The right half of a paper link's badge: its colour, and the pattern that
# reads the identifier out of the address.
_BADGES = {
    "arXiv": ("#b31b1b", r"arxiv\.org/abs/([\w.]+)"),
    "DOI": ("#007ec6", r"doi\.org/(10\.\S+)"),
    "OpenReview": ("#8c1b13", r"openreview\.net/forum\?id=([\w-]+)"),
    "Code": ("#181717", None),
}


def badge(link):
    """A paper link as the two-part badge of a repository page: its name on
    the left, on the right the identifier its address carries (arXiv number,
    DOI, forum id), the commit a Code link records, or else its host, in the
    service's colour. A link with a commit opens the repository at it."""
    name, url = link["name"], link["url"]
    commit = link.get("commit", "")
    colour, pattern = _BADGES.get(name, ("#4c6a85", None))
    found = re.search(pattern, url) if pattern else None
    host = re.sub(r"^www\.", "", re.sub(r"^https?://([^/]+).*", r"\1", url)) if url.startswith("http") else ""
    github = host == "github.com"
    value = found.group(1) if found else commit[:7] or ("GitHub" if github else host)
    if commit and "/tree/" not in url:
        url = f"{url.rstrip('/')}/tree/{commit}"
    icon = '<i class="fab fa-github" aria-hidden="true"></i>' if github else ""
    right = f'<span class="link-badge-value" style="background:{colour}">{esc(value)}</span>' if value else ""
    return (f'<a href="{esc(url)}" class="link-badge" target="_blank" rel="noopener noreferrer">'
            f'<span class="link-badge-name">{icon}{esc(name)}</span>{right}</a>')


_NARRATIVE = re.compile(
    r'(<span\s+class="citation"\s+data-cites="[^"]+">)([^<(]+?)\s*\((<a\s+href="#ref-[^"]+"\s+role="doc-biblioref">)([^<]+)</a>\)</span>')


def link_whole_citations(html):
    """A narrative citation, Nagel et al. (2019), is one link as a
    parenthetical one is, not a link on its year alone."""
    return _NARRATIVE.sub(lambda m: f"{m[1]}{m[3]}{m[2].strip()} ({m[4]})</a></span>", html)


_INDEX_LINK = re.compile(r'((?:href|data-href|src|content|url)=["\']?)((?:\.\./|\./)*(?:[\w.-]+/)*?)index\.html(?=[#?"\'\s>])')


def drop_index_html(html):
    """Links to a page name its folder, cv/ in place of cv/index.html; the
    site root is ./ or ../."""
    return _INDEX_LINK.sub(lambda m: m[1] + (m[2] or "./"), html)
