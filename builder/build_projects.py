"""Generate self-hosted project landing pages for publications and repos.

Called by the main build (`python -m builder`) - depends only on in-repo YAML.
One blog-styled page per selected publication and per open-source work, written
to projects/<slug>/index.html; titles on the About page link here. Optional
`body:` fields (papers: the top-level `pages:` map in publications.yaml;
works: inline) are rendered as page content.
"""

import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from .build_config import BASE_DIR
from .build_html import _timeline_exp_event, home_config, position_colors, render_tags
from .build_utils import link_whole_citations, BIBTEX_DIR, badge, contents_html, esc, format_date, link_headings, slugify, versioned, web_image, web_links

PROJECT_SHELL = """<!doctype html>
<html lang="en" data-root="../../"{motion}>
    <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="description" content="{description}" />
        {head}
        <title>{title} - Adnan Harun Dogan</title>
        <link rel="stylesheet" href="../../{vendor_css}" />
        <link rel="stylesheet" href="../../{style_css}" />{widget_css}
        <link rel="icon" type="image/jpeg" href="../../assets/img/profile-sm.jpeg" />
        {libs}
    </head>
    <body>
        {top}
        <article class="blog-page project-page{page_class}">
            <div class="page-top"><a href="{back}" class="blog-back">&larr; {back_label}</a>{contents}</div>
            <h1>{title}</h1>
            <div class="blog-meta">{meta}</div>
            {links_top}
            {image}
            <div class="blog-body">{body}</div>
            {links}
        </article>
        {bottom}
        <script>
            const saved = localStorage.getItem("theme");
            if (saved) document.documentElement.setAttribute("data-theme", saved);
            else if (window.matchMedia("(prefers-color-scheme: dark)").matches)
                document.documentElement.setAttribute("data-theme", "dark");
        </script>
        {code}
    </body>
</html>
"""


# Loaded only by a page that has a formula, and by one that has a code block.
MATH = """<script>
            window.MathJax = {
                tex: { tags: "ams" },
                startup: { pageReady: () => MathJax.startup.defaultPageReady().then(() => {
                    // for a reader view, which drops what has "menu" in its class name
                    // and has no numbered row of an equation, only plain ones
                    document.querySelectorAll("mjx-container").forEach((e) => { e.className = "MathJax"; });
                    document.querySelectorAll("mlabeledtr").forEach((e) => {
                        const row = document.createElementNS(e.namespaceURI, "mtr");
                        row.append(...Array.from(e.children).slice(1), e.children[0]);
                        e.replaceWith(row);
                    });
                }) },
            };
        </script>
        <script async src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-chtml.js"></script>"""
CODE = """<script src="https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/highlight.min.js"></script>
        <script>if (window.hljs) hljs.highlightAll();</script>"""


# With home.layout: plain a project page sits in the site's one column
# under the same top menu as the tab pages.
PLAIN_TOP = """<div class="page-layout layout-plain layout-project">
        <main class="main-content">
        <nav class="main-nav" aria-label="Page navigation">
            <div class="nav-links">
                <a href="../../index.html" class="nav-link" data-page="about">About</a>
                <a href="../../cv/index.html" class="nav-link" data-page="cv" aria-label="Curriculum Vitae"><span class="nav-long">Curriculum Vitae</span><span class="nav-short">CV</span></a>
                <a href="../../blogs/index.html" class="nav-link" data-page="blogs">Blogs</a>
                <a href="../../timeline/index.html" class="nav-link" data-page="timeline">Timeline</a>
            </div>
            <button id="theme-toggle" class="theme-toggle" aria-label="Toggle dark/light theme">
                <i class="fas fa-sun"></i>
                <i class="fas fa-moon"></i>
            </button>
        </nav>"""
# The same footer as the tab pages (template.html).
PLAIN_BOTTOM = """<footer>
            <p>&copy; 2026 {name}. All rights reserved.</p>
        </footer>
        </main>
        </div>
        <script defer src="../../{js}"></script>"""


