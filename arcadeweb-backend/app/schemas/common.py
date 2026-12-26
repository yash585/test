"""Shared pieces of the request models.

The models are lenient on purpose (unknown fields ignored, numbers accepted as text): the desktop app drops a
batch the server answers 422 to, so a harmless difference in a field must not cost data. Text lengths follow the
database columns, so an oversized value is refused here and not by the database.
"""
from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints


class Loose(BaseModel):
    model_config = ConfigDict(extra="ignore", coerce_numbers_to_str=True)


def text(max_length: int, min_length: int = 0):
    return Annotated[str, StringConstraints(strip_whitespace=True, min_length=min_length, max_length=max_length)]


ClientId = text(100, 1)        # an ID chosen by the desktop app
