#!/usr/bin/env python3
"""
Static site builder for personal academic website.

Reads YAML data files and template.html, produces:
  - index.html    (rendered static site)
  - sitemap.xml   (SEO sitemap)
  - resume.pdf    (LaTeX-generated resume)
  - cv.pdf        (LaTeX-generated long-form CV)

Usage:
    python -m builder
"""

import re
import sys
import shutil
import subprocess

from .build_config import BASE_DIR, OUTPUT_PATH, TEMPLATE_PATH
from .build_html import (
    generate_rss,
    generate_sitemap,
    render_blog_controls,
    render_blogs,
    render_blog_topics,
    render_blog_views,
    render_blog_years,
    render_blogs_open_source,
    render_cv_sections,
    render_home,
    home_config,
    render_json_ld,
    primary_affiliation,
    render_sidebar,
    render_social_posts,
    render_timeline_views,
)
from . import check_lines
from .build_projects import generate_project_pages
from .build_cv import build_cv_pdf
from .build_resume import build_resume_pdf
from .build_utils import BIBTEX_DIR, esc, file_hash, load_data, versioned


def main():
    # --local also builds the pages of the `local: true` papers, into local/
    data = load_data(local="--local" in sys.argv[1:])
    bio = data["bio"]

    template = TEMPLATE_PATH.read_text()

    # Printed CV: the name block the plain layout no longer shows on screen.
    email = (bio.get("social") or {}).get("email", "")
    cv_print_header = (
        f'<div class="cv-print-header"><div class="cv-print-name">{esc(bio["name"])}</div>'
        f'<div>{esc(bio.get("title", ""))}, {esc(primary_affiliation(bio))}</div>'
        f'<div>{esc(email)} &middot; {esc(bio.get("site_url", "").replace("https://", ""))}</div></div>'
    )

    # Meta
    meta_desc = bio.get("meta_description") or (
        f'{bio["name"]} - {bio.get("title", "")} at {primary_affiliation(bio)}.'
    )
    twitter_id = (bio.get("social") or {}).get("twitter", "")

    # Template replacements
    # bio.yaml `animations` (default off): the stylesheet only runs hover
    # effects and transitions under data-motion="on".
    motion = ' data-motion="on"' if bio.get("animations") else ""
    plain = home_config(bio)["layout"] == "plain"
    sidebar_assets = "" if plain else (
        f'<link rel="stylesheet" href="{versioned("assets/css/sidebar.css")}" />'
        f'<script defer src="{versioned("assets/js/sidebar.js")}"></script>')
    replacements = {
        "{{SIDEBAR_ASSETS}}": sidebar_assets,
        "{{HTML_ATTRS}}": motion,
        "{{HOME}}": render_home(data),
        "{{BLOGS_OPEN_SOURCE}}": render_blogs_open_source(data),
        "{{CSS_HASH}}": file_hash(BASE_DIR / "assets" / "css" / "style.css"),
        "{{VENDOR_HASH}}": file_hash(BASE_DIR / "assets" / "css" / "vendor.css"),
        "{{JS_HASH}}": file_hash(BASE_DIR / "assets" / "js" / "data.js"),
        "{{SITE_URL}}": esc(bio.get("site_url", "")),
        "{{NAME}}": esc(bio["name"]),
        "{{CV_PRINT_HEADER}}": cv_print_header,
        "{{META_DESCRIPTION}}": esc(meta_desc),
        "{{PROFILE_IMAGE}}": esc(bio.get("profile_image", "assets/img/profile.jpeg")),
        "{{TWITTER_HANDLE}}": esc(f"@{twitter_id}" if twitter_id else ""),
        "{{JSON_LD}}": render_json_ld(bio),
        "{{SIDEBAR}}": render_sidebar(bio),
        "{{CV_SECTIONS}}": render_cv_sections(data),
        "{{SELECTED_BLOGS}}": render_blogs(data["blogs"], selected_only=True),
        "{{ALL_BLOGS}}": render_blogs(data["blogs"], selected_only=False),
        "{{BLOG_TOPICS}}": render_blog_topics(data["blogs"]),
        "{{BLOG_YEARS}}": render_blog_years(data["blogs"]),
        "{{BLOG_VIEWS}}": render_blog_views(),
        "{{BLOG_CONTROLS}}": render_blog_controls(data["blogs"]),
        "{{TIMELINE}}": render_timeline_views(data),
        "{{SOCIAL_POSTS}}": render_social_posts(data),
    }

    output = template
    for placeholder, html in replacements.items():
        output = output.replace(placeholder, html)

    # One page per tab, each carrying only its own section. Navigation is
    # plain links between real files, so a refresh lands where it should
    # without JavaScript deciding anything.
    # home.layout: plain drops the sidebar on every tab page, not only About.
    for tab, out_path, depth in TAB_PAGES:
        page = _tab_page(output, tab, depth, plain=plain)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(page)
        print(f"Built {out_path} ({len(page):,} bytes)")

    # Project landing pages (publications + works)
    generate_project_pages(data, motion=motion)

    # BibTeX records: .txt, which the host serves as text a browser shows.
    bib_dir = BASE_DIR / BIBTEX_DIR
    shutil.rmtree(bib_dir, ignore_errors=True)
    bib_dir.mkdir(parents=True)
    records = [p for p in (data.get("publications") or {}).get("papers", []) if p.get("bibtex")]
    for p in records:
        (bib_dir / f"{p['id']}.txt").write_text(p["bibtex"] + "\n")
    print(f"Built {bib_dir} ({len(records)} records)")

    # Links name a page's folder, never its index.html (posts and paper
    # pages included, whichever builder wrote them).
    from .build_utils import drop_index_html
    for page in [BASE_DIR / "index.html", *BASE_DIR.glob("*/index.html"),
                 *BASE_DIR.glob("projects/*/index.html"), *BASE_DIR.glob("blogs/*/index.html")]:
        text = page.read_text()
        if (new := drop_index_html(text)) != text:
            page.write_text(new)

    # Search index over the generated post and project pages (pagefind).
    # The blog search box queries it at runtime, so the listing no longer
    # has to carry the full text of every post as an attribute.
    if shutil.which("pagefind"):
        # pagefind names its files by content hash and never removes the
        # old ones, so the folder is emptied first or every build leaves a
        # stale index behind.
        shutil.rmtree(BASE_DIR / "pagefind", ignore_errors=True)
        subprocess.run(
            ["pagefind", "--site", str(BASE_DIR), "--glob",
             "{blogs,projects}/**/*.html", "--output-path",
             str(BASE_DIR / "pagefind")],
            check=False, capture_output=True,
        )
        print(f"Built {BASE_DIR / 'pagefind'}")
    else:
        print("pagefind not found: search index left as is", file=sys.stderr)

    # Sitemap
    sitemap_path = BASE_DIR / "sitemap.xml"
    sitemap_path.write_text(generate_sitemap(bio, data["blogs"]))
    print(f"Built {sitemap_path}")

    # RSS feed (blog posts)
    feed_path = BASE_DIR / "feed.xml"
    feed_path.write_text(generate_rss(bio, data["blogs"]))
    print(f"Built {feed_path}")

    # Resume PDF
    build_resume_pdf(data)

    # Long-form CV PDF
    build_cv_pdf(data)

    # Every former bullet is one printed line in both PDFs; warn otherwise.
    check_lines.warn(data)


