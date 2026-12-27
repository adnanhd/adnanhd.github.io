"""
Long-form curriculum vitae (cv.pdf) from the same YAML data as the resume.

Unlike resume.pdf, nothing is filtered by the `resume` flag: every
publication, research project, teaching assignment and award is listed.
"""

import datetime
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from .build_config import BASE_DIR, CV_OUTPUT_PATH, CV_SECTIONS, CV_TEMPLATE_PATH
from .build_resume import (
    _logo_path,
    tex_linkify_names,
    _status_label,
    _tex_with_links,
    is_standalone,
    tex_bold_author,
    tex_escape,
    tex_url,
)
from .build_utils import apa_year, certificate_line, cite, format_date, linked, paper_groups, parse_date, pdf_links, section_runs


def _year(value):
    """'2023-02' -> '2023'; 'Present' / 'Spring 2019' pass through."""
    if not value:
        return ""
    s = str(value)
    m = re.match(r"^(\d{4})", s)
    return m.group(1) if m else s


def _year_range(start, end):
    a, b = _year(start), _year(end)
    if a and b and a != b:
        return f"{a}--{b}"
    return a or b


def _month(value):
    return format_date(value, short=True, day=False)


def _month_range(start, end):
    a, b = _month(start), _month(end)
    if a and b:
        return f"{a}--{b}"
    return a or b


def _entry(item, date, body):
    logo = _logo_path(item)
    opt = f"[{logo}]" if logo else ""
    return f"\\cventry{opt}{{{date}}}{{{body}}}"


def _href(url, text):
    return f"\\href{{{tex_url(url)}}}{{\\textcolor{{linkblue}}{{{text}}}}}"


# ---------------------------------------------------------------------------
# Sections
# ---------------------------------------------------------------------------

def render_personal(data):
    bio = data["bio"]
    social = bio.get("social") or {}
    rows = []
    aff = (bio.get("affiliations") or [{}])[0]
    addr = ", ".join(x for x in [aff.get("institution"), (aff.get("detail") or {}).get("text"),
                                 bio.get("location")] if x)
    if addr:
        rows.append(("Address", tex_escape(addr)))
    if social.get("email"):
        rows.append(("Email", _href(f"mailto:{social['email']}", tex_escape(social["email"]))))
    if bio.get("site_url"):
        site = bio["site_url"]
        rows.append(("Website", _href(site, tex_escape(re.sub(r"^https?://", "", site)))))
    if social.get("google_scholar"):
        url = f"https://scholar.google.com/citations?user={social['google_scholar']}"
        rows.append(("Google Scholar", _href(url, tex_escape(re.sub(r"^https?://", "", url)))))
    if social.get("github"):
        rows.append(("GitHub", _href(f"https://github.com/{social['github']}", tex_escape(f"github.com/{social['github']}"))))
    if social.get("orcid"):
        rows.append(("ORCID", _href(f"https://orcid.org/{social['orcid']}", tex_escape(social["orcid"]))))
    # Two to a line, the long values on the left.
    rows.sort(key=lambda r: r[0] in ("ORCID", "GitHub", "Website"))
    half = (len(rows) + 1) // 2
    pairs = zip(rows[:half], rows[half:] + [("", "")] * (2 * half - len(rows)))
    return "\n".join(f"\\cvpair{{{a}}}{{{x}}}{{{b}}}{{{y}}}" for (a, x), (b, y) in pairs)


def _labels(tex):
    """Bold the labels that ride inside a text field (the co-advisor
    folded into the advisor line), as the line's own label is."""
    return tex.replace("Co-advisor:", "\\textbf{Co-advisor:}")


def _hdr(l1, l2, r1, r2):
    """Header rows: title and institution wrap inside the left column; date
    and location stay in a fixed right column, level with them."""
    return (f"\\begin{{minipage}}[t]{{\\dimexpr\\linewidth-3.4cm\\relax}}\\raggedright {l1}\\\\ {l2}\\end{{minipage}}"
            f"\\hfill\\begin{{minipage}}[t]{{3.3cm}}\\raggedleft {r1}\\\\ {r2}\\end{{minipage}}")


