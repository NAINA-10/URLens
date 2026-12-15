from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
import json
import os
import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from cache_store import cache_store
from extractor import ML_FEATURE_NAMES, extract_url_data, has_valid_web_host, normalize_url
from threat_feeds import check_live_threat_feeds, refresh_threat_feeds

_batch_executor = ThreadPoolExecutor(max_workers=5)
SCAN_CACHE_TTL = 600  # 10 minutes


@asynccontextmanager
async def lifespan(app: FastAPI):
    _batch_executor.submit(refresh_threat_feeds, True)
    yield


app = FastAPI(title="URLens Threat Scoring Engine", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = "model.joblib"
if not os.path.exists(MODEL_PATH):
    raise RuntimeError("model.joblib not found. Run 'python train_model.py' first.")

model = joblib.load(MODEL_PATH)


class ScanRequest(BaseModel):
    url: str


class BatchScanRequest(BaseModel):
    urls: list[str]


def compute_score_breakdown(extracted: dict, threat_hit: dict | None, ml_score: float) -> list[dict]:
    f = extracted["features"]
    html = extracted.get("html_inspection", {})
    age = f["domain_age_days"]

    if f["is_https"] and f["valid_ssl_cert"]:
        enc_score = 100
    elif f["is_https"]:
        enc_score = 45
    else:
        enc_score = 10

    if f["is_punycode"] or f["is_typosquat"] or f["has_ip_address"]:
        brand_score = 10
    elif extracted["is_verified_brand"]:
        brand_score = 100
    elif 0 <= age < 30:
        brand_score = 25
    elif f["has_shortener"]:
        brand_score = 45
    elif age >= 365:
        brand_score = 92
    else:
        brand_score = 72

    struct_score = 100
    struct_score -= min(50, f["suspicious_keyword_count"] * 22)
    if f["at_symbol"] or f["double_slash_redirect"]:
        struct_score -= 40
    if f["hyphen_count"] >= 3:
        struct_score -= 25
    if f["url_entropy"] > 3.9:
        struct_score -= 15
    if f["url_length"] > 85:
        struct_score -= 10
    struct_score = max(5, min(100, struct_score))

    if threat_hit:
        intel_score = 0
    elif html.get("checked") and html.get("external_form_actions"):
        intel_score = 15
    elif html.get("checked") and html.get("password_inputs", 0) > 0 and not (f["is_https"] and f["valid_ssl_cert"]):
        intel_score = 20
    elif html.get("checked") and html.get("password_inputs", 0) > 0:
        intel_score = 78
    else:
        intel_score = 96

    return [
        {"key": "encryption", "label": "Encryption & SSL", "score": enc_score},
        {"key": "brand", "label": "Brand & Domain Age", "score": brand_score},
        {"key": "structure", "label": "URL Structure", "score": struct_score},
        {"key": "intel", "label": "Threat Feeds & Page", "score": intel_score},
    ]


def build_signals(extracted: dict, threat_hit: dict | None) -> list[dict]:
    f = extracted["features"]
    html = extracted.get("html_inspection", {})
    age = f["domain_age_days"]
    signals = []

    if f["is_https"] and f["valid_ssl_cert"]:
        signals.append({
            "id": "privacy",
            "label": "Privacy Lock (HTTPS)",
            "status": "pass",
            "simple_detail": "Your connection is locked and private. Information sent here cannot be snooped on.",
            "tech_detail": "Valid TLS/SSL certificate verified via live handshake on port 443."
        })
    elif f["is_https"] and not f["valid_ssl_cert"]:
        signals.append({
            "id": "privacy",
            "label": "Unverified Security Lock",
            "status": "warn",
            "simple_detail": "The link claims to be locked, but its security certificate could not be confirmed.",
            "tech_detail": "Uses HTTPS scheme, but port 443 SSL socket verification failed or timed out."
        })
    else:
        signals.append({
            "id": "privacy",
            "label": "No Privacy Lock",
            "status": "fail",
            "simple_detail": "This site is not locked. Never type passwords, OTPs, or card numbers here.",
            "tech_detail": "Unencrypted HTTP connection (port 80); traffic is transmitted in plaintext."
        })

    if f["is_punycode"]:
        decoded = extracted["punycode_decoded"]
        signals.append({
            "id": "brand",
            "label": "Punycode Character Spoof",
            "status": "fail",
            "simple_detail": f"Hidden foreign characters detected! This domain uses lookalike symbols to imitate '{decoded}'.",
            "tech_detail": f"IDN Punycode (xn--) hostname detected; decodes to '{decoded}'."
        })
    elif f["is_typosquat"]:
        target = extracted["lookalike_target"]
        signals.append({
            "id": "brand",
            "label": "Lookalike Brand Trap",
            "status": "fail",
            "simple_detail": f"Spelling trick! This name looks like '{target}', which is a common scammer disguise.",
            "tech_detail": f"Typosquatting / brand-stem match detected against protected brand '{target}'."
        })
    elif f["has_ip_address"]:
        signals.append({
            "id": "brand",
            "label": "No Real Website Name",
            "status": "fail",
            "simple_detail": "This link uses raw numbers instead of a real company name. Scammers often do this to hide.",
            "tech_detail": "Raw IPv4 address used as host instead of a registered domain name."
        })
    elif f["has_shortener"]:
        signals.append({
            "id": "brand",
            "label": "Hidden Destination",
            "status": "warn",
            "simple_detail": "This is a shortened link that hides where you will actually land until you click it.",
            "tech_detail": "Known URL shortener domain detected; final redirect target could not be unrolled."
        })
    else:
        signals.append({
            "id": "brand",
            "label": "Genuine Domain Format",
            "status": "pass",
            "simple_detail": "Formatted like a regular website name and does not imitate popular bank or shopping brands.",
            "tech_detail": f"Registered domain structure verified with {f['subdomain_depth']} subdomain level(s)."
        })

    if 0 <= age < 30:
        signals.append({
            "id": "domain_age",
            "label": "Newly Created Website",
            "status": "fail",
            "simple_detail": f"This website was created only {age} day(s) ago. Scam sites are usually brand new.",
            "tech_detail": f"WHOIS creation_date indicates domain is {age} day(s) old (< 30-day high-risk threshold)."
        })
    elif 30 <= age < 180:
        signals.append({
            "id": "domain_age",
            "label": "Relatively Young Domain",
            "status": "warn",
            "simple_detail": f"This website is {age} days old. Be extra careful if it claims to be an established bank or brand.",
            "tech_detail": f"WHOIS domain age is {age} days (< 6 months)."
        })
    elif age >= 180:
        years = round(age / 365.25, 1)
        age_label = f"{years} years" if years >= 1.0 else f"{age} days"
        signals.append({
            "id": "domain_age",
            "label": "Established Website History",
            "status": "pass",
            "simple_detail": f"This domain has been registered for {age_label}, which is typical of real websites.",
            "tech_detail": f"WHOIS creation_date verified ({age} days / ~{years} years old)."
        })

    if f["suspicious_keyword_count"] > 0:
        kws = ", ".join(extracted["matched_keywords"][:4])
        signals.append({
            "id": "keywords",
            "label": "Urgent / Login Bait Words",
            "status": "fail" if f["suspicious_keyword_count"] >= 2 else "warn",
            "simple_detail": f"Contains words scammers use to rush you into logging in or verifying details ({kws}).",
            "tech_detail": f"Matched {f['suspicious_keyword_count']} high-risk lexical keyword(s): {kws}."
        })
    else:
        signals.append({
            "id": "keywords",
            "label": "No Tricky Bait Words",
            "status": "pass",
            "simple_detail": "The link text does not use suspicious 'verify account' or 'urgent login' tricks.",
            "tech_detail": "Zero credential-harvesting keywords detected in URL path or host."
        })

    if f["at_symbol"] or f["double_slash_redirect"] or f["hyphen_count"] >= 3:
        signals.append({
            "id": "readability",
            "label": "Disguised Link Tricks",
            "status": "fail",
            "simple_detail": "Uses extra dashes or symbols to look like a real brand when it actually goes somewhere else.",
            "tech_detail": "Obfuscation markers present (@ symbol, // redirect, or 3+ hyphens in hostname)."
        })
    elif f["url_entropy"] > 3.9 or f["url_length"] > 85:
        signals.append({
            "id": "readability",
            "label": "Unusually Random or Long",
            "status": "warn",
            "simple_detail": "The website name looks like random keyboard letters or is unusually long.",
            "tech_detail": f"Elevated Shannon entropy ({f['url_entropy']} bits) or URL length ({f['url_length']} chars)."
        })
    else:
        signals.append({
            "id": "readability",
            "label": "Clean & Readable Link",
            "status": "pass",
            "simple_detail": "The website name is clear, normal in length, and easy to read.",
            "tech_detail": f"Hostname entropy ({f['url_entropy']} bits) and length ({f['url_length']} chars) are normal."
        })

    if html.get("checked"):
        ext_actions = html.get("external_form_actions", [])
        pwd_count = html.get("password_inputs", 0)
        sens_count = html.get("sensitive_inputs", 0)

        if ext_actions:
            signals.append({
                "id": "html_form",
                "label": "External Form Submission",
                "status": "fail",
                "simple_detail": f"Danger! This page sends whatever you type to a different external website ({ext_actions[0]}).",
                "tech_detail": f"HTML <form> action posts data cross-domain to {', '.join(ext_actions)}."
            })
        elif pwd_count > 0 and not (f["is_https"] and f["valid_ssl_cert"]):
            signals.append({
                "id": "html_form",
                "label": "Unsafe Password Box",
                "status": "fail",
                "simple_detail": "This page asks for a password without a verified security lock. Never enter your password here.",
                "tech_detail": f"Detected {pwd_count} <input type='password'> field(s) over unverified/insecure transport."
            })
        elif pwd_count > 0 or sens_count > 0:
            signals.append({
                "id": "html_form",
                "label": "Login / Password Page",
                "status": "warn",
                "simple_detail": "This page contains a login or OTP input box. Only type details if you trust the website owner above.",
                "tech_detail": f"HTML inspection found {pwd_count} password input(s) and {sens_count} sensitive field(s)."
            })
        else:
            signals.append({
                "id": "html_form",
                "label": "No Hidden Password Traps",
                "status": "pass",
                "simple_detail": "Page scan found no suspicious password boxes or external data-stealing forms.",
                "tech_detail": f"Inspected {html.get('form_count', 0)} HTML form(s); zero password or cross-origin form actions."
            })

    return signals


def evaluate_single_url(raw_url: str, deep_html: bool = True) -> dict:
    cache_key = f"scan:{raw_url.strip().lower()}|html={deep_html}"
    cached = cache_store.get(cache_key)
    if cached is not None:
        return cached

    extracted = extract_url_data(
        raw_url,
        check_live_ssl=True,
        check_redirects=True,
        check_html=deep_html,
        check_whois=True,
    )
    domain = extracted["parts"]["domain"]
    subdomain = extracted["parts"]["subdomain"]
    age = extracted["features"]["domain_age_days"]

    threat_hit = check_live_threat_feeds(extracted["normalized_url"], domain)

    ml_vector = [extracted["features"][name] for name in ML_FEATURE_NAMES]
    feature_df = pd.DataFrame([ml_vector], columns=ML_FEATURE_NAMES)
    probabilities = model.predict_proba(feature_df)[0]
    raw_ml_score = round(float(probabilities[1]) * 100, 1)
    trust_score = raw_ml_score

    html_info = extracted.get("html_inspection", {})

    if threat_hit:
        trust_score = 0.0
    elif extracted["features"]["is_punycode"]:
        trust_score = round(min(trust_score * 0.25, 18.0), 1)
    elif extracted["features"]["is_typosquat"] and trust_score > 30:
        trust_score = round(min(trust_score * 0.35, 28.0), 1)
    elif 0 <= age < 30 and trust_score > 40:
        trust_score = round(min(trust_score * 0.45, 35.0), 1)
    elif html_info.get("checked") and html_info.get("external_form_actions"):
        trust_score = round(min(trust_score * 0.4, 25.0), 1)
    elif (
        html_info.get("checked")
        and html_info.get("password_inputs", 0) > 0
        and not (extracted["features"]["is_https"] and extracted["features"]["valid_ssl_cert"])
    ):
        trust_score = round(min(trust_score * 0.45, 30.0), 1)

    if extracted["features"]["is_punycode"]:
        owner_note = (
            f"Warning: '{domain}' uses hidden Punycode characters ({extracted['punycode_decoded']}) "
            "to mimic a real brand."
        )
    elif extracted["features"]["is_typosquat"]:
        owner_note = (
            f"Warning: This site is '{domain}', which looks suspiciously similar to the real "
            f"'{extracted['lookalike_target']}'."
        )
    elif extracted["features"]["has_ip_address"]:
        owner_note = f"This link has no real company name—it goes to a raw server number ({domain})."
    elif subdomain != "none" and subdomain != "www":
        owner_note = f"This link actually belongs to {domain} (inside its '{subdomain}' section). Make sure you recognize {domain}."
    else:
        owner_note = f"This link goes directly to {domain}."

    if threat_hit:
        verdict = "Stop — Confirmed Scam / Malware Link"
        risk_level = "high"
        summary = f"This link is listed in {threat_hit['source']} ({threat_hit['threat_type']})."
        action_tip = "Close this immediately. Do not open the link, download files, or enter any passwords or OTPs."
    elif trust_score >= 75:
        verdict = "Safe to Open"
        risk_level = "low"
        summary = "This link looks genuine and safe for everyday browsing."
        action_tip = "You can open this link normally. Still, only enter passwords if you expected to visit this site."
    elif trust_score >= 45:
        verdict = "Be Careful"
        risk_level = "medium"
        summary = "Some parts of this link look unusual. Double-check who sent it before trusting it."
        action_tip = "Do not type passwords, OTPs, or bank details here unless you are 100% sure who owns this website."
    else:
        verdict = "Stop — Likely Fake or Scam"
        risk_level = "high"
        summary = "This link shows strong signs of a fake website designed to steal information."
        action_tip = "Do not open this link, and do not share any personal details, OTPs, or passwords."

    result_payload = {
        "normalized_url": extracted["normalized_url"],
        "unrolled_from": extracted["unrolled_from"],
        "redirect_chain": extracted["redirect_chain"],
        "lookalike_target": extracted["lookalike_target"],
        "punycode_decoded": extracted["punycode_decoded"],
        "is_verified_brand": extracted["is_verified_brand"],
        "domain_age_days": age,
        "threat_feed_hit": threat_hit,
        "html_inspection": html_info,
        "ml_confidence": raw_ml_score,
        "score_breakdown": compute_score_breakdown(extracted, threat_hit, raw_ml_score),
        "trust_score": trust_score,
        "verdict": verdict,
        "risk_level": risk_level,
        "summary": summary,
        "action_tip": action_tip,
        "owner_note": owner_note,
        "parts": extracted["parts"],
        "signals": build_signals(extracted, threat_hit),
        "raw_features": extracted["features"],
        "metrics": {
            "length": extracted["features"]["url_length"],
            "entropy": extracted["features"]["url_entropy"],
            "subdomains": extracted["features"]["subdomain_depth"],
        }
    }

    cache_store.set(cache_key, result_payload, SCAN_CACHE_TTL)
    return result_payload


@app.get("/")
def health_check():
    return {"service": "URLens API", "status": "online"}


@app.get("/api/benchmarks")
def get_benchmarks():
    if os.path.exists("model_report.json"):
        with open("model_report.json") as f:
            return json.load(f)
    return {"message": "Run train_model.py to generate benchmark metrics."}


@app.post("/api/scan")
def scan_url(payload: ScanRequest):
    raw = payload.url.strip()
    if not raw or "." not in raw:
        raise HTTPException(status_code=400, detail="Please paste a valid website link (for example: google.com).")
    normalized = normalize_url(raw)
    if not has_valid_web_host(normalized):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid website URL (for example, https://example.com)."
        )
    return evaluate_single_url(raw, deep_html=True)


@app.post("/api/scan-batch")
def scan_batch(payload: BatchScanRequest):
    unique_urls = []
    seen = set()
    for u in payload.urls:
        cleaned = u.strip()
        if cleaned and "." in cleaned and cleaned.lower() not in seen:
            seen.add(cleaned.lower())
            unique_urls.append(cleaned)
        if len(unique_urls) >= 10:
            break

    if not unique_urls:
        raise HTTPException(status_code=400, detail="No valid website links found in the pasted text.")

    results = list(_batch_executor.map(lambda link: evaluate_single_url(link, deep_html=False), unique_urls))
    high_risk_count = sum(1 for r in results if r["risk_level"] == "high")
    caution_count = sum(1 for r in results if r["risk_level"] == "medium")

    return {
        "total_scanned": len(results),
        "high_risk_count": high_risk_count,
        "caution_count": caution_count,
        "results": results,
    }