
from datetime import date
from decimal import Decimal
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status, Body
from sqlalchemy.orm import Session, joinedload

from app.database import SessionLocal
from app.models import Quotation, QuotationItem, AuditLog

from app.schemas.quotation import (
    QuotationCreate,
    QuotationUpdate,
    QuotationResponse,
)

from app.schemas.audit_log import AuditLogResponse

from app.routes.auth import get_current_user
from app.services.workflow_service import validate_workflow_action


router = APIRouter(
    prefix="/quotations",
    tags=["Quotations"]
)


# Database dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# --------------------------------------------------
# CREATE QUOTATION
# --------------------------------------------------

@router.post(
    "/",
    response_model=QuotationResponse,
    status_code=status.HTTP_201_CREATED
)
def create_quotation(
    quotation_data: QuotationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if quotation_data.valid_until < date.today():
        raise HTTPException(
            status_code=400,
            detail="Validity date cannot be in the past."
        )

    quotation_number = (
        f"QT-{date.today():%Y%m%d}-{uuid4().hex[:8].upper()}"
    )

    quotation = Quotation(
        quotation_number=quotation_number,
        customer_name=quotation_data.customer_name,
        customer_email=quotation_data.customer_email,
        created_by=current_user.id,
        valid_until=quotation_data.valid_until,
        status="DRAFT"
    )

    total_amount = Decimal("0.00")

    for item_data in quotation_data.items:
        subtotal = (
            item_data.quantity * item_data.unit_price
        ).quantize(Decimal("0.01"))

        quotation_item = QuotationItem(
            description=item_data.description,
            quantity=item_data.quantity,
            unit_price=item_data.unit_price,
            subtotal=subtotal
        )

        quotation.items.append(quotation_item)
        total_amount += subtotal

    quotation.total_amount = total_amount

    try:
        db.add(quotation)
        db.commit()
        db.refresh(quotation)

        return quotation

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to create quotation."
        )


# --------------------------------------------------
# LIST QUOTATIONS
# --------------------------------------------------