def render_employment(data):
    items = list((data.get("experience") or {}).get("experience", []))
    # Newest first by end date ('Present' sorts to the top), start date
    # breaking ties.
    items.sort(key=lambda r: (parse_date(r.get("end_date")), parse_date(r.get("start_date"))), reverse=True)
    parts, named = [], set()
    for exp in items:
        # Line 1: role, lab (its short name) -- dates. Line 2: supervisor --
        # the institution and the place, the city not repeated when the
        # institution's name already carries it. A lab named in full above is
        # short in the entries below.
        unit = exp["org_unit"]
        if unit in named:
            unit = re.sub(r"^.* \((\[[^]]+\]\([^)]+\))\)$", r"\1", unit)
        named.add(exp["org_unit"])
        body = (f"\\textbf{{{tex_escape(exp.get('position', ''))}}}, {_tex_with_links(unit)}"
                f"\\hfill {_month_range(exp.get('start_date'), exp.get('end_date'))}")
        sup = (f"\\textbf{{Supervisor:}} {_labels(tex_linkify_names(_tex_with_links(exp['advisor'])))}" if exp.get("advisor") else "")
        body += f"\\\\ {sup}\\hfill\\emph{{{tex_escape(exp['place_inst'])}}}"
        if exp.get("bullets"):
            its = "\n".join(f"  \\item {_tex_with_links(x)}" for x in exp["bullets"])
            body += f"\n\\begin{{cvsublist}}\n{its}\n\\end{{cvsublist}}\n"
        parts.append(_entry(exp, "", body))
    return "\n".join(parts)


def render_education(data):
    items = list((data.get("education") or {}).get("education", []))
    # Newest first by end date ('Present' sorts to the top), start date
    # breaking ties.
    items.sort(key=lambda r: (parse_date(r.get("end_date")), parse_date(r.get("start_date"))), reverse=True)
    parts = []
    for edu in items:
        body = _hdr(f"\\textbf{{{tex_escape(edu.get('degree', ''))}}}",
                    f"\\emph{{{_tex_with_links(edu.get('institution', ''))}}}",
                    _year_range(edu.get('start_date'), edu.get('end_date')),
                    f"\\emph{{{tex_escape(edu.get('place', ''))}}}")
        if edu.get("advisor"):
            body += f"\\\\ \\textbf{{Advisor:}} {_labels(tex_linkify_names(_tex_with_links(edu['advisor'])))}"
        thesis = edu.get("thesis") or {}
        if thesis.get("title"):
            t = tex_escape(thesis["title"])
            if thesis.get("url"):
                t = _href(thesis["url"], t)
            body += f"\\\\ \\textbf{{{tex_escape(thesis.get('label', 'Thesis'))}:}} {t}"
        parts.append(_entry(edu, "", body))
    return "\n".join(parts)


def render_text(data, name):
    """A text of bio.yaml `texts`: each [@id] is that paper's venue and year and leads to its line in the list."""
    text = data["bio"]["texts"][name]
    body = cite(_tex_with_links(text["text"].strip()), data, lambda pid, label:
                f"\\hyperlink{{pub-{pid}}}{{\\textcolor{{linkblue}}{{{tex_escape(label).replace(' ', '~')}}}}}")
    if text.get("keywords"):
        body += "\n\n\\smallskip\n\\textbf{Keywords:} " + tex_escape(", ".join(data["derived"]["keywords"]))
    # A line shorter where the spacing allows it, so that no lone word is left on the last one.
    return "\\looseness=-1\n" + body


def render_coursework(data):
    """One bold-labelled line per course group, the course codes linked."""
    groups = data["derived"]["coursework"]
    return " \\\\\n".join(
        f"\\textbf{{{tex_escape(group)}:}} {', '.join(_tex_with_links(c) for c in courses)}"
        for group, courses in groups.items() if courses)


def _all_awards(data):
    """Awards attached to degrees, positions and research projects, plus
    standalone honors. Publication awards are excluded: they render as
    inline badges on the reference. The `resume` flag is ignored."""
    items = []
    for h in (data.get("extracurricular") or {}).get("honors", []):
        items.append({"title": h["name"], "organization": h.get("organization", ""), "date": h.get("date")})
    sources = [
        ("education", "education", "institution", "start_date"),
        ("experience", "experience", "company", "start_date"),
        ("research", "research", "company", "start_date"),
    ]
    for src_key, list_key, sub_field, date_field in sources:
        for entry in (data.get(src_key) or {}).get(list_key, []):
            for a in (entry.get("awards") or []):
                if a.get("name"):
                    items.append({
                        "title": a["name"],
                        "organization": a.get("organization") or entry.get(sub_field, ""),
                        "date": a.get("date") or entry.get(date_field),
                    })
    # Publication awards (e.g. Best Paper) already ride inline on the
    # reference itself; listing them here would double-count.
    items.sort(key=lambda h: parse_date(h.get("date")), reverse=True)
    return items


