
# Allowed quotation workflow transitions

QUOTATION_TRANSITIONS = {
    "DRAFT": ["SUBMITTED"],
    "SUBMITTED": ["APPROVED", "REVISION_REQUESTED"],
    "REVISION_REQUESTED": ["SUBMITTED"],
    "APPROVED": [],
}


def validate_transition(current_status: str, new_status: str):
    """
    Validate whether a quotation can move
    from its current status to the requested status.
    """

    allowed_statuses = QUOTATION_TRANSITIONS.get(
        current_status,
        []
    )

    if new_status not in allowed_statuses:
        raise ValueError(
            f"Invalid workflow transition: "
            f"{current_status} -> {new_status}"
        )

    return True


# Role-based workflow permissions

ROLE_PERMISSIONS = {
    "Employee": {
        ("DRAFT", "SUBMITTED"),
        ("REVISION_REQUESTED", "SUBMITTED"),
    },
    "Manager": {
        ("SUBMITTED", "APPROVED"),
        ("SUBMITTED", "REVISION_REQUESTED"),
    },
    "Admin": {
        ("DRAFT", "SUBMITTED"),
        ("REVISION_REQUESTED", "SUBMITTED"),
        ("SUBMITTED", "APPROVED"),
        ("SUBMITTED", "REVISION_REQUESTED"),
    },
}


def validate_role_permission(
    role: str,
    current_status: str,
    new_status: str
):
    allowed_transitions = ROLE_PERMISSIONS.get(role, set())

    if (current_status, new_status) not in allowed_transitions:
        raise PermissionError(
            f"Role '{role}' cannot perform transition "
            f"{current_status} -> {new_status}"
        )

    return True

def validate_workflow_action(
    role: str,
    current_status: str,
    new_status: str
):
    validate_transition(current_status, new_status)

    validate_role_permission(
        role,
        current_status,
        new_status
    )

    return True