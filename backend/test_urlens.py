from fastapi.testclient import TestClient
from extractor import detect_punycode, detect_typosquatting, extract_url_data, is_safe_public_target
from main import app

client = TestClient(app)


def test_punycode_detection():
    flagged, decoded = detect_punycode("xn--pple-43d.com")
    assert flagged == 1
    assert "com" in decoded


def test_typosquat_and_brand_stem_detection():
    flagged_typo, target_typo = detect_typosquatting("hdfcbnk.com")
    assert flagged_typo == 1
    assert target_typo == "hdfcbank.com"

    flagged_stem, target_stem = detect_typosquatting("sbi-kyc-update.com")
    assert flagged_stem == 1
    assert target_stem == "sbi.co.in"


def test_ssrf_blocks_private_and_loopback_hosts():
    assert is_safe_public_target("127.0.0.1") is False
    assert is_safe_public_target("localhost") is False
    assert is_safe_public_target("169.254.169.254") is False
    assert is_safe_public_target("192.168.1.10") is False


def test_extract_url_data_structure():
    res = extract_url_data(
        "https://github.com/login",
        check_live_ssl=False,
        check_redirects=False,
        check_whois=False,
    )
    assert res["normalized_url"] == "https://github.com/login"
    assert res["parts"]["domain"] == "github.com"
    assert len(res["feature_vector"]) == 16


def test_scan_endpoint_rejects_invalid_input():
    resp = client.post("/api/scan", json={"url": "not-a-valid-url"})
    assert resp.status_code == 400


def test_batch_endpoint_enforces_cap_and_filters_invalid():
    urls = [f"https://example{i}.com" for i in range(15)] + ["invalid"]
    resp = client.post("/api/scan-batch", json={"urls": urls})
    assert resp.status_code == 200
    body = resp.json()
    assert body["total_scanned"] == 10