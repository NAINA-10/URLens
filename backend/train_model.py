import json
import os
import random
import joblib
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from extractor import ML_FEATURE_NAMES, extract_url_data

try:
    from lightgbm import LGBMClassifier
    HAS_LIGHTGBM = True
except ImportError:
    HAS_LIGHTGBM = False


def generate_bootstrap_dataset(n_samples: int = 3000) -> pd.DataFrame:
    legit_domains = [
        "google.com", "github.com", "microsoft.com", "wikipedia.org",
        "stackoverflow.com", "amazon.in", "hdfcbank.com", "icicibank.com",
        "irctc.co.in", "linkedin.com", "coursera.org", "python.org",
        "mozilla.org", "nytimes.com", "apple.com", "sbi.co.in", "paytm.com"
    ]
    legit_paths = ["", "/about", "/docs/getting-started", "/products/item-42", "/blog/update", "/help"]

    phish_brands = ["paypal", "hdfc-bank", "sbi-kyc", "amazon-prime", "microsoft365", "apple-id", "netflix"]
    typosquat_domains = ["hdfcbnk.com", "amaz0n.in", "paypa1.com", "g00gle.com", "flipkrt.com", "paytm-kyc.test"]
    phish_tlds = [".xyz", ".top", ".info", ".tk", ".online", ".site", ".club"]
    phish_paths = [
        "/login/verify-account.php", "/secure/update-billing?id=884920",
        "/auth/confirm-wallet-unlock", "/webscr?cmd=login-run&session=99281"
    ]

    rows = []
    for _ in range(n_samples // 2):
        domain = random.choice(legit_domains)
        sub = random.choice(["", "www.", "docs.", "support."])
        path = random.choice(legit_paths)
        url = f"https://{sub}{domain}{path}"
        data = extract_url_data(url, check_live_ssl=False, check_redirects=False, check_whois=False)
        rows.append([data["features"][k] for k in ML_FEATURE_NAMES] + [1])

        roll = random.random()
        if roll < 0.15:
            ip = f"{random.randint(11,220)}.{random.randint(1,250)}.{random.randint(1,250)}.{random.randint(1,250)}"
            url = f"http://{ip}/paypal/login/verify"
        elif roll < 0.35:
            typo = random.choice(typosquat_domains)
            url = f"http://{typo}/login/verify"
        else:
            brand = random.choice(phish_brands)
            noise = random.choice(["-secure", "-verify-update", "-alert-24x7", "-support-desk"])
            tld = random.choice(phish_tlds)
            path = random.choice(phish_paths)
            scheme = "http" if random.random() < 0.75 else "https"
            url = f"{scheme}://{brand}{noise}{tld}{path}"

        data = extract_url_data(url, check_live_ssl=False, check_redirects=False, check_whois=False)
        feat_map = dict(data["features"])
        feat_map["valid_ssl_cert"] = 0 if random.random() < 0.85 else 1
        rows.append([feat_map[k] for k in ML_FEATURE_NAMES] + [0])

    return pd.DataFrame(rows, columns=ML_FEATURE_NAMES + ["label"])


def load_real_csv(csv_path: str) -> pd.DataFrame:
    raw_df = pd.read_csv(csv_path)
    cols_lower = {c.lower(): c for c in raw_df.columns}

    url_col = cols_lower.get("url") or cols_lower.get("domain") or raw_df.columns[0]
    label_col = (
        cols_lower.get("label")
        or cols_lower.get("status")
        or cols_lower.get("type")
        or raw_df.columns[1]
    )

    raw_df = raw_df[[url_col, label_col]].dropna().drop_duplicates(subset=[url_col])
    if len(raw_df) > 60000:
        raw_df = raw_df.sample(n=60000, random_state=42)

    print(f"Extracting {len(ML_FEATURE_NAMES)} deterministic URL signals from {len(raw_df):,} URLs...")
    records = []
    for raw_url, raw_label in zip(raw_df[url_col], raw_df[label_col]):
        lbl_str = str(raw_label).strip().lower()
        if lbl_str in {"1", "legitimate", "benign", "good", "safe", "valid"}:
            y_val = 1
        elif lbl_str in {"0", "phishing", "malicious", "bad", "spam", "phish"}:
            y_val = 0
        else:
            continue

        extracted = extract_url_data(str(raw_url), check_live_ssl=False, check_redirects=False, check_whois=False)
        records.append([extracted["features"][k] for k in ML_FEATURE_NAMES] + [y_val])

    return pd.DataFrame(records, columns=ML_FEATURE_NAMES + ["label"])


def train():
    dataset_source = "real_csv"
    if os.path.exists("dataset.csv"):
        print("Found dataset.csv — training on real-world URL dataset...")
        df = load_real_csv("dataset.csv")
    else:
        dataset_source = "synthetic_bootstrap"
        print("NOTICE: dataset.csv not found — using 3,000-row synthetic bootstrap fallback.")
        print("For production evaluation, place a real dataset (e.g., PhiUSIIL / PhishTank+Tranco) at backend/dataset.csv.")
        df = generate_bootstrap_dataset(3000)

    X = df[ML_FEATURE_NAMES]
    y = df["label"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    candidates = {}
    if HAS_LIGHTGBM:
        candidates["LightGBM Classifier"] = LGBMClassifier(
            n_estimators=250, learning_rate=0.08, num_leaves=31, random_state=42, verbose=-1
        )

    candidates["Random Forest (200 Trees)"] = RandomForestClassifier(
        n_estimators=200, max_depth=16, min_samples_split=4, n_jobs=-1, random_state=42
    )
    candidates["Gradient Boosting"] = GradientBoostingClassifier(
        n_estimators=150, learning_rate=0.1, max_depth=5, random_state=42
    )
    candidates["Logistic Regression (Scaled)"] = make_pipeline(
        StandardScaler(), LogisticRegression(max_iter=1000, random_state=42)
    )

    best_name = ""
    best_model = None
    best_f1 = -1.0
    benchmark_summary = []

    for name, clf in candidates.items():
        clf.fit(X_train, y_train)
        preds = clf.predict(X_test)
        probs = clf.predict_proba(X_test)[:, 1]

        acc = accuracy_score(y_test, preds)
        prec = precision_score(y_test, preds, zero_division=0)
        rec = recall_score(y_test, preds, zero_division=0)
        f1 = f1_score(y_test, preds, zero_division=0)
        auc = roc_auc_score(y_test, probs)

        benchmark_summary.append({
            "model": name,
            "accuracy": round(acc * 100, 2),
            "precision": round(prec * 100, 2),
            "recall": round(rec * 100, 2),
            "f1_score": round(f1 * 100, 2),
            "roc_auc": round(auc, 4),
        })

        if f1 > best_f1:
            best_f1 = f1
            best_name = name
            best_model = clf

    best_preds = best_model.predict(X_test)
    cm = confusion_matrix(y_test, best_preds)

    joblib.dump(best_model, "model.joblib")
    with open("model_report.json", "w") as f:
        json.dump(
            {
                "dataset_rows": len(df),
                "dataset_source": dataset_source,
                "architecture": "Hybrid ML (16 Lexical/Structural Features) + Live Threat/WHOIS/SSL/HTML Rules",
                "winning_model": best_name,
                "benchmarks": benchmark_summary,
                "confusion_matrix": cm.tolist(),
            },
            f,
            indent=2,
        )
    print(f"Saved {best_name} (F1: {best_f1*100:.2f}%) to model.joblib and model_report.json")


if __name__ == "__main__":
    train()