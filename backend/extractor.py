from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeout
from datetime import datetime, timezone
import ipaddress
import math
import re
import socket
import ssl
import urllib.request
import urllib.error
from html.parser import HTMLParser
from urllib.parse import urlparse, urljoin
import tldextract
from top_domains import TOP_DOMAINS
import socket
from urllib.parse import urlparse

try:
    import whois
    HAS_WHOIS = True
except ImportError:
    HAS_WHOIS = False

FEATURE_NAMES = [
    "url_length",
    "hostname_length",
    "path_length",
    "dot_count",
    "hyphen_count",
    "at_symbol",
    "double_slash_redirect",
    "digit_ratio",
    "subdomain_depth",
    "has_ip_address",
    "is_https",
    "has_shortener",
    "suspicious_keyword_count",
    "url_entropy",
    "valid_ssl_cert",
    "is_typosquat",
    "is_punycode",
    "domain_age_days",
]

ML_FEATURE_NAMES = [
    "url_length",
    "hostname_length",
    "path_length",
    "dot_count",
    "hyphen_count",
    "at_symbol",
    "double_slash_redirect",
    "digit_ratio",
    "subdomain_depth",
    "has_ip_address",
    "is_https",
    "has_shortener",
    "suspicious_keyword_count",
    "url_entropy",
    "valid_ssl_cert",
    "is_typosquat",
]

SHORTENERS = {
    "bit.ly", "tinyurl.com", "goo.gl", "t.co", "ow.ly",
    "is.gd", "buff.ly", "adf.ly", "bit.do", "cutt.ly", "rb.gy", "shorturl.at"
}

RISK_KEYWORDS = {
    "login", "signin", "verify", "update", "secure", "account",
    "banking", "confirm", "wallet", "suspend", "unlock", "webscr",
    "paypal", "support", "billing", "recovery", "auth", "kyc", "otp"
}

PROTECTED_BRANDS = {
    "google.com", "youtube.com", "gmail.com", "microsoft.com", "apple.com",
    "amazon.com", "amazon.in", "flipkart.com", "paypal.com", "netflix.com",
    "instagram.com", "facebook.com", "whatsapp.com", "linkedin.com", "github.com",
    "hdfcbank.com", "icicibank.com", "sbi.co.in", "onlinesbi.sbi", "axisbank.com",
    "kotak.com", "paytm.com", "phonepe.com", "gpay.app", "irctc.co.in",
    "uidai.gov.in", "incometax.gov.in", "epfindia.gov.in", "npci.org.in"
}

BRAND_STEMS = {
    "google": "google.com",
    "gmail": "gmail.com",
    "microsoft": "microsoft.com",
    "apple": "apple.com",
    "amazon": "amazon.in",
    "flipkart": "flipkart.com",
    "paypal": "paypal.com",
    "netflix": "netflix.com",
    "instagram": "instagram.com",
    "facebook": "facebook.com",
    "whatsapp": "whatsapp.com",
    "hdfc": "hdfcbank.com",
    "icici": "icicibank.com",
    "sbi": "sbi.co.in",
    "axisbank": "axisbank.com",
    "kotak": "kotak.com",
    "paytm": "paytm.com",
    "phonepe": "phonepe.com",
    "irctc": "irctc.co.in",
    "uidai": "uidai.gov.in",
    "aadhaar": "uidai.gov.in",
    "incometax": "incometax.gov.in",
    "epfo": "epfindia.gov.in",
}

SENSITIVE_INPUT_HINTS = {"password", "passwd", "pwd", "otp", "pin", "cvv", "aadhaar", "pan", "kyc"}
OBFUSCATION_PATTERNS = ("atob(", "eval(", "fromcharcode", "document.write(", "unescape(")

_whois_cache: dict[str, int] = {}
_io_executor = ThreadPoolExecutor(max_workers=8)


def is_safe_public_target(hostname: str) -> bool:
    """Blocks SSRF attempts against loopback, private LANs, link-local, and internal hosts."""
    if not hostname:
        return False
    lower_host = hostname.lower().strip().strip("[]")
    if lower_host in {"localhost"} or lower_host.endswith((".local", ".internal", ".test", ".invalid")):
        return False

    # Direct IP literal check first (works even offline or in sandboxed tests)
    try:
        literal_ip = ipaddress.ip_address(lower_host)
        return bool(literal_ip.is_global and not literal_ip.is_multicast)
    except ValueError:
        pass

    try:
        addr_infos = socket.getaddrinfo(lower_host, None)
        if not addr_infos:
            return False
        for info in addr_infos:
            ip_str = info[4][0]
            ip_obj = ipaddress.ip_address(ip_str)
            if not ip_obj.is_global or ip_obj.is_multicast:
                return False
        return True
    except Exception:
        return False


