"""Generate blog HTML pages from the posts in data/blogs/ via pandoc.

Run:  python -m builder.build_blogs [slug ...]

Blogs are PRE-GENERATED and committed; the main site build (`python -m builder`)
does not read their sources.

A post is data/blogs/<slug>.org, written for the site. Pandoc renders it to
HTML5 with native MathML (no JS) and resolves its citations from the .bib of
the field's notes under ~/org/roam.d.
"""

import re
import json
import shutil
import subprocess
import sys
from dataclasses import dataclass
from html import escape
from pathlib import Path

import yaml

from .build_config import BASE_DIR
from .build_utils import contents_html, link_headings

ORG_ROOT = Path.home() / "org" / "roam.d" / "informatics"
SITE_URL = "https://adnanhd.github.io"
AUTHOR = "Adnan Harun Dogan"
FALLBACK_OG_IMAGE = "assets/img/profile.jpeg"


def _blog_dates():
    """Map slug -> ISO datePublished from data/blogs.yaml (best effort)."""
    out = {}
    try:
        data = yaml.safe_load((BASE_DIR / "data" / "blogs.yaml").read_text()) or {}
        for blog in data.get("blogs", []):
            path = blog.get("path", "")
            parts = path.split("/")
            if len(parts) >= 2 and parts[0] == "blogs" and blog.get("date"):
                iso = str(blog["date"]).strip().replace(" ", "T")
                out[parts[1]] = iso
    except (OSError, yaml.YAMLError):
        pass
    return out


def _make_og_image(html, out_dir, slug):
    """Rasterize the post's first figure to og-image.png (1200px, white bg) for
    social previews, since SVGs don't render as OG images. Returns the image
    path relative to the site root; falls back to the profile photo."""
    m = re.search(r'src="(figures/[^"]+\.svg)"', html)
    if m and shutil.which("rsvg-convert"):
        src = out_dir / m.group(1)
        dst = out_dir / "og-image.png"
        if src.exists():
            try:
                subprocess.run(
                    ["rsvg-convert", "-w", "1200", "-b", "white",
                     str(src), "-o", str(dst)],
                    check=True, capture_output=True,
                )
                return f"blogs/{slug}/og-image.png"
            except (OSError, subprocess.CalledProcessError):
                pass
    return FALLBACK_OG_IMAGE


@dataclass
class BlogSpec:
    slug: str
    title: str
    meta: str
    description: str
    field: str                         # notes folder that holds the .bib

    @property
    def source(self):
        return BASE_DIR / "data" / "blogs" / f"{self.slug}.org"

    @property
    def bib(self):
        return ORG_ROOT / self.field / f"{self.field}.bib"


# --- org preprocessing ------------------------------------------------------

def _label_equations(org_text):
    """`#+name: eq:x` above a LaTeX equation is ignored by pandoc: carry it
    into the environment as `\\label{eq:x}`, which _number_targets reads."""
    return re.sub(r"^[ \t]*#\+name:[ \t]*(\S+)[ \t]*\n"
                  r"([ \t]*\\begin\{(?:equation|align|gather|multline)\*?\})",
                  r"\2\\label{\1}", org_text, flags=re.M | re.I)


# --- pandoc + HTML postprocessing ------------------------------------------

def _pandoc(org_text, bib):
    cmd = ["pandoc", "-f", "org", "-t", "html5", "--mathml", "--no-highlight"]
    if bib and bib.exists():
        cmd += ["--citeproc", "--bibliography", str(bib), "-M", "link-citations=true"]
    return subprocess.run(cmd, input=org_text, capture_output=True, text=True,
                          check=True).stdout


# org link abbreviations the notes use (org-link-abbrev-alist in the Emacs
# setup); pandoc leaves them as relative hrefs.
LINK_ABBREVS = {
    "arxiv": "https://arxiv.org/abs/",
    "doi": "https://doi.org/",
    "wiki": "https://en.wikipedia.org/wiki/",
    "gh": "https://github.com/",
    "hf": "https://huggingface.co/",
    "orev": "https://openreview.net/forum?id=",
    "pwc": "https://paperswithcode.com/method/",
}


