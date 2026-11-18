
from app.database import SessionLocal
from app.models import Role

def seed_roles():
    db = SessionLocal()

    roles = [
        {
            "name": "Admin",
            "description": "Manages users and system configuration"
        },
        {
            "name": "Employee",
            "description": "Creates quotations and performs assigned tasks"
        },
        {
            "name": "Manager",
            "description": "Reviews quotations and manages approvals"
        }
    ]

    try:
        for role_data in roles:
            existing_role = db.query(Role).filter(
                Role.name == role_data["name"]
            ).first()

            if not existing_role:
                db.add(Role(**role_data))

        db.commit()
        print("Roles inserted successfully!")

    except Exception as error:
        db.rollback()
        print("Error inserting roles:", error)

    finally:
        db.close()


if __name__ == "__main__":
    seed_roles()
