"""Small in-process rate limiter for the public password-reset request.

Limits are keyed by both client IP and normalized submitted email. Email keys
are HMACed so raw addresses are not retained in limiter memory. This storage
is intentionally database-free; counters reset when a worker restarts and are
not shared across multiple workers.
"""

from hashlib import sha256
from hmac import new as hmac_new
from threading import Lock
from time import monotonic


class PasswordResetRateLimiter:
    def __init__(self):
        self._lock = Lock()
        self._buckets = {}
        self._last_cleanup = 0.0

    @staticmethod
    def _key(secret: str, value: str) -> str:
        return hmac_new(secret.encode('utf-8'), value.encode('utf-8'), sha256).hexdigest()

    def allow(self, client_ip: str, email: str, secret: str, *, window: int, ip_limit: int, account_limit: int) -> bool:
        now = monotonic()
        ip_key = f'ip:{self._key(secret, client_ip or "unknown")}'
        account_key = f'account:{self._key(secret, email.strip().lower())}'

        with self._lock:
            if now - self._last_cleanup >= min(window, 300):
                self._buckets = {
                    key: entry for key, entry in self._buckets.items()
                    if now - entry[0] < window
                }
                self._last_cleanup = now

            ip_start, ip_count = self._buckets.get(ip_key, (now, 0))
            account_start, account_count = self._buckets.get(account_key, (now, 0))
            if now - ip_start >= window:
                ip_start, ip_count = now, 0
            if now - account_start >= window:
                account_start, account_count = now, 0

            allowed = ip_count < ip_limit and account_count < account_limit
            if allowed:
                self._buckets[ip_key] = (ip_start, ip_count + 1)
                self._buckets[account_key] = (account_start, account_count + 1)
            return allowed