def _number_targets(html):
    """Number the page's tables, figures and labelled display equations, and
    resolve org's `[[tbl:x]]` / `[[fig:x]]` / `[[eq:x]]` links (which reach
    pandoc as `<a href="tbl:x">tbl:x</a>`) to those numbers, as the LaTeX
    export does. Display maths sit in a scrolling wrapper: Firefox does not
    scroll a <math> box, so a wide equation would widen the page."""
    nums = {}
    eq = 0

    def math(m):
        nonlocal eq
        lab = re.search(r"\\label\{([^}]+)\}", m.group(0))
        if not lab:
            return f'<span class="blog-math">{m.group(0)}</span>'
        eq += 1
        nums[lab.group(1)] = eq
        return (f'<span class="blog-math" id="{lab.group(1)}">{m.group(0)}'
                f'<span class="blog-eq-num">({eq})</span></span>')

    html = re.sub(r'<math\s+display="block".*?</math>', math, html, flags=re.S)

    for tag, cap, kind in (("table", "caption", "Table"), ("figure", "figcaption", "Figure")):
        count = 0

        def label(m, cap=cap, kind=kind):
            nonlocal count
            count += 1
            nums[m.group(1)] = count
            return m.group(0).replace(
                f"<{cap}>", f'<{cap}><span class="blog-label">{kind} {count}.</span> ', 1)

        html = re.sub(rf'<{tag}\s+id="([^"]+)"[^>]*>(?:(?!</{tag}>).)*?<{cap}>',
                      label, html, flags=re.S)

    def ref(m):
        if m.group(1) in nums:
            return f'<a href="#{m.group(1)}">{nums[m.group(1)]}</a>'
        return m.group(0)

    return re.sub(r'<a\s+href="((?:tbl|tab|fig|eq|sec):[^"]+)">\s*\1\s*</a>', ref, html)


_FN_REF = re.compile(r'<a\s+href="#fn(\d+)"\s+class="footnote-ref"\s+id="fnref(\d+)"'
                     r'\s+role="doc-noteref"><sup>\d+</sup></a>')
_FN_ITEM = re.compile(r'<li\s+id="fn(\d+)">(.*?)</li>\s*(?=<li\s+id="fn\d+">|</ol>)', re.S)
_FN_BACK = re.compile(r'<a\s+href="#fnref\d+"\s+class="footnote-back"\s+role="doc-backlink">')


def _merge_footnotes(html):
    """One note per footnote text. pandoc gives every reference to a named
    org footnote its own copy; keep the first, point every reference at it
    and renumber. Adjacent marks get a comma, so 1 and 2 do not read as 12."""
    m = re.search(r'<section id="footnotes"[^>]*>.*?<ol>(.*?)</ol>', html, re.S)
    if not m:
        return html
    number, keep, seen = {}, [], {}
    for old, body in _FN_ITEM.findall(m.group(1)):
        key = " ".join(_FN_BACK.sub("", body).split())
        if key not in seen:
            seen[key] = len(keep) + 1
            keep.append(body)
        number[old] = seen[key]
    first_ref = {}
    for r in _FN_REF.finditer(html):
        first_ref.setdefault(number.get(r.group(1)), r.group(2))
    notes = "".join(
        f'<li id="fn{i}">'
        + _FN_BACK.sub(f'<a href="#fnref{first_ref.get(i, i)}" class="footnote-back" '
                       'role="doc-backlink">', body)
        + "</li>\n"
        for i, body in enumerate(keep, 1))
    html = html[:m.start(1)] + "\n" + notes + html[m.end(1):]

    def ref(r):
        n = number.get(r.group(1))
        if n is None:
            return r.group(0)
        return (f'<a href="#fn{n}" class="footnote-ref" id="fnref{r.group(2)}" '
                f'role="doc-noteref"><sup>{n}</sup></a>')

    html = _FN_REF.sub(ref, html)
    return re.sub(r'(role="doc-noteref"><sup>\d+</sup></a>)(?=<a href="#fn\d+" class="footnote-ref")',
                  r'\1<sup class="footnote-sep">,</sup>', html)