_MD_LINK = re.compile(r"\[([^\]]+)\]\((https?://[^\s)]+)\)")
_MD_CODE = re.compile(r"`([^`]+)`")
_MATH = re.compile(r"\\\(.*?\\\)|\\\[.*?\\\]|\\begin\{equation\}.*?\\end\{equation\}", re.S)
_EQREF = re.compile(r"\\eqref\{[^}]+\}")
_FIGURE = re.compile(r"!\[([^\]]*)\]\((assets/[^)\s]+|widget:[\w.-]+)\)(?:\{#([\w:-]+)( \.side)?\})?")
_WIDGET = re.compile(r'data-widget="([\w-]+)')
_REF = re.compile(r"\\ref\{((?:fig|tab):[\w:-]+)\}([a-h]\b)?")  # with the letter of a panel
_SPOKEN = re.compile(r'((?:alt|data-caption)=")([^"]*)"')
_NUMBERED = re.compile(r"\d+\. ")
_EQUATION = re.compile(r"\\begin\{equation\}\\label\{([\w:-]+)\}")
_EQLINK = re.compile(r"Eq\.&nbsp;\\eqref\{([\w:-]+)\}")
_CITE = re.compile(r"\[cite:(@[\w:.-]+(?:\s*;\s*@[\w:.-]+)*)\]")


def _emphasis(s):
    """Escape text and apply the page's emphasis marks, outside math. Each
    mark has one use: **x** is bold, a number the paper measured; __x__ is
    underlined, a term the paper defines, in the sentence that defines it;
    ==x== is highlighted, the clause of a paragraph that carries its point.
    A term defined elsewhere is a link. \\eqref{label} reads "Eq. (N)"."""
    held = []

    def hold(m):
        held.append(m.group(0))
        return f"\x00{len(held) - 1}\x00"

    t = esc(_MATH.sub(hold, s))
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"__(.+?)__", r"<u>\1</u>", t)
    t = re.sub(r"==(.+?)==", r"<mark>\1</mark>", t)
    t = _EQREF.sub(lambda m: "Eq.&nbsp;" + m.group(0), t)
    return re.sub("\x00(\\d+)\x00", lambda m: esc(held[int(m.group(1))]), t)


def _esc_code(s):
    """Escape text, turning `code` spans into <code> elements."""
    out, last = [], 0
    for m in _MD_CODE.finditer(s):
        out.append(_emphasis(s[last:m.start()]))
        out.append(f"<code>{esc(m.group(1))}</code>")
        last = m.end()
    out.append(_emphasis(s[last:]))
    return "".join(out)


def _inline(s):
    """Escape text but render markdown links [label](http...) and `code` spans."""
    out, last = [], 0
    for m in _MD_LINK.finditer(s):
        out.append(_esc_code(s[last:m.start()]))
        out.append(
            f'<a href="{esc(m.group(2))}" target="_blank" rel="noopener noreferrer">'
            f'{_esc_code(m.group(1))}</a>'
        )
        last = m.end()
    out.append(_esc_code(s[last:]))
    return "".join(out)


def _alt(caption):
    """A caption as alt text: its TeX without the \\( \\) delimiters."""
    return caption.replace("\\(", "").replace("\\)", "")


class _Floats:
    """The figures and tables of one page, numbered in order of appearance."""

    def __init__(self):
        self.count = {"Figure": 0, "Table": 0}
        self.names = {}

    def label(self, kind, name=""):
        """The printed label of the page's next figure or table; the text
        refers to it by `name`."""
        self.count[kind] += 1
        if name:
            self.names[name] = (kind, self.count[kind])
        return f'<span class="float-label">{kind} {self.count[kind]}.</span> '