def render_awards(data):
    parts = []
    for h in _all_awards(data):
        date = str(h.get("date") or "")
        date = date.replace("-", "--") if re.match(r"^\d{4}-\d{4}$", date) else _year(date)
        text = tex_escape(h["title"])
        if h.get("organization"):
            text += f" by {tex_escape(h['organization'])}"
        parts.append(f"\\cvaward{{{tex_escape(date)}}}{{{text}}}")
    return "\n".join(parts)


def _render_pub_item(paper, number, site):
    authors = tex_bold_author(tex_escape(paper.get("authors", "")))
    title = tex_escape(paper.get("title_apa") or paper.get("title", ""))
    venue = tex_escape(paper.get("venue_apa_name") or paper.get("venue", "") or paper.get("venue_short", ""))
    year = tex_escape(apa_year(paper))
    # APA: Authors (Year). Title. *Venue*. -- except standalone works
    # (thesis, preprint, manuscript under review): *Title*. Venue.
    standalone = is_standalone(paper)
    title_tex = f"\\emph{{{title}}}" if standalone else title
    status = _status_label(paper)
    if status:
        # APA unpublished manuscript: *Title* [Manuscript submitted for
        # publication]. Double-blind targets stay unnamed; a dagger points
        # at the footnote under the section.
        note = f"[{tex_escape(status)}]"
        if paper.get("venue_double_blind"):
            note += "\\textsuperscript{\\dag}"
        ref = f"{authors} ({year}). {title_tex} \\textcolor{{statusamber}}{{{note}}}."
    else:
        ref = f"{authors} ({year}). {title_tex}."
    if not status and venue:
        venue_tex = venue if standalone else f"\\emph{{{venue}}}"
        # Selected venues are bold italic; colour and links stay on the
        # site, the reference list keeps plain ink.
        if paper.get("selected"):
            venue_tex = f"\\textbf{{{venue_tex}}}"
        # Only the venue name is italic; the "In Eds.," prefix and the
        # series/volume/pages detail stay plain (APA).
        prefix = paper.get("venue_apa_prefix") or paper.get("venue_prefix")
        if prefix:
            venue_tex = f"{tex_escape(prefix)} {venue_tex}"
        detail = tex_escape(paper.get("venue_apa_detail") or paper.get("venue_detail") or "")
        # APA page ranges take an en dash: "pp. 93–109", "31(5), 2525–2534".
        detail = re.sub(r"((?:pp\. |\), )\d+)-(\d+)", r"\1--\2", detail)
        isbn_url = next((l.get("url") for l in (paper.get("links") or [])
                         if (l.get("name") or "").lower() == "isbn" and l.get("url")), None)
        if detail and isbn_url:
            detail = re.sub(r"(ISBN [\d-]+)", lambda m: _href(isbn_url, m.group(1)), detail)
        if detail:
            if re.match(r"\(\d+\)", detail):     # journal issue: "31(5)"
                sep = ""
            elif detail.startswith(("(", ".")):  # "(pp. 18–26). IEEE", ". IEEE"
                sep = "" if detail.startswith(".") else " "
            else:
                sep = ", "
            venue_tex += f"{sep}{detail}"
        if venue.startswith("["):
            # APA thesis: *Title* [Master's thesis, University].
            ref = ref[:-1]
        ref += f" {venue_tex}."
    # APA embeds the persistent identifier in the reference itself: the
    # DOI as a full URL, else the arXiv id; the ISBN (already part of
    # venue_detail) becomes a hyperlink. Remaining links (PDF, Code,
    # Data, ...) stay as a trailing parenthesised list.
    links = pdf_links(paper, site)
    doi = next((url for label, url in links if label == "DOI"), None)
    arx = next((url for label, url in links if label == "arXiv"), None)
    # APA 7 writes identifiers as full https URLs; an arXiv paper takes its
    # arXiv DOI.
    if doi:
        ref += f" \\href{{{doi}}}{{\\textcolor{{linkblue}}{{\\nolinkurl{{{doi}}}}}}}"
    elif arx:
        m = re.search(r"arxiv\.org/(?:abs|pdf)/([\w.]+)", arx)
        if m:
            url = f"https://doi.org/10.48550/arXiv.{m.group(1)}"
            ref += f" \\href{{{url}}}{{\\textcolor{{linkblue}}{{\\nolinkurl{{{url}}}}}}}"
    shown = {"DOI", "ISBN"} | ({"arXiv"} if not doi else set())
    rest = [(label, url) for label, url in links if label not in shown]
    if rest:
        ref += " (" + ", ".join(_href(url, tex_escape(label)) for label, url in rest) + ")"
    for a in (paper.get("awards") or []):
        if a.get("name"):
            ref += f" \\textcolor{{awardcolor}}{{\\faAward\\ {tex_escape(a['name'])}}}"
    # The target stands above the line, which a jump then leaves in view.
    target = f"\\raisebox{{2\\baselineskip}}[0pt][0pt]{{\\hypertarget{{pub-{paper['id']}}}{{}}}}"
    return f"  \\item[{number}.] {target}{ref}"


