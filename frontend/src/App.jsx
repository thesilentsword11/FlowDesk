
import { useState } from 'react';
import Quotations from './components/Quotations';

const API_BASE_URL =
  'https://studious-broccoli-gxrvgrxr4w5xcvp7-8000.app.github.dev';

function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [user, setUser] = useState(null);
  const [activePage, setActivePage] = useState('Dashboard');
  const [token, setToken] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();

    setError('');
    setLoading(true);

    try {
      // Step 1: Login
      const loginResponse = await fetch(
        `${API_BASE_URL}/auth/login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email,
            password,
          }),
        }
      );

      const loginData = await loginResponse.json();

      if (!loginResponse.ok) {
        throw new Error(
          loginData.detail || 'Login failed. Check your credentials.'
        );
      }

      // Step 2: Retrieve logged-in user's profile
      const profileResponse = await fetch(
        `${API_BASE_URL}/auth/me`,
        {
          headers: {
            Authorization: `Bearer ${loginData.access_token}`,
          },
        }
      );

      const profileData = await profileResponse.json();

      if (!profileResponse.ok) {
        throw new Error('Unable to retrieve your profile.');
      }

      setUser(profileData);
      setToken(loginData.access_token);

    } catch (err) {
      setError(err.message || 'Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  // Display profile after successful login
  
if (user) {
  const menuItems = [
    'Dashboard',
    'My Tasks',
    'Quotations',
    'Approvals',
    'Orders',
    'Invoices',
  ];

  return (
    <div className="d-flex min-vh-100 bg-light">

      {/* Sidebar */}
    
<aside className="app-sidebar">
  <div className="sidebar-brand">
    <div className="brand-logo">F</div>
    <div>
      <h3>FlowDesk</h3>
      <small>SME Workflow Management</small>
    </div>
  </div>

  <div className="sidebar-divider"></div>

  <div className="sidebar-section-label">WORKSPACE</div>

  <nav className="sidebar-navigation">
    {menuItems.map((item) => {
      const icons = {
        Dashboard: '⌂',
        'My Tasks': '✓',
        Quotations: '▤',
        Approvals: '◷',
        Orders: '▣',
        Invoices: '▧',
      };

      return (
        <button
          key={item}
          className={`sidebar-link ${
            activePage === item ? 'active' : ''
          }`}
          onClick={() => setActivePage(item)}
        >
          <span className="sidebar-icon">{icons[item]}</span>
          <span>{item}</span>
          {activePage === item && (
            <span className="sidebar-active-indicator"></span>
          )}
        </button>
      );
    })}
  </nav>

  <div className="sidebar-bottom">
    <div className="sidebar-divider"></div>

    <div className="sidebar-user">
      <div className="sidebar-avatar">
        {user.full_name?.charAt(0).toUpperCase()}
      </div>
      <div className="sidebar-user-info">
        <strong>{user.full_name}</strong>
        <span>{user.email}</span>
      </div>
    </div>

    <button
      className="sidebar-signout"
      onClick={() => {
        setUser(null);
        setEmail('');
        setPassword('');
        setActivePage('Dashboard');
        setToken('');
      }}
    >
      <span>↪</span> Sign Out
    </button>
  </div>
</aside>


      {/* Main Content */}
      <main className="flex-grow-1 p-4">

       <div className="dashboard-header mb-4">
  <div>
    <p className="dashboard-eyebrow mb-1">
      WORKSPACE / {activePage.toUpperCase()}
    </p>

    <h2 className="fw-bold mb-1">
      {activePage}
    </h2>

    <p className="text-muted mb-0">
      Welcome back, {user.full_name}. Here's your workspace overview.
    </p>
  </div>

  <div className="profile-summary">
    <div className="profile-avatar">
      {user.full_name?.charAt(0).toUpperCase()}
    </div>

    <div>
      <div className="profile-name">
        {user.full_name}
      </div>

      <div className="profile-role">
        Role ID: {user.role_id}
      </div>
    </div>
  </div>
</div>

        {activePage === 'Dashboard' ? (
          <>
            <div className="row g-3 mb-4">

      
  {[
    ['My Tasks', 'Coming soon', 'Assigned tasks will appear here', '✓', 'teal'],
    ['Quotations', 'Coming soon', 'Manage customer quotations', '▤', 'blue'],
    ['Pending Approvals', 'Coming soon', 'Review requests awaiting approval', '◷', 'orange'],
    ['Invoices', 'Coming soon', 'Track generated invoices', '₹', 'purple'],
  ].map(([title, value, description, icon, color]) => (
    <div className="col-md-6 col-xl-3" key={title}>
      <div className="metric-card h-100">
        <div className="d-flex justify-content-between align-items-start">
          <div>
            <p className="metric-label">{title}</p>
            <h5 className="metric-value">{value}</h5>
          </div>
          <div className={`metric-icon ${color}`}>
            {icon}
          </div>
        </div>
        <p className="metric-description mb-0">{description}</p>
      </div>
    </div>
  ))}
</div>


            
<div className="workflow-card">
  <div className="workflow-heading">
    <div>
      <h5>Workflow Overview</h5>
      <p>Main business process</p>
    </div>
    <span className="workflow-status">Planned process</span>
  </div>

  <div className="workflow-stages">
    {[
      ['01', 'Quotation', 'Prepare customer quotation'],
      ['02', 'Approval', 'Manager reviews quotation'],
      ['03', 'Order', 'Create approved order'],
      ['04', 'Invoice', 'Generate customer invoice'],
    ].map(([number, title, description], index) => (
      <div className="workflow-stage" key={number}>
        <div className="workflow-stage-top">
          <div className="workflow-number">{number}</div>
          {index !== 3 && <div className="workflow-connector"></div>}
        </div>
        <h6>{title}</h6>
        <p>{description}</p>
      </div>
    ))}
  </div>

  <div className="workflow-footer">
    Workflow progress will appear here after the workflow engine is connected.
  </div>
</div>

                 </>
        ) : activePage === 'Quotations' ? (
          <Quotations token={token} roleId={user.role_id} />
        ) : (
          <div className="card border-0 shadow-sm">
            <div className="card-body p-5 text-center">
              <h4>{activePage}</h4>
              <p className="text-muted mb-0">
                This module is planned and will be connected
                to the workflow system in a later development step.
              </p>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}


  return (
    <div className="login-page">
      <div className="container">
        <div className="row min-vh-100 align-items-center justify-content-center">
          <div className="col-lg-5 col-md-7">

            <div className="text-center mb-4">
              <h1 className="brand-name">FlowDesk</h1>
              <p className="text-muted">
                SME Workflow Management System
              </p>
            </div>

            <div className="card login-card border-0 shadow">
              <div className="card-body p-4 p-md-5">

                <h3 className="fw-bold mb-2">Welcome back</h3>
                <p className="text-muted mb-4">
                  Sign in to continue to your workspace.
                </p>

                {error && (
                  <div className="alert alert-danger">
                    {error}
                  </div>
                )}

                <form onSubmit={handleLogin}>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Email address
                    </label>
                    <input
                      type="email"
                      className="form-control form-control-lg"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-4">
                    <label className="form-label fw-semibold">
                      Password
                    </label>
                    <input
                      type="password"
                      className="form-control form-control-lg"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary btn-lg w-100"
                    disabled={loading}
                  >
                    {loading ? 'Signing in...' : 'Sign In'}
                  </button>
                </form>

              </div>
            </div>

            <p className="text-center text-muted mt-4 small">
              FlowDesk © 2026. All rights reserved.
            </p>

          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
