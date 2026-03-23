from fastapi import FastAPI, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional

import crud, models, schemas
from database import SessionLocal, engine
from models import PolicyType

from fastapi.middleware.cors import CORSMiddleware

# Create all database tables based on our models
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Insurance Management System API")

# Setup CORS to allow the React Frontend to communicate with the Backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency to get the DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- Customer Endpoints ---

@app.post("/customers", response_model=schemas.Customer, status_code=status.HTTP_201_CREATED)
def create_customer(customer: schemas.CustomerCreate, db: Session = Depends(get_db)):
    db_customer = crud.get_customer_by_email(db, email=customer.email)
    if db_customer:
        raise HTTPException(status_code=400, detail="Email already registered")
    return crud.create_customer(db=db, customer=customer)

@app.get("/customers", response_model=List[schemas.Customer])
def read_customers(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_customers(db, skip=skip, limit=limit)

@app.get("/customers/{customer_id}", response_model=schemas.Customer)
def read_customer(customer_id: int, db: Session = Depends(get_db)):
    db_customer = crud.get_customer(db, customer_id=customer_id)
    if not db_customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return db_customer


# --- Policy Endpoints ---

@app.post("/customers/{customer_id}/policies", response_model=schemas.Policy, status_code=status.HTTP_201_CREATED)
def create_policy_for_customer(customer_id: int, policy: schemas.PolicyCreate, db: Session = Depends(get_db)):
    # Verify customer exists
    db_customer = crud.get_customer(db, customer_id=customer_id)
    if not db_customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    # Enforce request path matches schema customer_id
    if policy.customer_id != customer_id:
        raise HTTPException(status_code=400, detail="Customer ID mismatch between URL and body")
        
    try:
        return crud.create_customer_policy(db=db, policy=policy)
    except ValueError as e:
        # Re-raise our business logic constraints as HTTP 400 Bad Request
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        # E.g., Database unique constraint error for policy_number
        raise HTTPException(status_code=400, detail=f"Database error: {str(e)}")


@app.get("/customers/{customer_id}/policies", response_model=List[schemas.Policy])
def read_policies_for_customer(customer_id: int, db: Session = Depends(get_db)):
    db_customer = crud.get_customer(db, customer_id=customer_id)
    if not db_customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return crud.get_customer_policies(db=db, customer_id=customer_id)


@app.get("/policies", response_model=List[schemas.Policy])
def read_all_policies(
    skip: int = 0, 
    limit: int = 100, 
    policy_type: Optional[PolicyType] = Query(None, description="Filter by policy type (e.g. Car, Health, Life)"),
    db: Session = Depends(get_db)
):
    query = db.query(models.Policy)
    if policy_type:
        query = query.filter(models.Policy.policy_type == policy_type)
    
    policies = query.offset(skip).limit(limit).all()
    return policies


@app.patch("/policies/{policy_id}/status", response_model=schemas.Policy)
def update_policy_status(policy_id: int, is_active: bool, db: Session = Depends(get_db)):
    """
    Lifecycle Endpoint: Cancel or terminate an existing policy by updating its active status.
    """
    policy = crud.update_policy_status(db, policy_id=policy_id, is_active=is_active)
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    return policy

@app.delete("/customers/{customer_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_customer_endpoint(customer_id: int, db: Session = Depends(get_db)):
    success = crud.delete_customer(db, customer_id=customer_id)
    if not success:
        raise HTTPException(status_code=404, detail="Customer not found")
    return {"ok": True}

@app.delete("/policies/{policy_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_policy_endpoint(policy_id: int, db: Session = Depends(get_db)):
    success = crud.delete_policy(db, policy_id=policy_id)
    if not success:
        raise HTTPException(status_code=404, detail="Policy not found")
    return {"ok": True}