def _postprocess(html):
    """Number the floats, merge the footnotes and mark up tables and references."""
    html = re.sub(r'(<a\s+href=")(%s):' % "|".join(LINK_ABBREVS),
                  lambda m: m.group(1) + LINK_ABBREVS[m.group(2)], html)
    html = _number_targets(html)
    html = _merge_footnotes(html)
    from .build_utils import link_whole_citations
    html = link_whole_citations(html)

    html = re.sub(r"<table\b", '<div class="blog-table"><table', html)
    html = html.replace("</table>", "</table></div>")
    html = html.replace('<div id="refs"',
                        '<h2 class="blog-refs-title">References</h2>\n<div id="refs"')
    return link_headings(html)


def _normalize_punctuation(text):
    """Normalize AI-tell unicode punctuation to plain ASCII.

    em/en dashes -> hyphens (numeric ranges close up; parenthetical dashes become
    a spaced hyphen), smart quotes -> straight, ellipsis -> three dots. Operates on
    the rendered page; MathML uses U+2212 minus (untouched) so equations are safe.
    """
    text = re.sub(r"(\d)\s*[–—]\s*(\d)", r"\1-\2", text)  # 10–20 -> 10-20
    text = re.sub(r"\s*[–—]\s*", " - ", text)            # a — b / a–b -> a - b
    text = (text.replace("“", '"').replace("”", '"')      # “ ” -> "
                .replace("‘", "'").replace("’", "'")      # ‘ ’ -> '
                .replace("…", "..."))                          # … -> ...
    text = (text.replace("&mdash;", " - ").replace("&ndash;", "-")
                .replace("&hellip;", "...")
                .replace("&ldquo;", '"').replace("&rdquo;", '"')
                .replace("&lsquo;", "'").replace("&rsquo;", "'"))
    return text


BLOG_SHELL = """<!doctype html>
<html lang="en">
    <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="description" content="{description_attr}" />
        <title>{title_attr} - Adnan Harun Dogan</title>
        <link rel="canonical" href="{url}" />
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content="Adnan Harun Dogan" />
        <meta property="og:title" content="{title_attr}" />
        <meta property="og:description" content="{description_attr}" />
        <meta property="og:url" content="{url}" />
        <meta property="og:image" content="{og_image}" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="{title_attr}" />
        <meta name="twitter:description" content="{description_attr}" />
        <meta name="twitter:image" content="{og_image}" />
        <script type="application/ld+json">
{json_ld}
        </script>
        <link rel="stylesheet" href="../../{vendor_css}" />
        <link rel="stylesheet" href="../../{style_css}" />
        <link rel="icon" type="image/jpeg" href="../../assets/img/profile-sm.jpeg" />
    </head>
    <body>
        {top}
        <div class="blog-page">
            <div class="page-top"><a href="../../blogs/index.html" class="blog-back">&larr; Back to blogs</a>{contents}</div>
            <h1>{title}</h1>
            <div class="blog-meta">{meta}</div>
            <article class="blog-body">
{body}
            </article>
        </div>
        {bottom}
        <script>
            const saved = localStorage.getItem("theme");
            if (saved) document.documentElement.setAttribute("data-theme", saved);
            else if (window.matchMedia("(prefers-color-scheme: dark)").matches)
                document.documentElement.setAttribute("data-theme", "dark");
        </script>
    </body>
</html>
"""


