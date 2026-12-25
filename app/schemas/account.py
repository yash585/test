from typing import Annotated, Optional

from pydantic import BaseModel, EmailStr, Field, StringConstraints

Mobile = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^\+?[0-9][0-9 \-]{5,18}$")]


class SignupRequest(BaseModel):
    """Creates a tenant and its first user. The tenant e-mail is also that user's login name."""
    tenant_name: str = Field(min_length=1, max_length=100)
    tenant_email: EmailStr
    tenant_mob: Mobile
    password: str = Field(min_length=8, max_length=1024)
    organization: Optional[str] = Field(None, max_length=100)
    address_line_1: Optional[str] = Field(None, max_length=255)
    city: Optional[str] = Field(None, max_length=100)
    pincode: Optional[str] = Field(None, max_length=10)
    state: Optional[str] = Field(None, max_length=100)
