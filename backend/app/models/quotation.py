
from datetime import datetime, timezone, date

from sqlalchemy import (
    Column,
    Integer,
    String,
    Date,
    DateTime,
    Numeric,
    ForeignKey
)
from sqlalchemy.orm import relationship

from app.database import Base


class Quotation(Base):
    __tablename__ = "quotations"

    id = Column(Integer, primary_key=True, index=True)

    quotation_number = Column(
        String(30),
        unique=True,
        nullable=False,
        index=True
    )

    customer_name = Column(String(150), nullable=False)
    customer_email = Column(String(150), nullable=True)

    created_by = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    quotation_date = Column(
        Date,
        default=date.today,
        nullable=False
    )

    valid_until = Column(Date, nullable=False)

    total_amount = Column(
        Numeric(12, 2),
        default=0,
        nullable=False
    )

    status = Column(
        String(30),
        default="DRAFT",
        nullable=False
    )

    revision_comment = Column(
    String(500),
    nullable=True
    )

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    creator = relationship("User")

    items = relationship(
    "QuotationItem",
    back_populates="quotation",
    cascade="all, delete-orphan"
)


