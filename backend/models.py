import enum
from sqlalchemy import Column, Integer, String, Float, Date, Boolean, ForeignKey, Enum
from sqlalchemy.orm import relationship
from database import Base
import datetime

class PolicyType(str, enum.Enum):
    CAR = "Car"
    HEALTH = "Health"
    LIFE = "Life"

class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    created_at = Column(Date, default=datetime.date.today)

    # A customer can have multiple policies. The "back_populates" links it bi-directionally.
    policies = relationship("Policy", back_populates="owner", cascade="all, delete-orphan")


class Policy(Base):
    __tablename__ = "policies"

    id = Column(Integer, primary_key=True, index=True)
    # 1st Business Constraint: Ensuring unique policy identifiers
    policy_number = Column(String, unique=True, index=True, nullable=False)
    
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    policy_type = Column(Enum(PolicyType), nullable=False)
    
    premium = Column(Float, nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    
    is_active = Column(Boolean, default=True)

    owner = relationship("Customer", back_populates="policies")