@router.get(
    "/",
    response_model=list[QuotationResponse]
)
def list_quotations(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    query = db.query(Quotation).options(
        joinedload(Quotation.items)
    )

    if current_user.role.name == "Employee":
        query = query.filter(
            Quotation.created_by == current_user.id
        )

    return query.order_by(
        Quotation.created_at.desc()
    ).all()


# --------------------------------------------------
# GET SINGLE QUOTATION
# --------------------------------------------------

@router.get(
    "/{quotation_id}",
    response_model=QuotationResponse
)
def get_quotation(
    quotation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    quotation = (
        db.query(Quotation)
        .options(joinedload(Quotation.items))
        .filter(Quotation.id == quotation_id)
        .first()
    )

    if not quotation:
        raise HTTPException(
            status_code=404,
            detail="Quotation not found."
        )

    if (
        current_user.role.name == "Employee"
        and quotation.created_by != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="You cannot access this quotation."
        )

    return quotation


# --------------------------------------------------
# UPDATE / REVISE QUOTATION
# --------------------------------------------------

@router.put(
    "/{quotation_id}/revise",
    response_model=QuotationResponse
)
def update_quotation(
    quotation_id: int,
    quotation_data: QuotationUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    quotation = (
        db.query(Quotation)
        .options(joinedload(Quotation.items))
        .filter(Quotation.id == quotation_id)
        .first()
    )

    if not quotation:
        raise HTTPException(
            status_code=404,
            detail="Quotation not found."
        )

    if current_user.role.name != "Employee":
        raise HTTPException(
            status_code=403,
            detail="Only Employees can revise their quotations."
        )

    if quotation.created_by != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only revise your own quotations."
        )

    if quotation.status != "REVISION_REQUESTED":
        raise HTTPException(
            status_code=400,
            detail="Only quotations marked for revision can be edited."
        )

    if quotation_data.valid_until < date.today():
        raise HTTPException(
            status_code=400,
            detail="Validity date cannot be in the past."
        )

    try:
        quotation.customer_name = quotation_data.customer_name
        quotation.customer_email = quotation_data.customer_email
        quotation.valid_until = quotation_data.valid_until

        # Replace existing quotation items
        quotation.items.clear()

        total_amount = Decimal("0.00")

        for item_data in quotation_data.items:
            subtotal = (
                item_data.quantity * item_data.unit_price
            ).quantize(Decimal("0.01"))

            new_item = QuotationItem(
                description=item_data.description,
                quantity=item_data.quantity,
                unit_price=item_data.unit_price,
                subtotal=subtotal
            )

            quotation.items.append(new_item)
            total_amount += subtotal

        quotation.total_amount = total_amount

        db.commit()
        db.refresh(quotation)

        return quotation

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update quotation."
        )


# --------------------------------------------------
# SUBMIT QUOTATION
# --------------------------------------------------


@router.post("/{quotation_id}/submit")
def submit_quotation(
    quotation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    quotation = db.query(Quotation).filter(
        Quotation.id == quotation_id
    ).first()

    if not quotation:
        raise HTTPException(
            status_code=404,
            detail="Quotation not found."
        )

    if quotation.created_by != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only submit your own quotations."
        )

    try:
        previous_status = quotation.status

        validate_workflow_action(
            current_user.role.name,
            previous_status,
            "SUBMITTED"
        )

        if previous_status == "REVISION_REQUESTED":
            action = "QUOTATION_RESUBMITTED"
            message = "Quotation resubmitted for approval successfully."
            details = "Quotation resubmitted after requested revision."
        else:
            action = "QUOTATION_SUBMITTED"
            message = "Quotation submitted for approval successfully."
            details = "Initial quotation submission."

        quotation.status = "SUBMITTED"

        audit_entry = AuditLog(
            quotation_id=quotation.id,
            performed_by=current_user.id,
            action=action,
            details=details
        )

        db.add(audit_entry)

        db.commit()
        db.refresh(quotation)

        return {
            "message": message,
            "quotation_number": quotation.quotation_number,
            "status": quotation.status,
            "action": action
        }

    except ValueError as error:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except PermissionError as error:
        db.rollback()
        raise HTTPException(
            status_code=403,
            detail=str(error)
        )

# --------------------------------------------------
# APPROVE QUOTATION
# --------------------------------------------------

@router.post("/{quotation_id}/approve")
def approve_quotation(
    quotation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user.role.name != "Manager":
        raise HTTPException(
            status_code=403,
            detail="Only Managers can approve quotations."
        )

    quotation = db.query(Quotation).filter(
        Quotation.id == quotation_id
    ).first()

    if not quotation:
        raise HTTPException(
            status_code=404,
            detail="Quotation not found."
        )

    if quotation.created_by == current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You cannot approve your own quotation."
        )

    try:
        validate_workflow_action(
            current_user.role.name,
            quotation.status,
            "APPROVED"
        )

        quotation.status = "APPROVED"

        db.commit()
        db.refresh(quotation)

        return {
            "message": "Quotation approved successfully.",
            "quotation_number": quotation.quotation_number,
            "status": quotation.status
        }

    except ValueError as error:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except PermissionError as error:
        db.rollback()
        raise HTTPException(
            status_code=403,
            detail=str(error)
        )


# --------------------------------------------------
# REQUEST QUOTATION REVISION
# --------------------------------------------------

@router.post("/{quotation_id}/request-revision")
def request_quotation_revision(
    quotation_id: int,
    comment: str = Body(
        ...,
        embed=True,
        min_length=1,
        max_length=500
    ),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user.role.name != "Manager":
        raise HTTPException(
            status_code=403,
            detail="Only Managers can request revisions."
        )

    quotation = db.query(Quotation).filter(
        Quotation.id == quotation_id
    ).first()

    if not quotation:
        raise HTTPException(
            status_code=404,
            detail="Quotation not found."
        )

    if quotation.created_by == current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You cannot request revisions on your own quotation."
        )

    comment = comment.strip()

    if not comment:
        raise HTTPException(
            status_code=400,
            detail="Revision comment cannot be empty."
        )

    try:
        validate_workflow_action(
            current_user.role.name,
            quotation.status,
            "REVISION_REQUESTED"
        )

        quotation.status = "REVISION_REQUESTED"
        quotation.revision_comment = comment

        db.commit()
        db.refresh(quotation)

        return {
            "message": "Revision requested successfully.",
            "quotation_number": quotation.quotation_number,
            "status": quotation.status,
            "revision_comment": quotation.revision_comment
        }

    except ValueError as error:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except PermissionError as error:
        db.rollback()
        raise HTTPException(
            status_code=403,
            detail=str(error)
        )



# --------------------------------------------------
# GET QUOTATION AUDIT HISTORY
# --------------------------------------------------

@router.get(
    "/{quotation_id}/audit-logs",
    response_model=list[AuditLogResponse]
)
def get_quotation_audit_logs(
    quotation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    quotation = db.query(Quotation).filter(
        Quotation.id == quotation_id
    ).first()

    if not quotation:
        raise HTTPException(
            status_code=404,
            detail="Quotation not found."
        )

    if (
        current_user.role.name == "Employee"
        and quotation.created_by != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="You cannot access this quotation's audit history."
        )

    audit_logs = db.query(AuditLog).filter(
        AuditLog.quotation_id == quotation_id
    ).order_by(
        AuditLog.created_at.asc()
    ).all()

    return audit_logs