def _lookup_whois_sync(domain: str) -> int:
    if not HAS_WHOIS or not domain or "." not in domain:
        return -1
    if domain.endswith((".test", ".local", ".invalid", ".example")):
        return -1
    try:
        record = whois.whois(domain)
        creation = record.creation_date
        if isinstance(creation, list):
            creation = creation[0]
        if not isinstance(creation, datetime):
            return -1
        creation_naive = creation.replace(tzinfo=None)
        now_naive = datetime.now(timezone.utc).replace(tzinfo=None)
        age_days = (now_naive - creation_naive).days
        return max(0, int(age_days))
    except Exception:
        return -1


def get_domain_age_days(registered_domain: str, timeout: float = 2.0) -> int:
    domain = registered_domain.lower().strip()
    if not domain:
        return -1
    if domain in _whois_cache:
        return _whois_cache[domain]

    future = _io_executor.submit(_lookup_whois_sync, domain)
    try:
        age = future.result(timeout=timeout)
    except (FuturesTimeout, Exception):
        age = -1

    _whois_cache[domain] = age
    return age


def detect_punycode(hostname: str) -> tuple[int, str]:
    host = hostname.lower().strip()
    if not host:
        return 0, ""
    labels = host.split(".")
    if any(lbl.startswith("xn--") for lbl in labels):
        try:
            decoded = host.encode("ascii").decode("idna")
        except Exception:
            decoded = host
        return 1, decoded
    return 0, ""


class _FormInspector(HTMLParser):
    def __init__(self, base_domain: str):
        super().__init__()
        self.base_domain = base_domain.lower()
        self.form_count = 0
        self.password_inputs = 0
        self.sensitive_inputs = 0
        self.external_form_actions = []
        self.has_meta_refresh = False
        self.has_obfuscated_js = False
        self._in_script = False

    def handle_starttag(self, tag, attrs):
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        t = tag.lower()

        if t == "script":
            self._in_script = True
        elif t == "meta":
            if attr_map.get("http-equiv", "").lower() == "refresh":
                self.has_meta_refresh = True
        elif t == "form":
            self.form_count += 1
            action = attr_map.get("action", "").strip()
            if action.startswith(("http://", "https://")):
                action_ext = tldextract.extract(action)
                action_domain = (
                    f"{action_ext.domain}.{action_ext.suffix}"
                    if action_ext.suffix
                    else action_ext.domain
                ).lower()
                if action_domain and self.base_domain and action_domain != self.base_domain:
                    self.external_form_actions.append(action_domain)
        elif t == "input":
            input_type = attr_map.get("type", "text").lower()
            combined_meta = " ".join([
                input_type,
                attr_map.get("name", ""),
                attr_map.get("id", ""),
                attr_map.get("placeholder", ""),
            ]).lower()

            if input_type == "password":
                self.password_inputs += 1
            if any(hint in combined_meta for hint in SENSITIVE_INPUT_HINTS):
                self.sensitive_inputs += 1

    def handle_endtag(self, tag):
        if tag.lower() == "script":
            self._in_script = False

    def handle_data(self, data):
        if self._in_script and data:
            lower_js = data.lower()
            if any(sig in lower_js for sig in OBFUSCATION_PATTERNS):
                self.has_obfuscated_js = True


class _NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def inspect_html_page(url: str, registered_domain: str) -> dict:
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not is_safe_public_target(parsed.hostname or ""):
        return {"checked": False, "reason": "blocked_non_public_target"}

    try:
        opener = urllib.request.build_opener(_NoRedirectHandler)
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (compatible; URLens-Inspector/1.0)",
                "Accept": "text/html",
            },
        )
        with opener.open(req, timeout=2.0) as resp:
            content_type = resp.headers.get("Content-Type", "").lower()
            if "text/html" not in content_type and "application/xhtml" not in content_type:
                return {"checked": False, "reason": "non_html"}
            html_bytes = resp.read(150_000)
            html_text = html_bytes.decode("utf-8", errors="ignore")

        parser = _FormInspector(registered_domain)
        parser.feed(html_text)
        return {
            "checked": True,
            "form_count": parser.form_count,
            "password_inputs": parser.password_inputs,
            "sensitive_inputs": parser.sensitive_inputs,
            "external_form_actions": list(set(parser.external_form_actions)),
            "has_meta_refresh": parser.has_meta_refresh,
            "has_obfuscated_js": parser.has_obfuscated_js,
        }
    except Exception:
        return {"checked": False, "reason": "unreachable_or_blocked"}


