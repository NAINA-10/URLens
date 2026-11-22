import os
import time
import urllib.parse
import urllib.request

OPENPHISH_FEED_URLS = [
    "https://raw.githubusercontent.com/openphish/public_feed/refs/heads/main/feed.txt",
    "https://openphish.com/feed.txt",
]
URLHAUS_RECENT_FEED = "https://urlhaus.abuse.ch/downloads/text_online/"
URLHAUS_API_ENDPOINT = "https://urlhaus-api.abuse.ch/v1/url/"

CACHE_TTL_SECONDS = 6 * 3600  # Refresh cached feeds every 6 hours
_feed_cache = {
    "last_updated": 0.0,
    "openphish_urls": set(),
    "openphish_hosts": set(),
    "urlhaus_urls": set(),
    "urlhaus_hosts": set(),
}


def _canonical_url(url: str) -> str:
    cleaned = url.strip().lower()
    for prefix in ("https://", "http://"):
        if cleaned.startswith(prefix):
            cleaned = cleaned[len(prefix):]
    return cleaned.rstrip("/")


def _extract_host(url: str) -> str:
    parsed = urllib.parse.urlparse(url if "://" in url else f"http://{url}")
    return (parsed.hostname or "").lower()


def _fetch_lines(url: str, timeout: float = 4.0) -> list[str]:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "URLens-ThreatIntel/1.0"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8", errors="ignore")
    return [line.strip() for line in raw.splitlines() if line.strip() and not line.startswith("#")]


def refresh_threat_feeds(force: bool = False) -> None:
    now = time.time()
    if not force and (now - _feed_cache["last_updated"]) < CACHE_TTL_SECONDS and _feed_cache["openphish_urls"]:
        return

    openphish_urls, openphish_hosts = set(), set()
    for feed_url in OPENPHISH_FEED_URLS:
        try:
            for line in _fetch_lines(feed_url):
                openphish_urls.add(_canonical_url(line))
                host = _extract_host(line)
                if host:
                    openphish_hosts.add(host)
            if openphish_urls:
                break
        except Exception:
            continue

    urlhaus_urls, urlhaus_hosts = set(), set()
    try:
        for line in _fetch_lines(URLHAUS_RECENT_FEED):
            urlhaus_urls.add(_canonical_url(line))
            host = _extract_host(line)
            if host:
                urlhaus_hosts.add(host)
    except Exception:
        pass

    if openphish_urls:
        _feed_cache["openphish_urls"] = openphish_urls
        _feed_cache["openphish_hosts"] = openphish_hosts
    if urlhaus_urls:
        _feed_cache["urlhaus_urls"] = urlhaus_urls
        _feed_cache["urlhaus_hosts"] = urlhaus_hosts
    _feed_cache["last_updated"] = now


def _query_urlhaus_api(target_url: str) -> dict | None:
    auth_key = os.getenv("URLHAUS_AUTH_KEY", "").strip()
    if not auth_key:
        return None
    try:
        data = urllib.parse.urlencode({"url": target_url}).encode("utf-8")
        req = urllib.request.Request(
            URLHAUS_API_ENDPOINT,
            data=data,
            method="POST",
            headers={
                "Auth-Key": auth_key,
                "User-Agent": "URLens-ThreatIntel/1.0",
            },
        )
        with urllib.request.urlopen(req, timeout=2.5) as resp:
            import json
            payload = json.loads(resp.read().decode("utf-8", errors="ignore"))
            if payload.get("query_status") == "ok" and payload.get("url_status") == "online":
                return {
                    "source": "URLhaus Live API (abuse.ch)",
                    "threat_type": payload.get("threat", "malware_distribution"),
                    "reference": payload.get("urlhaus_reference", "https://urlhaus.abuse.ch/"),
                }
    except Exception:
        return None
    return None


def check_live_threat_feeds(normalized_url: str, registered_domain: str) -> dict | None:
    """Checks a URL and its domain against OpenPhish and URLhaus threat intelligence."""
    refresh_threat_feeds(force=False)

    canon = _canonical_url(normalized_url)
    host = _extract_host(normalized_url)
    domain = registered_domain.lower().strip()

    # 1. Exact or host match in OpenPhish Community Feed
    if canon in _feed_cache["openphish_urls"] or host in _feed_cache["openphish_hosts"] or domain in _feed_cache["openphish_hosts"]:
        return {
            "source": "OpenPhish Community Feed",
            "threat_type": "Confirmed Active Phishing Site",
            "reference": "https://openphish.com/",
        }

    # 2. Exact or host match in URLhaus Malware Feed
    if canon in _feed_cache["urlhaus_urls"] or host in _feed_cache["urlhaus_hosts"] or domain in _feed_cache["urlhaus_hosts"]:
        return {
            "source": "URLhaus Malware Feed (abuse.ch)",
            "threat_type": "Malware Distribution / Dropper Link",
            "reference": "https://urlhaus.abuse.ch/",
        }

    # 3. Optional real-time URLhaus API check if URLHAUS_AUTH_KEY is configured
    return _query_urlhaus_api(normalized_url)