def _figure(src, caption, alt, floats=None, name="", side=False):
    """A figure with its caption beneath, opening in the lightbox. With
    `floats` the caption starts with the figure's number. 'widget:name' in
    place of a path is an interactive figure, and 'widget:name.variant' one
    of the several that assets/js/widgets/name.js registers. A `side`
    figure is set small beside the text that follows it."""
    label = floats.label("Figure", name) if floats else ""
    said = re.sub(r"<[^>]+>", "", label) + caption
    ident = (" side" if side else "") + '"' + (f' id="{esc(name)}"' if name else "")
    below = f"<figcaption>{label}{esc(caption)}</figcaption>" if said else ""
    if src.startswith("widget:"):
        # an interactive figure (assets/js/widget.js) and its static image,
        # which is what shows in a reader view and where no script runs
        widget = src[len("widget:"):]
        still = f"assets/img/widgets/{widget}.png"
        for needed in (still, f"assets/js/widgets/{widget.split('.')[0]}.js"):
            if not (BASE_DIR / needed).exists():
                raise ValueError(f"the widget {widget} has no {needed}")
        return (f'<figure class="project-figure{ident}><div class="widget" data-widget="{esc(widget)}"></div>'
                f'<img class="widget-still" loading="lazy" src="../../{esc(web_image(still, BASE_DIR))}" alt="{esc(alt)}" />{below}</figure>')
    return (f'<figure class="project-figure{ident}>'
            f'<img class="project-image" src="../../{esc(web_image(src, BASE_DIR))}" '
            f'alt="{esc(alt)}" data-caption="{esc(said)}" />{below}</figure>')


def _highlights(lines):
    """The results of a paper as a row of boxes under its lead. Each line of a
    ```highlights block is 'title | text | label -> #anchor': the title in a
    few words, one sentence under it, and a link to the part of the page that
    shows it."""
    boxes = []
    for line in lines:
        if not line.strip():
            continue
        title, said, link = (part.strip() for part in line.split("|"))
        label, anchor = (part.strip() for part in link.split("->"))
        boxes.append(f'<div class="highlight" role="listitem"><p class="highlight-title">{_esc_code(title)}</p>'
                     f'<p>{_inline(said)}</p><a href="{esc(anchor)}">{esc(label)}</a></div>')
    # they repeat what the text reports, so a reader view leaves them out
    return f'<div class="project-highlights supplemental" role="list">{"".join(boxes)}</div>'


