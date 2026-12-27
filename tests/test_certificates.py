"""Certificates and issuers: the expiry checks and the one line both CVs print."""
import pytest

from builder import build_cv, build_html
from builder.build_utils import _issuer, _normalize_certificate, certificate_line

ORGS = {"ets": {"name": "Educational Testing Service", "short": "ETS", "logo": "ets.png"}}
TOEFL = {"name": "TOEFL iBT", "org": "ETS", "score": "5.0/6 (100/120, C1)",
         "date": "2026-11-28", "expires": "2028-11-28"}


def test_issuer_resolves_a_pool_key_and_keeps_a_plain_name():
    keyed, plain = {"org": "ets"}, {"org": "IEEE/SRMC'22"}
    _issuer(keyed, ORGS)
    _issuer(plain, ORGS)
    assert keyed["organization"] == "Educational Testing Service (ETS)" and keyed["logo"] == "ets.png"
    assert plain["organization"] == "IEEE/SRMC'22" and "logo" not in plain


def test_certificate_line():
    c = dict(TOEFL)
    _normalize_certificate(c, ORGS)
    assert certificate_line(c) == "5.0/6 (100/120, C1), ETS, November 2026, valid until November 2028"


def test_expires_must_follow_date():
    with pytest.raises(SystemExit):
        _normalize_certificate({**TOEFL, "expires": "2026-11-28"}, ORGS)


def test_an_expired_certificate_warns(capsys):
    _normalize_certificate({**TOEFL, "date": "2021-10-30", "expires": "2023-10-30"}, ORGS)
    assert "expired on 2023-10-30" in capsys.readouterr().err


def test_both_cvs_print_the_same_line():
    c = dict(TOEFL)
    _normalize_certificate(c, ORGS)
    data = {"extracurricular": {"certificates": [c]}}
    line = certificate_line(c)
    assert line in build_html.render_certificates(data)
    assert build_cv.render_certificates(data) == f"\\cvfield{{TOEFL iBT}}{{{build_cv.tex_escape(line)}}}"


def test_no_certificates_no_section():
    assert build_html.render_certificates({"extracurricular": {}}) == ""
    assert build_cv.render_certificates({"extracurricular": {}}) == ""
