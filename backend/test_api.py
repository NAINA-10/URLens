import pytest
from fastapi.testclient import TestClient

try:
    from main import app
    HAS_MODEL = True
except RuntimeError:
    HAS_MODEL = False

pytestmark = pytest.mark.skipif(not HAS_MODEL, reason="model.joblib not trained yet")
client = TestClient(app)


def test_health_endpoint():
    res = client.get("/")
    assert res.status_code == 200
    assert res.json()["status"] == "online"


def test_rejects_malformed_url():
    res = client.post("/api/scan", json={"url": "not-a-valid-link"})
    assert res.status_code == 400


def test_detects_punycode_spoof():
    res = client.post("/api/scan", json={"url": "http://xn--pple-43d.com/signin"})
    assert res.status_code == 200
    body = res.json()
    assert body["raw_features"]["is_punycode"] == 1
    assert body["risk_level"] == "high"
    assert body["trust_score"] <= 20.0


def test_blocks_ssrf_loopback_target():
    res = client.post("/api/scan", json={"url": "http://127.0.0.1:8000/admin"})
    assert res.status_code == 200
    body = res.json()
    assert body["raw_features"]["valid_ssl_cert"] == 0
    assert body["domain_age_days"] == -1
    assert body["html_inspection"]["reason"] == "blocked_non_public_target"


def test_batch_scan_caps_at_ten_urls():
    urls = [f"https://example{i}.org" for i in range(15)]
    res = client.post("/api/scan-batch", json={"urls": urls})
    assert res.status_code == 200
    body = res.json()
    assert body["total_scanned"] == 10
    assert len(body["results"]) == 10