def _render_summary(text, floats=None):
    """Render a stored summary (static text) with a tiny markdown subset:
    '## ' -> <h3>, '### ' -> <h4>, '- ' and '1. ' -> the items of a list,
    '|...|' -> table, a ```highlights block -> a row of result boxes,
    blank lines -> <p>,
    '> ' lines -> one highlighted block for what the reader must not miss: a
                  quote in words, a framed box when it holds an equation.
    A figure line that ends in '{#fig:name .side}' is set small at the right
    of the text that follows it, which runs around it.
    '[label](url)' becomes a link; math delimiters \\(...\\) / \\[...\\] pass
    through for MathJax, which numbers an equation environment and resolves
    its \\label and \\eqref. A figure line may end in '{#fig:name}', and a
    'Table: caption {#tab:name}' line captions the table under it; with
    `floats` both are numbered. Static formatting only - no fetching or
    generation.
    """
    if not text:
        return ""
    html, para, bullets, table, block, caption = [], [], [], [], [], []
    numbered = [False]
    def flush_para():
        if para:
            html.append(f"<p>{_inline(' '.join(para))}</p>")
            para.clear()

    def flush_bullets():
        if bullets:
            # the marker is text of the item, as in the source, so it can be
            # selected; in an <ol> a reader view would number the items again
            html.append('<div class="marked" role="list">' + "".join(
                f'<p role="listitem"><span class="marker">{esc(mark)}</span> {_inline(said)}</p>' for mark, said in bullets
            ) + "</div>")
            bullets.clear()

    def flush_table():
        if not table:
            return
        rows = [[c.strip() for c in r.strip().strip("|").split("|")] for r in table]
        has_head = len(rows) > 1 and all(re.fullmatch(r":?-{2,}:?", c or "") for c in rows[1])
        head = rows[0] if has_head else None
        body = rows[2:] if has_head else rows
        thead = ("<thead><tr>" + "".join(f"<th>{esc(c)}</th>" for c in head) + "</tr></thead>") if head else ""
        tbody = "<tbody>" + "".join(
            "<tr>" + "".join(f"<td>{_inline(c)}</td>" for c in row) + "</tr>" for row in body
        ) + "</tbody>"
        cap = ident = ""
        if caption:
            said, name = re.fullmatch(r"(.*?)\s*(?:\{#([\w:-]+)\})?", caption.pop()).groups()
            cap = f"<caption>{floats.label('Table', name or '') if floats else ''}{_inline(said)}</caption>"
            ident = f' id="{esc(name)}"' if name else ""
        html.append(f'<div class="blog-table"{ident}><table>{cap}{thead}{tbody}</table></div>')
        table.clear()

    def flush_block():
        if block:
            # a '>' alone starts a new paragraph of the block
            paras = "".join(f"<p>{_inline(p.strip())}</p>" for p in " ".join(block).split("\0") if p.strip())
            kind = "project-block formula" if "\\begin{equation}" in paras else "project-block"
            html.append(f'<div class="{kind}">{paras}</div>')
            block.clear()

    def flush_all():
        flush_para(); flush_bullets(); flush_table(); flush_block()

    def emit_code(lang, lines):
        if lang == "highlights":
            html.append(_highlights(lines))
            return
        cls = f' class="language-{esc(lang)}"' if lang else ""
        html.append(f"<pre><code{cls}>{esc(chr(10).join(lines))}</code></pre>")

    code, in_code, code_lang = [], False, ""
    for line in str(text).split("\n"):
        s = line.strip()
        if s.startswith("```"):
            if in_code:
                emit_code(code_lang, code)
                code, in_code, code_lang = [], False, ""
            else:
                flush_all(); in_code = True
                code_lang = re.sub(r"[^\w+-]", "", s[3:].strip())
            continue
        if in_code:
            code.append(line)
            continue
        if not s:
            flush_all()
        elif s.startswith("> ") or s == ">":
            flush_para(); flush_bullets(); flush_table()
            block.append(s[2:] or "\0")
        elif s.startswith("### "):
            flush_all()
            html.append(f"<h4>{esc(s[4:])}</h4>")
        elif s.startswith("## "):
            flush_all()
            html.append(f"<h3>{esc(s[3:])}</h3>")
        elif _FIGURE.fullmatch(s):
            # '![caption](assets/...)' on its own line: a figure with the
            # caption beneath, opening in the lightbox like the teaser. The
            # caption may hold \\(...\\) math, typeset by MathJax in both places.
            flush_all()
            cap, src, name, side = _FIGURE.fullmatch(s).groups()
            html.append(_figure(src, cap, _alt(cap), floats, name or "", bool(side)))
        elif s.startswith("Table: "):
            flush_all()
            caption.append(s[7:])
        elif s.startswith("|") and s.endswith("|"):
            flush_para(); flush_bullets()
            table.append(s)
        elif s.startswith("- ") or (not para and _NUMBERED.match(line)):
            # '1. ' at the start of an unindented line, outside a paragraph,
            # is an item of a numbered list
            flush_para(); flush_table()
            if numbered[0] == s.startswith("- "):
                flush_bullets()
                numbered[0] = not s.startswith("- ")
            bullets.append(s.split(" ", 1))
        elif bullets and line[:1] in (" ", "\t"):
            # an indented line continues the bullet above it
            bullets[-1][1] += " " + s
        else:
            flush_bullets(); flush_table()
            para.append(s)
    if in_code:
        emit_code(code_lang, code)
    flush_all()
    if caption:
        raise ValueError(f"a table caption without its table: {caption[0]}")
    return "".join(html)