def build_blog(spec):
    body = _pandoc(_label_equations(spec.source.read_text()), spec.bib)

    out_dir = BASE_DIR / "blogs" / spec.slug
    out_dir.mkdir(parents=True, exist_ok=True)
    body = _postprocess(body)

    url = f"{SITE_URL}/blogs/{spec.slug}/"
    og_image = f"{SITE_URL}/{_make_og_image(body, out_dir, spec.slug)}"
    ld = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "headline": spec.title,
        "description": spec.description,
        "url": url,
        "image": og_image,
        "author": {"@type": "Person", "name": AUTHOR, "url": SITE_URL + "/"},
        "publisher": {"@type": "Person", "name": AUTHOR},
        "mainEntityOfPage": url,
    }
    date_iso = _blog_dates().get(spec.slug)
    if date_iso:
        ld["datePublished"] = date_iso
    json_ld = json.dumps(ld, indent=2, ensure_ascii=False)

    from .build_projects import PLAIN_TOP, PLAIN_BOTTOM
    from .build_utils import drop_index_html, versioned
    page = BLOG_SHELL.format(
        title=spec.title, title_attr=escape(spec.title),
        description_attr=escape(spec.description), meta=spec.meta, body=body,
        url=url, og_image=og_image, json_ld=json_ld, contents=contents_html(body),
        vendor_css=versioned("assets/css/vendor.css", BASE_DIR), style_css=versioned("assets/css/style.css", BASE_DIR),
        # the site's top menu, column and footer, as on the paper pages
        top=PLAIN_TOP, bottom=PLAIN_BOTTOM.format(name=AUTHOR, js=versioned("assets/js/data.js", BASE_DIR)),
    )
    page = _normalize_punctuation(page)
    (out_dir / "index.html").write_text(drop_index_html(page))
    print(f"Built blogs/{spec.slug}/index.html ({len(page):,} bytes)")


# --- registry of blogs to generate -----------------------------------------

