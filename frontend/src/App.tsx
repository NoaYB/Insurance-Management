import React, { useState, useEffect } from 'react';
import './index.css';
import * as api from './api';

function App() {
  const [customers, setCustomers] = useState<api.Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<api.Customer | null>(null);
  
  // New Customer Form State
  const [showNewCustomerForm, setShowNewCustomerForm] = useState(false);
  const [newCust, setNewCust] = useState({ first_name: '', last_name: '', email: '' });
  
  // New Policy Form State
  const [showNewPolicyForm, setShowNewPolicyForm] = useState(false);
  const [newPol, setNewPol] = useState<Partial<api.Policy>>({
      policy_number: '', policy_type: 'Car', premium: 1000, start_date: '', end_date: ''
  });

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      const data = await api.fetchCustomers();
      setCustomers(data);
    } catch (err: any) {
      setError("Failed to load customers connected to API.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCustomer = async (cust: api.Customer) => {
    setShowNewCustomerForm(false);
    setShowNewPolicyForm(false);
    setError(null);
    try {
      const detailed = await api.fetchCustomerWithPolicies(cust.id);
      setSelectedCustomer(detailed);
    } catch (err) {
      setError("Failed to fetch customer details.");
    }
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const created = await api.createCustomer(newCust);
      setCustomers([...customers, created]);
      setShowNewCustomerForm(false);
      setNewCust({ first_name: '', last_name: '', email: '' });
      handleSelectCustomer(created);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleIssuePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    setError(null);
    try {
      await api.issuePolicy(selectedCustomer.id, newPol);
      setShowNewPolicyForm(false);
      // Reload customer to get updated policies
      handleSelectCustomer(selectedCustomer);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const togglePolicyStatus = async (policyId: number, currentStatus: boolean) => {
    if (!selectedCustomer) return;
    try {
      await api.updatePolicyStatus(policyId, !currentStatus);
      handleSelectCustomer(selectedCustomer);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteCustomer = async (id: number) => {
    if (!window.confirm("Are you sure you want to permanently delete this customer and all their policies?")) return;
    setError(null);
    try {
      await api.deleteCustomer(id);
      setSelectedCustomer(null);
      loadCustomers();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeletePolicy = async (policyId: number) => {
    if (!selectedCustomer) return;
    if (!window.confirm("Are you sure you want to permanently delete this policy?")) return;
    setError(null);
    try {
      await api.deletePolicy(policyId);
      handleSelectCustomer(selectedCustomer);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="container">
      {/* Sidebar: Customer List */}
      <aside className="sidebar glass-panel">
        <h2>Customers</h2>
        
        {loading ? (
            <div className="loader"></div>
        ) : (
            <ul className="customer-list">
            {customers.map(c => (
                <li 
                key={c.id} 
                className={`customer-item ${selectedCustomer?.id === c.id ? 'active' : ''}`}
                onClick={() => handleSelectCustomer(c)}
                >
                <div>
                    <div className="customer-name">{c.first_name} {c.last_name}</div>
                    <div className="customer-email">{c.email}</div>
                </div>
                </li>
            ))}
            {customers.length === 0 && <div className="text-muted">No customers found.</div>}
            </ul>
        )}

        <button 
            className="btn btn-primary" style={{marginTop: 'auto'}}
            onClick={() => { setShowNewCustomerForm(true); setSelectedCustomer(null); setError(null); }}
        >
            + New Customer
        </button>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <h1>Ai.Gent Engine</h1>
        
        {error && <div className="error-message">{error}</div>}

        {/* New Customer Form */}
        {showNewCustomerForm && (
            <div className="glass-panel" style={{padding: '2rem'}}>
                <h2>Onboard New Customer</h2>
                <form onSubmit={handleCreateCustomer}>
                    <div className="form-group">
                        <label className="form-label">First Name</label>
                        <input required className="form-input" value={newCust.first_name} onChange={e => setNewCust({...newCust, first_name: e.target.value})} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Last Name</label>
                        <input required className="form-input" value={newCust.last_name} onChange={e => setNewCust({...newCust, last_name: e.target.value})} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Email</label>
                        <input required type="email" className="form-input" value={newCust.email} onChange={e => setNewCust({...newCust, email: e.target.value})} />
                    </div>
                    <button type="submit" className="btn btn-primary">Create Customer</button>
                    <button type="button" className="btn" style={{marginLeft: '1rem'}} onClick={() => setShowNewCustomerForm(false)}>Cancel</button>
                </form>
            </div>
        )}

        {/* Selected Customer Details */}
        {selectedCustomer && !showNewCustomerForm && (
            <div className="glass-panel" style={{padding: '2rem'}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem'}}>
                    <h2>{selectedCustomer.first_name} {selectedCustomer.last_name}'s Portfolio</h2>
                    <div style={{display: 'flex', gap: '1rem'}}>
                        <button className="btn btn-danger" onClick={() => handleDeleteCustomer(selectedCustomer.id)}>
                            Delete Customer
                        </button>
                        <button className="btn btn-primary" onClick={() => setShowNewPolicyForm(!showNewPolicyForm)}>
                            {showNewPolicyForm ? 'Close Form' : '+ Issue Policy'}
                        </button>
                    </div>
                </div>

                {/* Issue New Policy Form */}
                {showNewPolicyForm && (
                    <div style={{marginBottom: '2rem', padding: '1.5rem', background: 'rgba(0,0,0,0.2)', borderRadius: '12px', border: '1px solid var(--border)'}}>
                        <h3 style={{marginBottom: '1rem'}}>New Policy Issuance</h3>
                        <form onSubmit={handleIssuePolicy}>
                            <div className="form-group">
                                <label className="form-label">Policy Number</label>
                                <input required className="form-input" value={newPol.policy_number} onChange={e => setNewPol({...newPol, policy_number: e.target.value})} placeholder="e.g. POL-1001" />
                            </div>
                            <div className="form-group" style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem'}}>
                                <div>
                                    <label className="form-label">Type</label>
                                    <select className="form-select" value={newPol.policy_type} onChange={e => setNewPol({...newPol, policy_type: e.target.value as any})}>
                                        <option value="Car">Car</option>
                                        <option value="Health">Health</option>
                                        <option value="Life">Life</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="form-label">Premium ($)</label>
                                    <input required type="number" className="form-input" value={newPol.premium} onChange={e => setNewPol({...newPol, premium: parseFloat(e.target.value)})} />
                                </div>
                            </div>
                            <div className="form-group" style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem'}}>
                                <div>
                                    <label className="form-label">Start Date</label>
                                    <input required type="date" className="form-input" value={newPol.start_date} onChange={e => setNewPol({...newPol, start_date: e.target.value})} />
                                </div>
                                <div>
                                    <label className="form-label">End Date</label>
                                    <input required type="date" className="form-input" value={newPol.end_date} onChange={e => setNewPol({...newPol, end_date: e.target.value})} />
                                </div>
                            </div>
                            <button type="submit" className="btn btn-primary">Issue Policy</button>
                        </form>
                    </div>
                )}

                {/* Policies Grid */}
                <div className="policy-grid">
                    {!selectedCustomer.policies?.length ? (
                        <div className="empty-state" style={{gridColumn: '1 / -1'}}>No policies issued yet for this customer.</div>
                    ) : (
                        selectedCustomer.policies.map(p => (
                            <div key={p.id} className={`policy-card ${!p.is_active ? 'inactive' : ''}`}>
                                <span className={`policy-type-badge badge-${p.policy_type.toLowerCase()}`}>
                                    {p.policy_type}
                                </span>
                                <h3>{p.policy_number}</h3>
                                <div className="policy-detail">
                                    <span>Status</span>
                                    <span style={{color: p.is_active ? 'var(--success)' : 'var(--text-muted)'}}>
                                        {p.is_active ? 'Active' : 'Terminated'}
                                    </span>
                                </div>
                                <div className="policy-detail">
                                    <span>Premium</span>
                                    <span style={{fontWeight: 'bold'}}>${p.premium.toLocaleString()} /y</span>
                                </div>
                                <div className="policy-detail">
                                    <span>Duration</span>
                                    <span>{p.start_date} to {p.end_date}</span>
                                </div>
                                
                                <div className="policy-actions" style={{display: 'flex', gap: '0.5rem'}}>
                                    {p.is_active ? (
                                        <button className="btn btn-danger" style={{flex: 1}} onClick={() => togglePolicyStatus(p.id, p.is_active)}>
                                            Cancel
                                        </button>
                                    ) : (
                                        <button className="btn btn-success" style={{flex: 1}} onClick={() => togglePolicyStatus(p.id, p.is_active)}>
                                            Reactivate
                                        </button>
                                    )}
                                    <button className="btn" style={{flex: 1, background: 'rgba(255,50,50,0.2)', color: 'var(--danger)'}} onClick={() => handleDeletePolicy(p.id)}>
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        )}

        {!selectedCustomer && !showNewCustomerForm && (
            <div className="glass-panel empty-state" style={{flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <div>
                    <h2 style={{border: 'none', marginBottom: '0.5rem'}}>Select a Customer</h2>
                    <p>Choose a customer from the sidebar to view their portfolio or issue new policies.</p>
                </div>
            </div>
        )}
      </main>
    </div>
  );
}

export default App;
