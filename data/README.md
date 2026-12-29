# Data model

Every list on the site lives in one of these YAML files. `python -m
builder` loads them all, normalizes the records (see
`builder/build_utils.py`), and renders every view from the same
in-memory objects. The shared pools live in `meta/`; the top-level
`README.md` gives the one-paragraph overview.

The grammar of every file is written once, in
[`meta/schema.yaml`](../meta/schema.yaml), and `builder/schema.py` checks
all files against it before anything is normalized: an unknown field, a
missing required field, a key that is not in its pool or a malformed
date stops the build with `file.entry.field: problem`. This page
explains the shapes; the schema is the reference.

Naming: field names are snake_case, pool keys lowercase kebab-case, and
entry ids `uni__unit__role-or-supervisor` (`eth__siplab__holz`,
`metu__imagelab-denge__kalkan-akbas`, `metu__ceng__msc`,
`metu__ceng__ta`). Markdown links appear only in prose fields
(description, bullets, news text, body); names are plain text and links
live in `url` fields, the one name every link field uses.

Dates are ISO: a point is `date: 2025-06` (`YYYY`, `YYYY-MM`,
`YYYY-MM-DD`, optionally `HH:MM` for blogs), a span is
`dates: 2022-09-12/2025-01-10`, an ongoing span `dates: 2023-02/..`, a
year range `2022/2023`, a term `2024-spring`. They render
human-readable at build time (`2025-03` becomes "March 2025").

## One entry shape

Publications, education, experience, research and teaching entries all
share one layout: an `id`, a `data:` record, a `show:` list, and the
rest beside them.

```yaml
- id: eth__siplab__holz
  data:                       # the record
    position: "Research Intern"
    org: siplab               # meta/institutions.yaml
    advisors: [ch]            # meta/authors.yaml keys; co_advisors likewise
    dates: "2025-01/2025-10"
    load: full-time           # or hours: 6; remote: true; course: me460
  show: [timeline]            # where else it appears
  news:                       # see "News entries" below
    - date: "2025-01"
      text: "Started a research internship at [SIPLab](https://siplab.org/), ETH Zürich"
  description: "..."
  bullets: [...]
  awards:
    - {name: "...", org: tubitak, date: "2022/2023", show: [], url: "..."}
  links: [{name: DOI, url: "..."}]
```

The commitment line ("Remote, full-time, 4 months") is assembled from
`load`, `hours`, `remote` and `course`, with the duration of a finished
position taken from its dates. Advisor lines print each key's `title`
and `name`. Publications reference a position via `source`, and the
Timeline uses the same link to colour a paper with its parent
position's colour.

An award's `org` (and a paper award's or a certificate's) is a key of
meta/institutions.yaml, printed `name (short)` with the institution's
logo, or else the issuer's plain name as written.