BLOGS = [
    BlogSpec("policy-gradient-foundations", "Policy Gradients: REINFORCE, Baselines, and Generalized Advantage Estimation",
             "Policy gradient theorem, REINFORCE, variance reduction, GAE",
             "The policy gradient theorem, REINFORCE, baseline subtraction and advantage functions, and generalized advantage estimation.",
             "reinforcement-learning"),
    BlogSpec("trust-region-methods", "Trust-Region Policy Methods: TRPO, PPO, and GRPO",
             "Trust-region and proximal policy optimization",
             "Trust region policy optimization, proximal policy optimization, group relative policy optimization, and why implementation details matter.",
             "reinforcement-learning"),
    BlogSpec("actor-critic-distributed", "Actor-Critic and Distributed RL: DDPG, TD3, SAC, and Beyond",
             "Deterministic and soft actor-critic methods, distributed training",
             "Deep deterministic policy gradients, twin delayed DDPG, soft actor-critic, and distributed reinforcement learning.",
             "reinforcement-learning"),
    BlogSpec("offline-model-based-rl", "Offline and Model-Based RL: CQL, Decision Transformer, DPO, and World Models",
             "Offline RL, sequence models, preference optimization, world models",
             "Conservative Q-learning, the decision transformer, direct preference optimization, and world-model agents.",
             "reinforcement-learning"),
    BlogSpec("world-models-latent-imagination", "World Models and Latent Imagination: PlaNet, Dreamer, and DreamerV2",
             "Recurrent state-space models, latent planning, imagined actor-critic",
             "The recurrent state-space model, planning in latent space with PlaNet, learning behaviours by latent imagination with Dreamer, and discrete world models with DreamerV2.",
             "reinforcement-learning"),
    BlogSpec("cnn-object-detection", "CNN Object Detection: From LeNet and AlexNet to Modern Detector Backbones",
             "Convolutional backbones and CNN-based object detection",
             "LeNet, AlexNet, VGG, ResNet, Inception, and the CNN object detection lineage built on them.",
             "computer-vision"),
    BlogSpec("vision-transformers", "Vision Transformers: ViT, Self-Attention, and the CNN Comparison",
             "The ViT architecture and its trade-offs against CNNs",
             "The ViT architecture, multi-head self-attention, position encodings, and how vision transformers compare with CNNs.",
             "computer-vision"),
    BlogSpec("detection-segmentation-transformers", "Detection and Segmentation Transformers: DETR and Its Descendants",
             "Set prediction, bipartite matching, deformable attention",
             "End-to-end detection with DETR, bipartite matching and the set prediction loss, deformable attention, and segmentation transformers.",
             "computer-vision"),
    BlogSpec("self-supervised-learning", "Self-Supervised Representation Learning: Instance Discrimination and InfoNCE",
             "Contrastive pretraining of visual representations",
             "Instance discrimination, the InfoNCE loss, alignment and uniformity, and the augmentation pipeline behind contrastive pretraining.",
             "deep-learning"),
    BlogSpec("knowledge-distillation", "Knowledge Distillation: Soft Labels, Temperature, and Dark Knowledge",
             "Teacher-student training with temperature-scaled softmax",
             "Hard versus soft labels, temperature-scaled softmax, the distillation objective, and what dark knowledge actually transfers.",
             "deep-learning"),
    BlogSpec("deep-generative-models", "Variational Autoencoders: The ELBO and the Reparameterization Trick",
             "The VAE framework and its training objective",
             "The VAE framework, the evidence lower bound, the reparameterization trick, and importance weighted autoencoders.",
             "generative-models"),
    BlogSpec("autoregressive-models", "Autoregressive Image Generation: PixelRNN, PixelCNN, and VQ-VAE",
             "Pixel-level autoregression and discrete latent codes",
             "PixelRNN, masked convolutions in PixelCNN, conditional generation, and vector-quantized latent spaces.",
             "generative-models"),
    BlogSpec("diffusion-transformers", "Diffusion Models and DiT: Noise Schedules, DDIM, and Scalable Transformers",
             "Denoising diffusion and transformer backbones for generation",
             "Forward and reverse diffusion, noise schedules, DDIM sampling, the score-based view, and scalable diffusion transformers.",
             "generative-models"),
    BlogSpec("vision-language-models", "Vision-Language Models: CLIP, ALIGN, and SigLIP",
             "Contrastive image-text pretraining and zero-shot transfer",
             "Contrastive language-image pretraining, zero-shot transfer, scaling with noisy pairs, and sigmoid-loss variants.",
             "generative-models"),
    BlogSpec("visual-tokenizers", "Visual Tokenizers: From Vector Quantization to Binary Spherical Codes",
             "VQ-VAE, lookup-free quantization, and binary spherical quantization",
             "The encoder-quantizer-decoder pipeline for discretizing images and video, and how the quantizer moved from a learned codebook to a parameter-free sign to a sign on the unit sphere.",
             "generative-models"),
    BlogSpec("optimal-transport", "Optimal Transport: From Exact Linear Programs to Sinkhorn and Neural Potentials",
             "Four generations of OT solvers",
             "Exact LP formulations, entropic regularization and Sinkhorn, sliced OT, and unbalanced / Gromov-Wasserstein extensions.",
             "optimization"),
    BlogSpec("bayesian-optimization", "Bayesian Optimization with Gaussian Process Surrogates",
             "GP posteriors, covariance functions, acquisition strategies",
             "Gaussian process surrogates, posterior inference, covariance functions, and hyperparameter learning for black-box optimization.",
             "optimization"),
    BlogSpec("constrained-optimization-learning", "Differentiating Through Constrained Optimization: Implicit Layers and Convex Programs",
             "Implicit differentiation and optimization layers in deep networks",
             "Implicit differentiation of optimality conditions, perturbation methods, differentiable convex layers, and input convex networks.",
             "optimization"),
    BlogSpec("probabilistic-dl-foundations", "Probabilistic Deep Learning Foundations: Tractability versus Generality",
             "Exact inference, intractability, and approximation",
             "Exact inference under structural constraints, why neural generality breeds intractability, and approximation as a necessity.",
             "probabilistic-deep-learning"),
    BlogSpec("bayesian-neural-networks", "Bayesian Neural Networks: Evidence, HMC, and Function-Space Bayes",
             "The Bayesian program for deep networks",
             "The Bayesian program for neural networks, evidence and Occam factors, HMC, the NNGP limit, and mode-averaging ensembles.",
             "probabilistic-deep-learning"),
    BlogSpec("posterior-approximation", "Posterior Approximation: Variational Inference from Mean-Field to Cold Posteriors",
             "The ELBO, SVI, and the limits of Gaussian mean-field",
             "Variational inference and the ELBO, stochastic VI, mean-field Gaussian BNNs, tight bounds, and the cold posterior effect.",
             "probabilistic-deep-learning"),
    BlogSpec("gaussian-processes-deep-kernels", "Gaussian Processes and Deep Kernel Learning",
             "GP regression, marginal likelihood, scalable approximations",
             "The GP prior, posterior mean and variance, marginal likelihood, computational costs, and deep kernel learning.",
             "probabilistic-deep-learning"),
    BlogSpec("uncertainty-quantification", "Uncertainty Quantification: Predictive Variance, MC Dropout, and Deep Ensembles",
             "Aleatoric and epistemic uncertainty in deep models",
             "The predictive variance decomposition, heteroscedastic heads with MC dropout, prior networks, and deep ensembles.",
             "probabilistic-deep-learning"),
    BlogSpec("statistical-learning-foundations", "Classical Statistical Learning: ERM, Capacity Control, and Uniform Convergence",
             "The classical generalization theory deep learning inherited",
             "Empirical risk minimization, maximum likelihood as M-estimation, capacity control, and the classical uniform-convergence toolkit.",
             "statistical-deep-learning"),
    BlogSpec("pac-bayes-generalization", "PAC-Bayes Generalization Bounds: From McAllester to Nonvacuous Bounds",
             "PAC-Bayes bounds and their deep-learning revival",
             "The McAllester bound, deterministic versus stochastic classifiers, refinements, and nonvacuous bounds for deep networks.",
             "statistical-deep-learning"),
    BlogSpec("ntk-infinite-width", "The Neural Tangent Kernel and Infinite-Width Networks",
             "Gradient-flow ODEs, the NTK theorem, and its limits",
             "The NTK definition and parameterization, the gradient-flow ODE, the convergence theorem, and where the kernel picture breaks.",
             "statistical-deep-learning"),
    BlogSpec("benign-overfitting-double-descent", "Benign Overfitting and Double Descent",
             "Interpolation without catastrophe and the double-descent curve",
             "The double-descent curve, deep double descent, experimental protocol nuances, and the dynamical picture of benign overfitting.",
             "statistical-deep-learning"),
    BlogSpec("scaling-laws", "Neural Scaling Laws: Kaplan, Chinchilla, and Compute-Optimal Training",
             "Empirical scaling laws and compute-optimal model sizing",
             "Kaplan scaling laws, Chinchilla compute-optimal training, and the earlier empirical scaling literature.",
             "statistical-deep-learning"),
    BlogSpec("quantization-aware-training", "Quantization-Aware Training: Scales, Granularity, and Calibration",
             "Low-precision training and inference for deep networks",
             "Uniform affine quantization, symmetric versus asymmetric schemes, per-tensor versus per-channel granularity, and calibration.",
             "quantization-aware-training"),
    BlogSpec("inertial-motion-capture", "Sparse Inertial Motion Capture: IMU Models, Orientation, and Sensor Fusion",
             "IMU-based pose estimation from sparse sensors",
             "IMU measurement models, orientation estimation, sparse sensor configurations, and coordinate-frame handling.",
             "inertial-motion-capture"),
]


def main(slugs=()):
    if not shutil.which("pandoc"):
        sys.exit("Error: pandoc not found")
    for spec in BLOGS:
        if (slugs and spec.slug not in slugs) or not spec.source.exists():
            continue
        build_blog(spec)


if __name__ == "__main__":
    main(sys.argv[1:])