def render_publications(data):
    """Publications grouped by kind (peer-reviewed / preprints / under
    review / theses), each group newest first and numbered in reverse
    within itself."""
    pubs = (data.get("publications") or {}).get("papers", [])
    parts = []
    for heading, group in paper_groups(data):
        parts.append(f"\\subsection*{{{heading}}}")
        parts.append("\\begin{cvlist}")
        n = len(group)
        for i, paper in enumerate(group):
            parts.append(_render_pub_item(paper, n - i, data["bio"].get("site_url", "")))
        parts.append("\\end{cvlist}")
    if any(p.get("stage") == "submitted" and p.get("venue_double_blind") for p in pubs):
        parts.append("\\smallskip\\noindent{\\footnotesize\\textsuperscript{\\dag} "
                     "Venue withheld while under double-blind review.}")
    return "\n".join(parts)


def render_research(data):
    items = list((data.get("research") or {}).get("research", []))
    # Newest first by end date ('Present' sorts to the top), start date
    # breaking ties.
    items.sort(key=lambda r: (parse_date(r.get("end_date")), parse_date(r.get("start_date"))), reverse=True)
    parts = []
    for r in items:
        # The section heading already says these are undergraduate research
        # projects, so the role is not repeated: the institution leads.
        adv = (f"\\textbf{{Supervisor:}} {_labels(tex_linkify_names(_tex_with_links(r['advisor'])))}" if r.get("advisor") else "")
        body = _hdr(f"\\textbf{{{_tex_with_links(r.get('company', ''))}}}", adv,
                    _month_range(r.get('start_date'), r.get('end_date')),
                    f"\\emph{{{tex_escape(r.get('place', ''))}}}")
        sep = "\\\\ "
        proj = r.get("project")
        if proj:
            funder = proj.get("funder")
            fund = (f" ([{funder['name']}]({funder['url']}))" if funder and funder.get("url")
                    else f" ({funder['name']})" if funder else "")
            body += f"{sep}\\textbf{{Project:}} {_tex_with_links(proj['title'] + fund)}"
        desc = r.get("description") or ""
        if desc:
            body += f"{sep}\\textbf{{Topic:}} {_tex_with_links(desc)}"
        if r.get("bullets"):
            its = "\n".join(f"  \\item {_tex_with_links(x)}" for x in r["bullets"])
            body += f"\n\\begin{{cvsublist}}\n{its}\n\\end{{cvsublist}}\n"
        parts.append(_entry(r, "", body))
    return "\n".join(parts)


def render_teaching(data):
    """One subsection per appointment (role + department), courses
    listed beneath it -- mirrors the grouped publication list instead of
    repeating the role under every course."""
    parts = []
    for t in (data.get("teaching") or {}).get("teaching", []):
        head = f"{tex_escape(t.get('position', ''))}, {_tex_with_links(t.get('company', ''))}"
        dates = t.get("date_label", "").replace(" - ", "--")
        if dates:
            head += f" \\hfill {{\\normalfont\\small {tex_escape(dates)}}}"
        parts.append(f"\\subsection*{{{head}}}")
        courses = t.get("bullets") or []
        if courses:
            parts.append("\\begin{cvlist}")
            n = len(courses)
            for i, course in enumerate(courses):
                parts.append(f"  \\item[{n - i}.] {_tex_with_links(course)}")
            parts.append("\\end{cvlist}")
    return "\n".join(parts)


def render_skills(data):
    """Computer Skills: one line per extracurricular.yaml skills group; the
    research areas live in the texts of bio.yaml."""
    skills = (data.get("extracurricular") or {}).get("skills") or {}
    return "\n".join(
        f"\\cvfield{{{tex_escape(g['title'])}}}{{{', '.join(_tex_with_links(linked(i)) for i in g['items'])}}}"
        for g in skills.values() if g["items"]
    )


def render_languages(data):
    langs = (data.get("extracurricular") or {}).get("languages") or []
    return "\n".join(
        f"\\cvfield{{{tex_escape(l.get('name', ''))}}}{{{tex_escape(l.get('level', ''))}}}"
        for l in langs if l.get("name")
    )


