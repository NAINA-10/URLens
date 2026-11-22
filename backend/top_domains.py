import os

CORE_PROTECTED_DOMAINS = {
    "google.com", "youtube.com", "gmail.com", "microsoft.com", "apple.com",
    "amazon.com", "amazon.in", "flipkart.com", "paypal.com", "netflix.com",
    "instagram.com", "facebook.com", "whatsapp.com", "linkedin.com", "github.com", "github.blog",
    "hdfcbank.com", "icicibank.com", "sbi.co.in", "onlinesbi.sbi", "axisbank.com",
    "kotak.com", "paytm.com", "phonepe.com", "gpay.app", "irctc.co.in",
    "uidai.gov.in", "incometax.gov.in", "epfindia.gov.in", "npci.org.in",
    "wikipedia.org", "stackoverflow.com", "python.org", "mozilla.org",
}


def load_top_domains(path: str = "top_domains.txt", limit: int = 100_000) -> frozenset[str]:
    domains = set(CORE_PROTECTED_DOMAINS)
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8", errors="ignore") as f:
                for line in f:
                    if len(domains) >= limit + len(CORE_PROTECTED_DOMAINS):
                        break
                    raw = line.strip()
                    if not raw or raw.startswith("#"):
                        continue
                    # Support both "domain.com" and Tranco "1,domain.com" formats
                    candidate = raw.split(",")[-1].strip().lower()
                    if "." in candidate and " " not in candidate:
                        domains.add(candidate)
        except Exception:
            pass
    return frozenset(domains)


TOP_DOMAINS: frozenset[str] = load_top_domains()