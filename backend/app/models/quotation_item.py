
from sqlalchemy import (
    Column,
    Integer,
    String,
    Numeric,
    ForeignKey
)
from sqlalchemy.orm import relationship

from app.database import Base


class QuotationItem(Base):
    __tablename__ = "quotation_items"

    id = Column(Integer, primary_key=True, index=True)

    quotation_id = Column(
        Integer,
        ForeignKey("quotations.id", ondelete="CASCADE"),
        nullable=False
    )

    description = Column(String(255), nullable=False)

    quantity = Column(Numeric(10, 2), nullable=False)

    unit_price = Column(Numeric(12, 2), nullable=False)

    subtotal = Column(Numeric(12, 2), nullable=False)

    quotation = relationship(
        "Quotation",
        back_populates="items"
    )
