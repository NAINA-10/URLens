import json
import os
import sqlite3
import tempfile
import threading
import time

DEFAULT_DB_PATH = os.path.join(tempfile.gettempdir(), "urlens_cache.db")


class SqliteTTLCache:
    def __init__(self, db_path: str = DEFAULT_DB_PATH):
        self._db_path = db_path
        parent_dir = os.path.dirname(os.path.abspath(self._db_path))
        if parent_dir:
            os.makedirs(parent_dir, exist_ok=True)
        self._lock = threading.Lock()
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self._db_path, timeout=5.0, check_same_thread=False)
        conn.execute("PRAGMA journal_mode=WAL;")
        return conn

    def _init_db(self) -> None:
        with self._lock:
            with self._connect() as conn:
                conn.execute(
                    """
                    CREATE TABLE IF NOT EXISTS cache_entries (
                        cache_key TEXT PRIMARY KEY,
                        payload_json TEXT NOT NULL,
                        expires_at REAL NOT NULL
                    )
                    """
                )
                conn.execute("CREATE INDEX IF NOT EXISTS idx_expires ON cache_entries(expires_at);")

    def get(self, key: str):
        now = time.time()
        with self._lock:
            with self._connect() as conn:
                row = conn.execute(
                    "SELECT payload_json, expires_at FROM cache_entries WHERE cache_key = ?",
                    (key,),
                ).fetchone()
                if not row:
                    return None
                payload_json, expires_at = row
                if expires_at <= now:
                    conn.execute("DELETE FROM cache_entries WHERE cache_key = ?", (key,))
                    return None
                return json.loads(payload_json)

    def set(self, key: str, value, ttl_seconds: int) -> None:
        expires_at = time.time() + max(1, ttl_seconds)
        encoded = json.dumps(value)
        with self._lock:
            with self._connect() as conn:
                conn.execute(
                    """
                    INSERT INTO cache_entries (cache_key, payload_json, expires_at)
                    VALUES (?, ?, ?)
                    ON CONFLICT(cache_key) DO UPDATE SET
                        payload_json = excluded.payload_json,
                        expires_at = excluded.expires_at
                    """,
                    (key, encoded, expires_at),
                )


cache_store = SqliteTTLCache()