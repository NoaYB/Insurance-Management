# Insurance Management System

A full-stack application serving as the "engine" for an insurance agent to manage their book of business. This solution provides a concise Backend Service (API) with a bonus React Frontend.

## 1. Setup (Local)
**Backend:**
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate 

pip install -r requirements.txt
uvicorn main:app --reload
```
*API Docs: http://127.0.0.1:8000/docs 

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```
*Access UI at http://localhost:5173*

---

## 2. Architecture & Data Modeling

**1. Entity Management**
The system flawlessly handles the two main entities via SQLAlchemy ORM (`models.py`):
- **Customers**: Contains demographic data (name, email) mapped directly to the database.
- **Insurance Policies**: Contains policy specifics (Car/Health/Life, premium, dates).
A `One-to-Many` relationship links them: one Customer holds multiple Policies.

**2. Core Actions (API Endpoints)**
Exposed via FastAPI (`main.py`):
- **Customer Onboarding**: `POST /customers`
- **Policy Issuance**: `POST /customers/{customer_id}/policies`
- **Visibility**: `GET /policies?policy_type=Car` and `GET /customers/{customer_id}/policies`
- **Lifecycle**: `PATCH /policies/{policy_id}/status` (Cancels/activates the policy) and `DELETE` requests for permanently removing entities.

---

## 3. Assumptions & Business Logic

**3. Business Logic Rules Implemented**
1. **Ensuring unique identifiers:** `policy_number` must be uniquely provided to the DB.
2. **Date logic:** Pydantic schemas mathematically block any payload where `start_date` is strictly after `end_date`.
3. **Preventing duplicate active policies:** A Customer cannot open a new active policy of a specific type (e.g. 'Car') if they already own an active one of that type simultaneously.

**General Assumptions**
- Terminating a policy flips its state to inactive (soft-delete), preserving audit history data.

---

## 4. Future Proofing (Scaling to 1M+ Policies)

To efficiently scale this architecture dynamically:
- **Indexing:** Add specialized standard indexing on `(customer_id, is_active)` to boost read heavy query speeds instantly.
- **Caching:** Integrate caching into FastAPI for the `GET /customers` API, aggressively reducing DB hits for non-volatile dashboards.
- **Database Replicas:** Upgrading the DB 