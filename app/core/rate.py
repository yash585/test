"""Counts events (failed logins, signups) per key in SQLite, for the 429 limits."""
import time


def count(con, key: str, window: int) -> int:
    return con.execute("SELECT COUNT(*) FROM rate_event WHERE key = ? AND at > ?",
                       (key, int(time.time()) - window)).fetchone()[0]


def add(con, key: str) -> None:
    now = int(time.time())
    con.execute("DELETE FROM rate_event WHERE at < ?", (now - 3600,))      # the longest window is one hour
    con.execute("INSERT INTO rate_event (key, at) VALUES (?, ?)", (key, now))


def clear(con, key: str) -> None:
    con.execute("DELETE FROM rate_event WHERE key = ?", (key,))