def _links_html(links, badges=False):
    """A page's links as buttons, or with `badges` as two-part badges."""
    items = "".join(
        badge(l) if badges else
        f'<a href="{esc(l["url"])}" class="pub-link" target="_blank" '
        f'rel="noopener noreferrer">{esc(l["name"])}</a>'
        for l in (links or []) if l.get("url")
    )
    return f'<div class="publication-links">{items}</div>' if items else ""


# The copy and check marks of the toolbar over a file on GitHub (Octicons).
_COPY_ICON = (
    '<svg class="icon-copy" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">'
    '<path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5'
    'c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16'
    'h-7.5A1.75 1.75 0 0 1 0 14.25Z"/>'
    '<path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11'
    'h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5'
    'a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z"/></svg>'
    '<svg class="icon-check" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">'
    '<path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28'
    'a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"/></svg>')


def _bibtex_html(record, raw=""):
    """A paper's BibTeX record as the closing section of its page, under the
    toolbar of a file on GitHub: `raw` links to the record as plain text and
    the icon copies it."""
    if not record:
        return ""
    tools = (f'<a href="{esc(raw)}" class="code-btn">Raw</a>' if raw else "") + (
        '<button type="button" class="code-btn bibtex-copy" aria-label="Copy the record" title="Copy">'
        f'{_COPY_ICON}</button>')
    # like the references, a section that a browser's reader view leaves out
    return (f'<section class="supplemental"><h3 id="bibtex">BibTeX</h3><div class="bibtex-block"><div class="bibtex-tools">{tools}</div>'
            f'<pre><code class="language-plaintext">{esc(record)}</code></pre></div></section>')


def _authors_html(people):
    """A paper's authors by full name, each linked to the author's own page."""
    return ", ".join(
        f'<a href="{esc(a["url"])}" class="author-link" target="_blank" '
        f'rel="noopener noreferrer">{esc(a["name"])}</a>' if a.get("url") else esc(a["name"])
        for a in people)


def _first_sentence(body):
    """The first sentence of a page body's text (of its abstract, when it
    opens with one) as plain text, for the page's description."""
    para = []
    for line in (body or "").splitlines():
        s = line.strip()
        if s and s[0] not in "#!|->":
            para.append(s)
        elif para:
            break
    text = re.sub(r"\s*\[cite:[^\]]*\]", "", " ".join(para))
    text = re.sub(r"\\[()]|\*\*|__|==", "", _MD_LINK.sub(r"\1", text))
    return text.split(". ")[0].rstrip(".") + "." if text else ""


_EVENT_TYPE = {"education": "degree", "experience": "experience", "research": "research"}


def _lab_html(paper, positions, tones):
    """The lab a paper came from, in its timeline tone, linked to its place
    on the timeline; nothing while the paper is submitted or unplaced."""
    item = positions.get(paper.get("source"))
    if paper.get("stage") == "submitted" or not item or not item.get("timelined"):
        return ""
    title = _timeline_exp_event(item, _EVENT_TYPE[item["_section"]])["title"]
    m = re.search(r"\(([^)]+)\)(.*)", title)
    label = (m.group(1) + m.group(2)) if m else title
    color = tones.get(paper["source"], "var(--primary)")
    return (f'<div class="paper-lab"><a href="../../timeline/index.html#tl-{slugify(title)}" '
            f'style="color: {color}">{esc(label)}</a></div>')


def _split_lead(body):
    """A body's opening paragraph and the sections after it. A paper page
    prints the lead under its links, above the main figure."""
    lines = (body or "").strip("\n").split("\n")
    if not lines[0].strip() or lines[0].lstrip()[0] in "#!|->":
        return "", body or ""
    end = next((i for i, line in enumerate(lines) if not line.strip()), len(lines))
    rest = "\n".join(lines[end + 1:])
    if not rest.strip():
        return "", body
    return " ".join(line.strip() for line in lines[:end]), rest