def normalize_url(raw_url: str) -> str:
    url = raw_url.strip().strip("[]()<>\"'")
    if not re.match(r"^https?://", url, re.IGNORECASE):
        url = "https://" + url
    return url

def has_valid_web_host(normalized_url: str) -> bool:
    parsed = urlparse(normalized_url)
    host = (parsed.hostname or "").strip().lower()
    if not host:
        return False

    # Reject single-label names (no dot) and common code/file extensions masquerading as hosts
    non_web_suffixes = (
        ".jsx", ".js", ".ts", ".tsx", ".py", ".html", ".css",
        ".json", ".xml", ".txt", ".csv", ".pdf", ".png", ".jpg", ".jpeg", ".svg"
    )
    if "." not in host or host.endswith(non_web_suffixes):
        return False

    # Require a valid public IP or resolvable DNS record
    if not is_safe_public_target(host):
        return False

    return True

def calculate_entropy(text: str) -> float:
    if not text:
        return 0.0
    freq = {char: text.count(char) / len(text) for char in set(text)}
    return -sum(p * math.log2(p) for p in freq.values())


def levenshtein_distance(s1: str, s2: str) -> int:
    if len(s1) < len(s2):
        return levenshtein_distance(s2, s1)
    if len(s2) == 0:
        return len(s1)
    prev_row = list(range(len(s2) + 1))
    for i, c1 in enumerate(s1):
        curr_row = [i + 1]
        for j, c2 in enumerate(s2):
            insertions = prev_row[j + 1] + 1
            deletions = curr_row[j] + 1
            substitutions = prev_row[j] + (c1 != c2)
            curr_row.append(min(insertions, deletions, substitutions))
        prev_row = curr_row
    return prev_row[-1]


def normalize_homoglyphs(text: str) -> str:
    replacements = {
        "0": "o",
        "1": "l",
        "3": "e",
        "4": "a",
        "5": "s",
        "@": "a",
        "$": "s",
    }
    cleaned = "".join(replacements.get(ch, ch) for ch in text.lower())
    return cleaned.replace("rn", "m").replace("vv", "w")


def detect_typosquatting(registered_domain: str) -> tuple[int, str]:
    domain = registered_domain.lower().strip()
    if not domain or domain in PROTECTED_BRANDS or domain in TOP_DOMAINS:
        return 0, ""

    domain_base = domain.split(".")[0]
    norm_domain_base = normalize_homoglyphs(domain_base)

    # Split hyphenated tokens (e.g., "sbi-kyc-update" -> ["sbi", "kyc", "update"])
    tokens = set(re.split(r"[-_]+", norm_domain_base))
    for stem, official_brand in BRAND_STEMS.items():
        if stem in tokens or (len(stem) >= 4 and stem in norm_domain_base):
            if domain != official_brand:
                return 1, official_brand

    # Edit-distance / homoglyph check on primary stem
    primary_stem = norm_domain_base.split("-")[0]
    for brand in PROTECTED_BRANDS:
        brand_base = brand.split(".")[0]
        if len(brand_base) < 4:
            continue

        if primary_stem == brand_base and domain != brand:
            return 1, brand

        dist = levenshtein_distance(primary_stem, brand_base)
        max_allowed = 1 if len(brand_base) <= 6 else 2
        if 0 < dist <= max_allowed:
            return 1, brand

    return 0, ""


def unroll_redirects(start_url: str, max_hops: int = 5) -> list[str]:
    chain = [start_url]
    current = start_url
    opener = urllib.request.build_opener(_NoRedirectHandler)

    for _ in range(max_hops):
        parsed = urlparse(current)
        if parsed.scheme not in ("http", "https") or not is_safe_public_target(parsed.hostname or ""):
            break
        try:
            req = urllib.request.Request(
                current,
                method="HEAD",
                headers={"User-Agent": "URLens-Security-Inspector/1.0"}
            )
            with opener.open(req, timeout=2.0) as resp:
                location = resp.headers.get("Location")
                if not location:
                    break
                next_url = urljoin(current, location)
                if next_url in chain:
                    break
                chain.append(next_url)
                current = next_url
        except urllib.error.HTTPError as e:
            if e.code in (301, 302, 303, 307, 308):
                location = e.headers.get("Location")
                if not location:
                    break
                next_url = urljoin(current, location)
                if next_url in chain:
                    break
                chain.append(next_url)
                current = next_url
            else:
                break
        except Exception:
            break

    return chain


