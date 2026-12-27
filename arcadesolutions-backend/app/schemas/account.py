from typing import Annotated, Optional

from pydantic import BaseModel, EmailStr, Field, StringConstraints, model_validator

Mobile = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^\+?[0-9][0-9 \-]{5,18}$")]
# the rule the web app applies: 3-30 letters, digits and hyphens, starting and ending with a letter or digit; stored lowercase
WorkspaceId = Annotated[str, StringConstraints(strip_whitespace=True, to_lower=True, pattern=r"^[A-Za-z0-9][A-Za-z0-9-]{1,28}[A-Za-z0-9]$")]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]


class SignupRequest(BaseModel):
    """Creates a tenant and its first user. The tenant e-mail is also that user's login name.
    Send first_name + last_name (the web app) or tenant_name (one full name)."""
    tenant_name: Optional[str] = Field(None, min_length=1, max_length=100)
    first_name: Optional[Name] = None
    last_name: Optional[Name] = None
    tenant_email: EmailStr
    tenant_mob: Mobile
    password: str = Field(min_length=8, max_length=1024)
    workspace_id: Optional[WorkspaceId] = None
    organization: Optional[str] = Field(None, max_length=100)
    address_line_1: Optional[str] = Field(None, max_length=255)
    city: Optional[str] = Field(None, max_length=100)
    pincode: Optional[str] = Field(None, max_length=10)
    state: Optional[str] = Field(None, max_length=100)

    @model_validator(mode="after")
    def _needs_a_name(self):
        if not self.tenant_name and not (self.first_name and self.last_name):
            raise ValueError("Send tenant_name, or first_name and last_name.")
        return self

    @property
    def full_name(self) -> str:
        return (self.tenant_name or f"{self.first_name} {self.last_name}").strip()


class ProfileUpdate(BaseModel):
    """Only the fields that are sent are changed."""
    first_name: Optional[Name] = None
    last_name: Optional[Name] = None
    email: Optional[EmailStr] = None
    phone: Optional[Mobile] = None
    company: Optional[str] = Field(None, max_length=100)


class ConfirmPasswordRequest(BaseModel):
    password: str = Field(min_length=1, max_length=1024)