def _resolve_refs(html, floats):
    """Number the labelled equations in order and turn \\ref{fig:name},
    \\ref{tab:name} and \\eqref{eq:name} into links that read "Fig. N",
    "Table N" and "Eq. (N)", so no number or reference waits for a script."""
    numbers = {}

    def tag(m):
        name = m.group(1)
        if name in numbers:
            raise ValueError(f"two equations are labelled {name}")
        numbers[name] = len(numbers) + 1
        return (f'<span id="{esc(name)}"></span>'
                f"\\begin{{equation}}\\tag{{{numbers[name]}}}\\label{{{name}}}")

    def equation(m):
        if m.group(1) not in numbers:
            raise ValueError(f"no equation is labelled {m.group(1)}")
        return f'<a class="xref" href="#{esc(m.group(1))}">Eq.&nbsp;({numbers[m.group(1)]})</a>'

    def link(m):
        if m.group(1) not in floats.names:
            raise ValueError(f"no figure or table is labelled {m.group(1)}")
        kind, n = floats.names[m.group(1)]
        return f'<a class="xref" href="#{esc(m.group(1))}">{"Fig." if kind == "Figure" else kind}&nbsp;{n}{m.group(2) or ""}</a>'

    def bare(m):
        link(m)
        kind, n = floats.names[m.group(1)]
        return f'{"Fig." if kind == "Figure" else kind} {n}{m.group(2) or ""}'

    # a caption repeated in an attribute takes its references as plain text
    html = _SPOKEN.sub(lambda m: m.group(1) + _REF.sub(bare, m.group(2)) + '"', html)
    return _REF.sub(link, _EQLINK.sub(equation, _EQUATION.sub(tag, html)))


def _cite(html, bib):
    """Resolve the page's [cite:@key] marks against its BibTeX records with
    pandoc, as the blog pages do: each mark becomes an author-year citation
    linked to its record. Returns the text and the list of cited records, in a
    section whose class ("supplemental") a browser's reader view leaves out."""
    marks = _CITE.findall(html)
    if not marks:
        return html, ""
    if not bib or not shutil.which("pandoc"):
        raise ValueError("a page cites: it needs `references` and pandoc")
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp) / "refs.bib").write_text(bib)
        run = subprocess.run(
            ["pandoc", "-f", "markdown", "-t", "html5", "--wrap=none", "--citeproc",
             "--bibliography", str(Path(tmp) / "refs.bib"), "-M", "link-citations=true"],
            input="\n\n".join("[" + m + "]" for m in marks), capture_output=True, text=True, check=True)
    if "not found" in run.stderr:
        raise ValueError(run.stderr.strip())
    cites = re.findall(r'<p>(<span class="citation".*?</span>)</p>', link_whole_citations(run.stdout), re.S)
    if len(cites) != len(marks) or '<div id="refs"' not in run.stdout:
        raise ValueError("pandoc did not resolve the page's citations")
    said = iter(cites)
    refs = run.stdout[run.stdout.index('<div id="refs"'):]
    return _CITE.sub(lambda m: next(said), html), f'<section class="supplemental"><h3 id="references">References</h3>{refs}</section>'


def _scholar_date(date):
    """A paper's date as Google Scholar reads it: 2026/11/16, or the year
    alone when the day is not given."""
    parts = str(date).split("-")
    return "/".join(str(int(x)) for x in parts) if len(parts) == 3 else parts[0]