def render_certificates(data):
    """One line per certificate, the text of certificate_line."""
    certs = (data.get("extracurricular") or {}).get("certificates") or []
    lines = []
    for c in certs:
        value = tex_escape(certificate_line(c))
        if c.get("url"):
            value = f"\\href{{{tex_url(c['url'])}}}{{{value}}}"
        lines.append(f"\\cvfield{{{tex_escape(c['name'])}}}{{{value}}}")
    return "\n".join(lines)


# ---------------------------------------------------------------------------
# Logo preparation
# ---------------------------------------------------------------------------

def _prepare_logo(logo, tmpdir):
    """Copy a logo into the build dir, normalised so every entry's logo
    sits in the same visual box: a sibling .svg is rasterised at high
    resolution (crisp), and surrounding whitespace / transparent padding
    is trimmed so logos with built-in margins don't look smaller than
    the rest. Falls back to a plain copy when the tools are missing."""
    src = BASE_DIR / logo
    dst = tmpdir / logo
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.exists():
        return
    svg = src.with_suffix(".svg")
    if svg.exists() and shutil.which("rsvg-convert"):
        raster = dst.with_suffix(".png")
        subprocess.run(["rsvg-convert", "-h", "600", "-o", str(raster), str(svg)],
                       check=False, capture_output=True)
        src = raster if raster.exists() else src
        dst = dst.with_suffix(".png")
    if shutil.which("magick"):
        r = subprocess.run(
            ["magick", str(src), "-trim", "+repage", "-background", "none",
             "-bordercolor", "none", "-border", "2%", str(dst)],
            check=False, capture_output=True)
        if r.returncode == 0 and dst.exists():
            return
    shutil.copy2(src, dst)


# ---------------------------------------------------------------------------
# PDF compilation
# ---------------------------------------------------------------------------

# The lines that must be free for a section to begin on a page; twelve for one not named here.
ROOM = {"coursework": 5, "languages": 4, "certificates": 4}


def render_sections(data):
    """The sections that bio.yaml `cv.pdf` names, in its order; an empty one is left out."""
    render = {"personal": render_personal, "education": render_education, "coursework": render_coursework,
              "experience": render_employment, "research": render_research, "publications": render_publications,
              "teaching": render_teaching, "honors": render_awards, "skills": render_skills,
              "languages": render_languages, "certificates": render_certificates}
    texts, parts = data["bio"].get("texts") or {}, []
    for sec in section_runs(data["bio"]["cv"]["pdf"], texts):
        if isinstance(sec, list):
            title, room, body = texts[sec[0]]["title"], 10, "\n\n".join(render_text(data, name) for name in sec)
        else:
            title, room, body = CV_SECTIONS[sec], ROOM.get(sec, 12), render[sec](data)
        if body.strip():
            parts.append(f"\\Needspace*{{{room}\\baselineskip}}\\section*{{{tex_escape(title)}}}\n{body}")
    return "\n\n".join(parts)


def build_cv_pdf(data):
    """Generate cv.pdf from cv_template.tex and the YAML data."""
    if not CV_TEMPLATE_PATH.exists():
        print("Warning: cv_template.tex not found, skipping CV", file=sys.stderr)
        return
    if not shutil.which("pdflatex"):
        print("Warning: pdflatex not found, skipping CV", file=sys.stderr)
        return

    replacements = {
        "{{NAME}}": tex_escape(data["bio"]["name"]),
        "{{SECTIONS}}": render_sections(data),
        "{{UPDATED}}": datetime.date.today().strftime("%B %Y"),
    }
    output = CV_TEMPLATE_PATH.read_text()
    for placeholder, tex in replacements.items():
        output = output.replace(placeholder, tex)

    with tempfile.TemporaryDirectory() as tmpdir:
        tex_path = Path(tmpdir) / "cv.tex"
        tex_path.write_text(output)
        for section in ("education", "experience", "research"):
            for item in (data.get(section) or {}).get(section, []):
                logo = _logo_path(item)
                if logo:
                    _prepare_logo(logo, Path(tmpdir))
        result = None
        for _ in range(2):  # second pass settles page numbers
            result = subprocess.run(
                ["pdflatex", "-interaction=nonstopmode", "cv.tex"],
                cwd=tmpdir, capture_output=True, text=True, timeout=60,
            )
        pdf_path = Path(tmpdir) / "cv.pdf"
        if pdf_path.exists():
            shutil.copy2(pdf_path, CV_OUTPUT_PATH)
            print(f"Built {CV_OUTPUT_PATH}")
        else:
            print("Error: pdflatex failed to produce cv.pdf", file=sys.stderr)
            if result and result.stdout:
                print(result.stdout[-800:], file=sys.stderr)
