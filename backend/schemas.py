from pydantic import BaseModel, EmailStr, model_validator
from datetime import date
from typing import List, Optional
from models import PolicyType

# --- Policy Schemas ---
class PolicyBase(BaseModel):
    policy_number: str
    policy_type: PolicyType
    premium: float
    start_date: date
    end_date: date
    is_active: bool = True

class PolicyCreate(PolicyBase):
    customer_id: int

    # Business Constraint 2: Date logic
    # Start date cannot be after end date.
    @model_validator(mode='after')
    def check_dates(self) -> 'PolicyCreate':
        if self.start_date > self.end_date:
            raise ValueError('start_date cannot be after end_date')
        return self

class Policy(PolicyBase):
    id: int
    customer_id: int

    class Config:
        from_attributes = True


# --- Customer Schemas ---
class CustomerBase(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr

class CustomerCreate(CustomerBase):
    pass

class Customer(CustomerBase):
    id: int
    created_at: date
    policies: List[Policy] = []

    class Config:
        from_attributes = True