def _paper_head(p, url, description, site):
    """The <head> tags of a paper page: link preview tags, and for a paper
    that is out the citation_* tags Google Scholar indexes it by. A local
    page asks not to be indexed."""
    tags = [("property", "og:type", "article"), ("property", "og:title", p["title"]),
            ("property", "og:description", description), ("property", "og:url", url)]
    if p.get("image"):
        tags += [("property", "og:image", f"{site}/{p['image']}"), ("name", "twitter:card", "summary_large_image")]
    else:
        tags.append(("name", "twitter:card", "summary"))
    if p.get("local"):
        tags.append(("name", "robots", "noindex"))
    elif p.get("stage") != "submitted":
        tags.append(("name", "citation_title", p["title"]))
        tags += [("name", "citation_author", a["name"]) for a in p.get("author_list") or []]
        tags.append(("name", "citation_publication_date", _scholar_date(p.get("date", ""))))
        where = re.sub(r",\s*\d+$", "", p.get("venue", ""))
        venue_tag = {"article": "citation_journal_title", "proceedings": "citation_conference_title"}.get(p.get("kind"))
        if where and venue_tag:
            tags.append(("name", venue_tag, where))
    out = [f'<link rel="canonical" href="{esc(url)}" />']
    out += [f'<meta {kind}="{name}" content="{esc(value)}" />' for kind, name, value in tags]
    return "\n        ".join(out)


def _write(slug, *, title, meta, description, back, back_label,
           image="", body="", links=None, links_first=False, motion="", plain=False, name="",
           folder="projects", head="", page_class="", badges=False):
    """Write one page. `links_first` puts the links under the title, where a
    paper page has them; otherwise they close the page. `folder` is local/
    for a paper that stays off the public site. `head` is extra <head>
    markup, `page_class` a class of the page's box, and `badges` prints the
    links as two-part badges."""
    out = BASE_DIR / folder / slug
    out.mkdir(parents=True, exist_ok=True)
    # a page with interactive figures loads their scripts
    widgets = sorted(set(_WIDGET.findall(image + body)))
    for script in ["widget"] * bool(widgets) + [f"widgets/{w}" for w in widgets]:
        src = versioned(f"assets/js/{script}.js", BASE_DIR)
        head += f'\n        <script defer src="../../{esc(src)}"></script>'
    has_math = re.search(r"\\\(|\\\[|\$\$|\\begin\{", image + body)
    body = link_headings(body)
    page = PROJECT_SHELL.format(
        widget_css=f'\n        <link rel="stylesheet" href="../../{versioned("assets/css/widget.css", BASE_DIR)}" />' if widgets else "",
        libs=MATH if has_math or widgets else "", code=CODE if re.search(r'<code class="language-(?!plaintext)', body) else "",
        title=esc(title), meta=meta, description=esc(description),
        back=back, back_label=back_label,
        vendor_css=versioned("assets/css/vendor.css", BASE_DIR), style_css=versioned("assets/css/style.css", BASE_DIR),
        image=image, body=body, contents=contents_html(body), motion=motion, head=head,
        page_class=f" {page_class}" if page_class else "",
        links_top=_links_html(links, badges) if links_first else "",
        links="" if links_first else _links_html(links, badges),
        top=PLAIN_TOP if plain else "",
        bottom=PLAIN_BOTTOM.format(name=esc(name), js=versioned("assets/js/data.js", BASE_DIR)) if plain else "",
    )
    (out / "index.html").write_text(page)


def _redirect(folder, url, rel):
    """A page at an old address that sends the reader on to REL (URL on the site)."""
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "index.html").write_text(
        f'<!doctype html>\n<meta charset="utf-8">\n<title>Moved</title>\n'
        f'<link rel="canonical" href="{url}">\n<meta name="robots" content="noindex">\n'
        f'<meta http-equiv="refresh" content="0; url={rel}">\n<a href="{rel}">{url}</a>\n')


