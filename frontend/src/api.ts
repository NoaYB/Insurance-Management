export const API_URL = 'http://127.0.0.1:8000';

export interface Policy {
    id: number;
    policy_number: string;
    customer_id: number;
    policy_type: 'Car' | 'Health' | 'Life';
    premium: number;
    start_date: string;
    end_date: string;
    is_active: boolean;
}

export interface Customer {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    created_at: string;
    policies?: Policy[];
}

export const fetchCustomers = async (): Promise<Customer[]> => {
    // Start with limit=100 for simplicity in this task
    const res = await fetch(`${API_URL}/customers?limit=100`);
    if (!res.ok) throw new Error('Failed to fetch customers');
    return res.json();
};

export const fetchCustomerWithPolicies = async (id: number): Promise<Customer> => {
    const custRes = await fetch(`${API_URL}/customers/${id}`);
    if (!custRes.ok) throw new Error('Customer not found');
    const customer = await custRes.json();
    
    const polRes = await fetch(`${API_URL}/customers/${id}/policies`);
    if (polRes.ok) {
        customer.policies = await polRes.json();
    }
    return customer;
};

export const createCustomer = async (data: { first_name: string; last_name: string; email: string }): Promise<Customer> => {
    const res = await fetch(`${API_URL}/customers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Failed to create customer');
    }
    return res.json();
};

export const issuePolicy = async (customerId: number, data: Partial<Policy>): Promise<Policy> => {
    const res = await fetch(`${API_URL}/customers/${customerId}/policies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, customer_id: customerId })
    });
    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Failed to issue policy');
    }
    return res.json();
};

export const updatePolicyStatus = async (policyId: number, isActive: boolean): Promise<Policy> => {
    const res = await fetch(`${API_URL}/policies/${policyId}/status?is_active=${isActive}`, {
        method: 'PATCH'
    });
    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Failed to update policy status');
    }
    return res.json();
};

export const deleteCustomer = async (customerId: number): Promise<void> => {
    const res = await fetch(`${API_URL}/customers/${customerId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete customer');
};

export const deletePolicy = async (policyId: number): Promise<void> => {
    const res = await fetch(`${API_URL}/policies/${policyId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete policy');
};
