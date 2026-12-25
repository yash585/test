"""Passwords (scrypt) and opaque tokens (random, stored only as a SHA-256 hash). Standard library only."""
import hashlib
import hmac
import secrets


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    return f"{salt.hex()}${hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1).hex()}"


def verify_password(password: str, stored: str) -> bool:
    salt, _, digest = stored.partition("$")
    expected = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=2**14, r=8, p=1).hex()
    return hmac.compare_digest(expected, digest)


# checked when the account does not exist, so the response time does not reveal whether it does
DUMMY_HASH = hash_password("unused")


def new_token() -> str:
    return secrets.token_urlsafe(32)


def sha(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()