def generate_project_pages(data, motion=""):
    """Write a project page for each selected publication and each work,
    and remove the pages of entries that no longer get one. `motion` is
    the <html> attribute of bio.yaml `animations`."""
    count = 0
    written = set()
    home = home_config(data.get("bio") or {})
    plain = home["layout"] == "plain"
    name = (data.get("bio") or {}).get("name", "")
    papers_label = "Publications" if home["publications"] == "all" else "Selected publications"
    site = (data.get("bio") or {}).get("site_url", "").rstrip("/")
    works_back = ("../../index.html#selected-repos" if "open_source" in home["sections"]
                  else "../../blogs/index.html#selected-repos")

    positions, tones = position_colors(data)
    pubs = data.get("publications") or {}
    for p in pubs.get("papers", []) + pubs.get("local_papers", []):
        if not (p.get("selected") or p.get("local")):
            continue
        # A submitted paper's target stays unnamed (double-blind review), and
        # so does its month, which would tell it.
        submitted = p.get("stage") == "submitted"
        when = str(p.get("date", ""))[:4] if submitted else format_date(p.get("date", ""), day=False)
        venue = "Submitted" if submitted else p.get("venue", "")
        where = (f'<a href="{esc(p["venue_link"])}" class="author-link" target="_blank" '
                 f'rel="noopener noreferrer">{esc(venue)}</a>'
                 if p.get("venue_link") and not submitted else esc(venue))
        # The title block of a paper's project page: authors by full name,
        # then where and when it appeared; the links follow.
        meta = (f'<div class="paper-authors">{_authors_html(p.get("author_list") or [])}</div>'
                f'<div class="paper-venue">'
                + " &middot; ".join(x for x in [where, None if submitted else esc(p.get("city") or ""), esc(when)] if x)
                + '</div>' + _lab_html(p, positions, tones))
        slug = p["id"]
        folder = "local" if p.get("local") else "projects"
        description = _first_sentence(p.get("body")) or venue
        # Under the links come the lead, then the main figure with the
        # paper's own caption, then the sections. A body that shows the main
        # figure itself, or has a figure named fig:teaser, places it. Figures and tables are numbered down the
        # page, the main figure first.
        floats = _Floats()
        lead, rest = _split_lead(p.get("body"))
        placed = not p.get("image") or p["image"] in (p.get("body") or "") or "{#fig:teaser" in (p.get("body") or "")
        teaser = "" if placed else _figure(
            p["image"], p.get("image_caption", ""), p["title"], floats, "fig:teaser")
        text = (f'<p class="project-lead">{_inline(lead)}</p>' if lead else "") + "\x02" + _render_summary(rest, floats)
        text, references = _cite(_resolve_refs(text, floats), p.get("references"))
        lead, body = text.split("\x02")
        image = lead + teaser
        body += references + _bibtex_html(p.get("bibtex"), f"../../{BIBTEX_DIR}/{p['id']}.txt")
        if not p.get("local"):
            written.add(slug)
            old = slugify(re.sub(r"^\S+: ", "", p["title"]))  # the address before pages were named by id, from the title without a short name
            _redirect(BASE_DIR / "projects" / old, f"{site}/projects/{slug}/", f"../{slug}/")
            written.add(old)
        # The page prints the record, so its links carry no BibTeX entry.
        _write(slug, title=p["title"], meta=meta,
               description=description,
               back="../../index.html#selected-works",
               back_label=papers_label,
               image=image, body=body, links=web_links(p, "../../", bibtex=False), links_first=True,
               motion=motion, plain=plain, name=name, folder=folder, page_class="paper-page", badges=True,
               head=_paper_head(p, f"{site}/{folder}/{slug}/", description, site))
        count += 1

    for w in (data.get("works") or {}).get("works", []):
        meta = render_tags(w.get("tags"))
        body = _render_summary(w.get("body") or w.get("description"))
        links = [{"name": "GitHub", "url": w["url"]}] if w.get("url") else []
        written.add(w["id"])
        _write(w["id"], title=w["title"], meta=meta,
               description=w.get("description", ""),
               back=works_back,
               back_label="Open source",
               body=body, links=links, motion=motion, plain=plain, name=name)
        count += 1

    for d in sorted((BASE_DIR / "projects").iterdir()):
        if d.is_dir() and d.name not in written and [f.name for f in d.iterdir()] == ["index.html"]:
            (d / "index.html").unlink()
            d.rmdir()
            print(f"Removed stale project page {d.name}")
    print(f"Built {count} project pages")
