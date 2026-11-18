
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, EmailStr


class QuotationItemCreate(BaseModel):
    description: str = Field(min_length=2, max_length=255)
    quantity: Decimal = Field(gt=0)
    unit_price: Decimal = Field(ge=0)


class QuotationCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=150)
    customer_email: EmailStr | None = None
    valid_until: date
    items: list[QuotationItemCreate] = Field(min_length=1)

class QuotationUpdate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=150)
    customer_email: EmailStr | None = None
    valid_until: date
    items: list[QuotationItemCreate] = Field(min_length=1)

class QuotationItemResponse(BaseModel):
    id: int
    description: str
    quantity: Decimal
    unit_price: Decimal
    subtotal: Decimal

    model_config = ConfigDict(from_attributes=True)


class QuotationResponse(BaseModel):
    id: int
    quotation_number: str
    customer_name: str
    customer_email: str | None
    created_by: int
    quotation_date: date
    valid_until: date
    total_amount: Decimal
    status: str
    revision_comment: str | None = None
    items: list[QuotationItemResponse]

    model_config = ConfigDict(from_attributes=True)