def check_ssl_certificate(hostname: str) -> int:
    if not is_safe_public_target(hostname):
        return 0
    try:
        context = ssl.create_default_context()
        with socket.create_connection((hostname, 443), timeout=1.8) as sock:
            with context.wrap_socket(sock, server_hostname=hostname):
                return 1
    except Exception:
        return 0


def extract_url_data(
    raw_url: str,
    check_live_ssl: bool = True,
    check_redirects: bool = False,
    check_html: bool = False,
    check_whois: bool = False,
) -> dict:
    initial_url = normalize_url(raw_url)
    initial_ext = tldextract.extract(initial_url)
    initial_domain = (
        f"{initial_ext.domain}.{initial_ext.suffix}"
        if initial_ext.suffix
        else initial_ext.domain
    ).lower()

    redirect_chain = [initial_url]
    if check_redirects and initial_domain in SHORTENERS:
        redirect_chain = unroll_redirects(initial_url)

    url = redirect_chain[-1]
    parsed = urlparse(url)
    ext = tldextract.extract(url)

    hostname = parsed.hostname or ""
    path = parsed.path or ""
    registered_domain = f"{ext.domain}.{ext.suffix}" if ext.suffix else ext.domain
    subdomains = [s for s in ext.subdomain.split(".") if s and s != "www"]

    has_ip = 1 if re.match(r"^\d{1,3}(\.\d{1,3}){3}$", hostname) else 0
    digits = sum(c.isdigit() for c in url)
    digit_ratio = round(digits / max(len(url), 1), 4)

    lower_url = url.lower()
    keyword_hits = [kw for kw in RISK_KEYWORDS if kw in lower_url]
    is_https = 1 if parsed.scheme.lower() == "https" else 0

    ssl_future = (
        _io_executor.submit(check_ssl_certificate, hostname)
        if (check_live_ssl and not has_ip)
        else None
    )
    whois_future = (
        _io_executor.submit(get_domain_age_days, registered_domain)
        if (check_whois and not has_ip)
        else None
    )
    html_future = (
        _io_executor.submit(inspect_html_page, url, registered_domain)
        if check_html
        else None
    )

    ssl_valid = ssl_future.result() if ssl_future else is_https
    domain_age_days = whois_future.result() if whois_future else -1
    html_inspection = html_future.result() if html_future else {"checked": False, "reason": "skipped"}

    is_typosquat, lookalike_target = (0, "") if has_ip else detect_typosquatting(registered_domain)
    is_punycode, punycode_decoded = (0, "") if has_ip else detect_punycode(hostname)

    features = {
        "url_length": len(url),
        "hostname_length": len(hostname),
        "path_length": len(path),
        "dot_count": url.count("."),
        "hyphen_count": hostname.count("-"),
        "at_symbol": 1 if "@" in url else 0,
        "double_slash_redirect": 1 if url.rfind("//") > 7 else 0,
        "digit_ratio": digit_ratio,
        "subdomain_depth": len(subdomains),
        "has_ip_address": has_ip,
        "is_https": is_https,
        "has_shortener": 1 if registered_domain.lower() in SHORTENERS else 0,
        "suspicious_keyword_count": len(keyword_hits),
        "url_entropy": round(calculate_entropy(hostname), 4),
        "valid_ssl_cert": ssl_valid,
        "is_typosquat": is_typosquat,
        "is_punycode": is_punycode,
        "domain_age_days": domain_age_days,
    }

    ml_feature_vector = [features[name] for name in ML_FEATURE_NAMES]

    return {
        "normalized_url": url,
        "unrolled_from": initial_url if len(redirect_chain) > 1 else None,
        "redirect_chain": redirect_chain,
        "lookalike_target": lookalike_target,
        "punycode_decoded": punycode_decoded,
        "is_verified_brand": registered_domain.lower() in TOP_DOMAINS,
        "html_inspection": html_inspection,
        "parts": {
            "protocol": parsed.scheme,
            "subdomain": ext.subdomain or "none",
            "domain": registered_domain or hostname,
            "path": path if path else "/",
        },
        "features": features,
        "feature_vector": ml_feature_vector,
        "matched_keywords": keyword_hits,
    }