from pydantic import Field

from app.schemas.common import Loose


class LoginRequest(Loose):
    username: str = Field(min_length=1, max_length=254)       # the account's e-mail address
    password: str = Field(min_length=1, max_length=1024)
    device_id: str = Field("", max_length=128)
    device_name: str = Field("", max_length=128)


class RefreshRequest(Loose):
    refresh_token: str = Field(min_length=1, max_length=256)
    device_id: str = Field("", max_length=128)
