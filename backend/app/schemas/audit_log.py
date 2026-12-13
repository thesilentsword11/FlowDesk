from datetime import datetime

from pydantic import BaseModel, ConfigDict


class AuditLogResponse(BaseModel):
    id: int
    quotation_id: int
    performed_by: int
    action: str
    details: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)