if __name__ == "__main__":
    main()

# tab -> (file, how many directories deep it sits)
TAB_PAGES = [
    ("about", BASE_DIR / "index.html", 0),
    ("cv", BASE_DIR / "cv" / "index.html", 1),
    ("blogs", BASE_DIR / "blogs" / "index.html", 1),
    ("timeline", BASE_DIR / "timeline" / "index.html", 1),
]
# spelled out, so the links work off the filesystem too, not just a server
TAB_PATHS = {
    "about": "index.html",
    "cv": "cv/index.html",
    "blogs": "blogs/index.html",
    "timeline": "timeline/index.html",
}


def _tab_page(html, tab, depth, plain=False):
    """Cut the whole-site render down to one tab and fix its paths. With
    plain the page drops the sidebar and becomes one centred column; the
    About header carries the name, position, links and address instead."""
    up = "../" * depth
    if plain:
        html = re.sub(r'\s*<!-- Left Sidebar -->\s*<aside class="sidebar">.*?</aside>',
                      "", html, count=1, flags=re.S)
        html = html.replace('<div class="page-layout">',
                            f'<div class="page-layout layout-plain layout-{tab}">', 1)
    for other in TAB_PATHS:
        if other != tab:
            html = re.sub(
                rf'<section id="{other}" class="page-section.*?</section>',
                "", html, flags=re.S)
    html = html.replace(f'<section id="{tab}" class="page-section',
                        f'<section id="{tab}" class="page-section active')
    html = html.replace('class="page-section active active"',
                        'class="page-section active"')
    # nav marker for the page we are on
    html = html.replace(f'class="nav-link" data-page="{tab}"',
                        f'class="nav-link active" data-page="{tab}"')
    if tab != "about":
        html = html.replace('class="nav-link active" data-page="about"',
                            'class="nav-link" data-page="about"')
    if depth:
        # tell the scripts how to reach the site root (pagefind lives there)
        html = html.replace('<html lang="en"',
                            f'<html lang="en" data-root="{up}"', 1)
        # every site-relative path needs the hop out of this folder
        def rel(m):
            attr, val = m.group(1), m.group(2)
            skip = ("http", "//", "#", "?", "/", "mailto:", "tel:", "data:", "..")
            return m.group(0) if val.startswith(skip) else f'{attr}="{up}{val}"'
        html = re.sub(r'(href|src)="([^"]*)"', rel, html)
    # ?tab=x[&...][#y] -> the file that now holds x
    def link(m):
        target = TAB_PATHS[m.group(1)]
        rest = (m.group(2) or "").replace("&tags=", "?tags=")
        return f'href="{up}{target}{rest}"'
    html = re.sub(r'href="\?tab=(about|cv|blogs|timeline)([^"]*)"', link, html)
    return html