`show` tokens: entries take `timeline`, those of experience.yaml also
`resume` (printed in resume.pdf); awards and honors `resume`
(listed in resume.pdf's honors) and `timeline` (honors only);
publications `front` (About page cards), `resume` and `timeline`.
What the CV prints is decided by `cv.pdf` of bio.yaml.

## News entries

Any entry may carry `news`, a list of dated one-liners:

```yaml
news:
  - date: "2026-06"
    text: 'Our paper "[FW-NKF](https://arxiv.org/...)" accepted at **IEEE/ICRA 2026** in Vienna'
```

`text` is a plain string with two inline markers: `[phrase](url)` for
links and `**phrase**` for bold. Nothing else is interpreted; what you
mark is exactly what renders.

A paper's news can also be generated from the paper itself. `news: true`
gives one item at the paper's date: a published paper reads `Our paper
"[<short_title>](<arXiv, DOI or PDF link>)" on <topic> accepted at
**<venue short> <year>** in <city>`, a preprint `Our preprint
"[<short_title>](<arXiv link>)" is on arXiv`, and a submitted paper gets
nothing (double-blind). A list may mix free items with generated ones:

```yaml
data: {title: "...", short_title: "Beyond Subjectivity", topic: "EEG-based cybersickness detection", ...}
news:
  - {date: "2025-03", event: accepted}               # generated
  - {date: "2025-05", event: accepted, where: Rome}   # own city
  - {date: "2025-06", text: "Invited talk at ..."}    # free
```

`short_title` defaults to the title and `topic` (also settable per item)
adds " on <topic>". The city comes from the venue's `cities: {2026:
Vienna}` in meta/venues.yaml unless the item names `where`; with
neither, the build stops naming the venue and year. A free item of a
paper may carry `topic` and `where` too. The home page shows the
opening paragraph of the paper's page as the line's tooltip, or, for a
paper without a page, its title, topic and city.

Each news entry feeds two views at once:

- the **News** section on the About page (newest first, capped at
  `_NEWS_MAX_ITEMS`), and
- a small news card on the **Timeline**, coloured like its owning
  entry.

An entry without `news` still appears on the Timeline (as a card or
position bar) but contributes nothing to News. News is therefore the
curated cut of the Timeline, the way `resume.pdf` is the cut of
`cv.pdf`. There is no separate news file.

## Pools (`meta/`)

Each pool file maps a key to one record; the fields of each record are
in meta/schema.yaml.

- **`meta/venues.yaml`** - one venue per lowercase key. A paper names
  the key (`venue: icra`, `target: cvpr`); the year suffix (`ICRA'26`)
  derives from the paper's date. Prestigious venues set
  `selected: true` once, in the pool; a paper overrides with its own
  `selected: true|false`.
- **`meta/authors.yaml`** - one co-author per key of initials (`oub`).
  `title` is the academic title advisor lines print; the name links to
  the first of site, scholar, github.
- **`meta/institutions.yaml`** - one institution or lab per key. Cards
  print `name ([short](url)), <parent short or name>`; awards print
  `name (short)`; bio affiliations print `name`.
- **`meta/projects.yaml`** - one funded project per key. A position
  names it with `project: contsec` beside its `org`; the CV prints
  `name (short), <institution parent>` as the title and `title (funder)`
  on its Project line.
- **`meta/courses.yaml`** - one course per key. Teaching lists `courses: [{course: ceng280, terms:
  [2024-spring, ...]}]` and its dates derive from the terms; a degree
  lists `coursework: {optimization: [ie553, ...]}` under the groups of
  bio.yaml `coursework_groups`; a position may name `course: me460`.

## `publications.yaml`

```yaml
proper_nouns: [Kalman, Cappadocia, ...]   # survive sentence-casing

papers:
  - id: fwnkf
    kind: proceedings            # article | proceedings | chapter | thesis
    # stage: submitted           # published (default) | accepted | in_press | preprint | submitted
    # target: cvpr               # where a preprint or submitted paper is sent
    data:
      title: "Frequency-Weighted Neural Kalman Filters"
      authors: [ahd, bud, ch]    # pool keys or literal "Celtik, S. O."
      venue: icra                # pool key, or an inline dict:
      #venue: {id: ..., name: ..., prefix: ..., detail: ..., short: ..., url: ...}
      date: "2026-06"
    # selected: false            # overrides the venue's selected flag
    show: [front, resume, timeline]
    source: eth__siplab__holz    # the position it came from (colour, meta rows)
    image: "assets/img/publications/icra2026.png"
    # image_motion: "assets/img/publications/x.gif"   # shown on the home page in place of
    #                            # image, which still opens at full size
    news: [...]
    links:                       # name: the link enum of meta/schema.yaml; printed sorted by name
      - {name: arXiv, url: "..."}
      # - {name: PDF, url: static/papers/fwnkf.pdf}   # a file kept in this site
    # bibtex: |                  # the record static/bib/<id>.txt shows; without it one is built
    #   @misc{...}               # from the fields. A paper with an arXiv link holds arXiv's own:
    #                            # curl -s https://arxiv.org/bibtex/<arxiv id>
    awards:
      - {name: "Best Paper Award", org: "IEEE/SRMC'22", url: "..."}
    # references: |              # BibTeX records of the works the body cites with [cite:@key]
    body: |                      # the project page (selected papers only)
      The lead, one paragraph.

      ## Motivation
      ...
```

A paper page reads lead, teaser figure, then `## Motivation`, `## Method`
and `## Results`. Inside a section a paragraph tells the story, the figure
or table pictures it, and the message follows. Each mark has one use:

- `[term](https://en.wikipedia.org/wiki/Page#Section)`: a term of the
  paper's field that a reader from outside it may not know, linked at its
  first mention to the section that defines it. A fundamental such as the
  chain rule carries no link.
- `__term__`: underlined, a term the paper defines, once, in the sentence
  that defines it.
- `==clause==`: highlighted, the one clause of a paragraph or list item that
  carries its point. Never in the lead, a block or a caption.
- `**number**`: bold, a number the paper measured.
- `> ` lines: a block, at most three on a page. In words it is the message of its
  section, one per section, and looks like a quote (a bar on the left); one that
  holds an equation is a box framed on four sides, right after the figure that
  uses the formula.
- `1. ` lines: a numbered list, for steps that follow a figure's numbered
  panels; `- ` lines: a plain list.
- A `>` alone starts a new paragraph of a block.
- `\ref{fig:name}b` reads "Fig. 2b", the panel b) of that figure.
- `![caption](assets/...){#fig:name}` and `Table: caption {#tab:name}` above
  a table are numbered; the text refers to them with `\ref{fig:name}`.
