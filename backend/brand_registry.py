import csv
import os

CORE_PROTECTED_BRANDS = {
    "google.com", "youtube.com", "gmail.com", "microsoft.com", "apple.com",
    "amazon.com", "amazon.in", "flipkart.com", "paypal.com", "netflix.com",
    "instagram.com", "facebook.com", "whatsapp.com", "linkedin.com", "github.com",
    "hdfcbank.com", "icicibank.com", "sbi.co.in", "onlinesbi.sbi", "axisbank.com",
    "kotak.com", "paytm.com", "phonepe.com", "gpay.app", "irctc.co.in",
    "uidai.gov.in", "incometax.gov.in", "epfindia.gov.in", "npci.org.in",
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


def load_known_domains(csv_path: str = "top_domains.csv", max_rows: int = 25000) -> tuple[set[str], int]:
    """Loads Tranco / top-domain CSV if present, merged with core protected brands."""
    domains = set(CORE_PROTECTED_BRANDS)
    loaded_from_csv = 0

    if os.path.exists(csv_path):
        try:
            with open(csv_path, "r", encoding="utf-8", errors="ignore") as f:
                reader = csv.reader(f)
                for row in reader:
                    if not row:
                        continue
                    # Tranco / Umbrella CSVs often have either "rank,domain" or just "domain"
                    candidate = (row[1] if len(row) >= 2 and row[0].strip().isdigit() else row[0]).strip().lower()
                    if "." in candidate and " " not in candidate:
                        domains.add(candidate)
                        loaded_from_csv += 1
                    if loaded_from_csv >= max_rows:
                        break
        except Exception:
            pass

    return domains, loaded_from_csv


KNOWN_DOMAINS, EXTERNAL_TOP_DOMAIN_COUNT = load_known_domains()