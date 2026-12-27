"""Errors the services raise; app/main.py turns each one into an HTTP answer. Services never import HTTP code."""


class AppError(Exception):
    status_code = 400

    def __init__(self, detail: str, code: str | None = None):
        super().__init__(detail)
        self.detail = detail
        self.code = code            # short machine-readable reason (e.g. "email-taken") for the web app; optional


class Unauthorized(AppError):
    status_code = 401


class NotFound(AppError):
    status_code = 404


class Conflict(AppError):
    status_code = 409


class Forbidden(AppError):
    """The request is understood and the caller is signed in, but this check failed (e.g. a wrong password)."""
    status_code = 403


class TooLarge(AppError):
    status_code = 413


class Invalid(AppError):
    """The payload is malformed. The desktop app drops a batch that is answered with 422."""
    status_code = 422


class TooManyRequests(AppError):
    status_code = 429


class Unavailable(AppError):
    """A backend dependency is down. The desktop app keeps its data and retries."""
    status_code = 503