- `\begin{equation}\label{eq:name}` is numbered and `\eqref{eq:name}` reads
  "Eq. (N)". `[cite:@key]` cites a record of `references`.

`tests/test_page_text.py` holds every page to these uses.

An accepted paper is a published one dated ahead: it shows "Accepted"
until its date, then reads as published. A paper `in_press` is accepted
by a journal that has not printed it: "(in press)" stands in place of
the year (APA) until its `stage` is taken out. A submitted paper shows a
"Submitted" badge and no venue name when its
target is double-blind; it stays off the Timeline until it appears.
cv.pdf lists every paper (Selected, Other, Theses). Author lists are
joined to APA form (`,` + final `&`) and the sentence-case `title_apa`
derives automatically, keeping `proper_nouns` capitalized. A degree's
`thesis: msc-thesis` names the paper whose title and Thesis link the
degree prints.

## `education.yaml`, `experience.yaml`, `research.yaml`, `teaching.yaml`

The one entry shape above. `education` uses `degree` (plus `thesis`,
a paper id or an inline `{label, title, url}`, and `coursework`); the
other three use `position`. `experience` is salaried positions and
internships, `research` is unpaid research projects, in the CV when
`cv.page` or `cv.pdf` names it. Timelined positions
draw as parallel coloured bars along the Timeline rail with exact date
endpoints.

## `extracurricular.yaml` and `bio.yaml` keywords

`honors` holds orphan awards that attach to no entry (same fields as
awards). `languages` lists `{name, level}`. `certificates` lists test
scores and other certificates, `{name, org, score, date, expires, url}`
with `name` and `date` required; `expires` must come after `date`, and
the build warns once it has passed. The CV page and cv.pdf print the
same Languages and Certificates lines, a certificate with its last
valid month. `skills` maps an id to `{title, items}`, an item being
plain text or `{name, url}`; cv.pdf prints each as one bold-labelled
line. The resume's research-area lines are not written here: they come
from bio.yaml `research_keywords` (coursework group -> phrases),
title-cased under the group's `resume` name, and cv.pdf prints the same
phrases as its Keywords line.

## `blogs.yaml`

The listing for the Blogs tab. Entries point either at generated blog
pages (`blogs/<slug>/index.html`, built by
`python -m builder.build_blogs <slug>` from the post's text in
`data/blogs/<slug>.org`) or at existing paper / software pages under
`projects/`.

```yaml
tag_tree:                  # tag inheritance: a #policy-gradient post
  machine-learning:        # also matches the Machine Learning filter
    - reinforcement-learning
  reinforcement-learning:
    - policy-gradient
  software:
    - design-patterns

blogs:
  - title: "Policy Gradients: REINFORCE, Baselines, and GAE"
    date: "2026-01-15 14:32"
    description: "One-line summary."
    path: "blogs/policy-gradient-foundations/index.html"
    selected: true         # feature on the About page
    tags: [policy-gradient]   # leaves only; parents come via tag_tree
```

The listing renders as one bullet per post (`date: linked title
#tags`), sorted by date. The search box matches the full text of each
post (the builder folds the generated page's words into the search
index), and the inline `#tags` drive the same filter as the chips.

## `bio.yaml`, `works.yaml`, `social_posts.yaml`

- `bio.yaml` - identity card: name, title, affiliations, social IDs (full
  URLs are generated), custom links, and what stands where:
  - `texts` holds the prose, each text under a name: `bio`, `interests`,
    `background`, or a new one. `[phrase](url)` is a link, `[@id]` the
    venue and year of that paper in parentheses, linked to its line in the CV.
  - `home.sections` is the About page, `cv.page` the Curriculum Vitae page and
    `cv.pdf` the PDF, each a list of section names in order. A name taken out is not
    printed, a text's name put in is. An unknown name stops the build.
- `works.yaml` - open-source cards; each gets a generated page under
  `projects/<id>/`.
- `social_posts.yaml` - curated link-preview cards for the "Media
  Posts" section of the Blogs tab.
