from sqlalchemy.orm import Session
from fastapi import HTTPException, status
import models
import schemas

# --- Customer Operations ---
def get_customer(db: Session, customer_id: int):
    return db.query(models.Customer).filter(models.Customer.id == customer_id).first()

def get_customer_by_email(db: Session, email: str):
    return db.query(models.Customer).filter(models.Customer.email == email).first()

def get_customers(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Customer).offset(skip).limit(limit).all()

def create_customer(db: Session, customer: schemas.CustomerCreate):
    db_customer = models.Customer(**customer.model_dump())
    db.add(db_customer)
    db.commit()
    db.refresh(db_customer)
    return db_customer

# --- Policy Operations ---
def get_policies(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Policy).offset(skip).limit(limit).all()

def get_customer_policies(db: Session, customer_id: int):
    return db.query(models.Policy).filter(models.Policy.customer_id == customer_id).all()

def create_customer_policy(db: Session, policy: schemas.PolicyCreate):
    # Business Constraint 3: Preventing duplicate active policies of the same type for one customer.
    existing_active_policy = db.query(models.Policy).filter(
        models.Policy.customer_id == policy.customer_id,
        models.Policy.policy_type == policy.policy_type,
        models.Policy.is_active == True
    ).first()

    if existing_active_policy:
        raise ValueError(
            f"Customer already has an active {policy.policy_type.value} policy."
        )

    # Note: policy_number uniqueness is enforced at DB level (Constraint 1).
    db_policy = models.Policy(**policy.model_dump())
    db.add(db_policy)
    db.commit()
    db.refresh(db_policy)
    return db_policy

# Lifecycle operation: Cancel or Terminate Policy
def update_policy_status(db: Session, policy_id: int, is_active: bool):
    db_policy = db.query(models.Policy).filter(models.Policy.id == policy_id).first()
    if not db_policy:
        return None
    db_policy.is_active = is_active
    db.commit()
    db.refresh(db_policy)
    return db_policy

# --- Hard Delete Operations ---
def delete_customer(db: Session, customer_id: int):
    # cascade delete-orphan is set in models.py, so deleting customer deletes their policies
    db_customer = get_customer(db, customer_id)
    if db_customer:
        db.delete(db_customer)
        db.commit()
    return db_customer

def delete_policy(db: Session, policy_id: int):
    db_policy = db.query(models.Policy).filter(models.Policy.id == policy_id).first()
    if db_policy:
        db.delete(db_policy)
        db.commit()
    return db_policy
