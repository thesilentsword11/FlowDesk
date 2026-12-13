
import { useEffect, useState } from 'react';

const API_BASE_URL =
  'https://studious-broccoli-gxrvgrxr4w5xcvp7-8000.app.github.dev';

function Quotations({ token, roleId }) {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
const [saving, setSaving] = useState(false);
const [formError, setFormError] = useState('');

const [selectedQuotation, setSelectedQuotation] = useState(null);
const [detailsLoading, setDetailsLoading] = useState(false);
const [detailsError, setDetailsError] = useState('');
const [auditLogs, setAuditLogs] = useState([]);
const [auditLoading, setAuditLoading] = useState(false);
const [auditError, setAuditError] = useState('');
const [formData, setFormData] = useState({
  customer_name: '',
  customer_email: '',
  valid_until: '',
  items: [
    {
      description: '',
      quantity: 1,
      unit_price: 0,
    },
  ],
});
const [isEditingQuotation, setIsEditingQuotation] = useState(false);

  const fetchQuotations = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/quotations/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || 'Unable to load quotations.'
        );
      }

      setQuotations(data);
    } catch (err) {
      setError(err.message || 'Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  const openQuotationDetails = async (quotationId) => {
  setDetailsLoading(true);
  setDetailsError('');
  setSelectedQuotation(null);

  try {
    const response = await fetch(
      `${API_BASE_URL}/quotations/${quotationId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        typeof data.detail === 'string'
          ? data.detail
          : 'Unable to load quotation details.'
      );
    }

    setSelectedQuotation(data);
    fetchAuditLogs(quotationId);
  } catch (err) {
    setDetailsError(err.message);
  } finally {
    setDetailsLoading(false);
  }
};

const fetchAuditLogs = async (quotationId) => {
  setAuditLoading(true);
  setAuditError('');
  setAuditLogs([]);

  try {
    const response = await fetch(
      `${API_BASE_URL}/quotations/${quotationId}/audit-logs`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        typeof data.detail === 'string'
          ? data.detail
          : 'Unable to load activity history.'
      );
    }

    setAuditLogs(data);
  } catch (err) {
    setAuditError(err.message);
  } finally {
    setAuditLoading(false);
  }
};

  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleItemChange = (index, field, value) => {
    setFormData((previous) => ({
      ...previous,
      items: previous.items.map((item, i) =>
        i === index
          ? { ...item, [field]: value }
          : item
      ),
    }));
  };

  const addItem = () => {
    setFormData((previous) => ({
      ...previous,
      items: [
        ...previous.items,
        {
          description: '',
          quantity: 1,
          unit_price: 0,
        },
      ],
    }));
  };

  const removeItem = (index) => {
    setFormData((previous) => ({
      ...previous,
      items: previous.items.filter((_, i) => i !== index),
    }));
  };

  const calculateTotal = () => {
    return formData.items.reduce((total, item) => {
      return total +
        (Number(item.quantity) * Number(item.unit_price));
    }, 0);
  };

  const handleSubmitQuotation = async () => {
  if (!selectedQuotation) return;

  const quotationId = selectedQuotation.id;

  setSaving(true);
  setDetailsError('');

  try {
    const response = await fetch(
      `${API_BASE_URL}/quotations/${quotationId}/submit`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Failed to submit quotation.');
    }

    await fetchQuotations();
    await openQuotationDetails(quotationId);

  } catch (err) {
    setDetailsError(err.message);
  } finally {
    setSaving(false);
  }
};


const handleEditQuotation = () => {
  if (!selectedQuotation) return;

  setFormData({
    customer_name: selectedQuotation.customer_name,
    customer_email: selectedQuotation.customer_email || '',
    valid_until: selectedQuotation.valid_until,
    items: selectedQuotation.items.map((item) => ({
      description: item.description,
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price),
    })),
  });

  setIsEditingQuotation(true);
  setFormError('');
  setShowForm(true);
};


const handleRequestRevision = async (comment) => {
  if (!selectedQuotation) return;

  const quotationId = selectedQuotation.id;

  setSaving(true);
  setDetailsError('');

  try {
    const response = await fetch(
      `${API_BASE_URL}/quotations/${quotationId}/request-revision`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          comment: comment.trim(),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.detail || 'Failed to request revision.'
      );
    }

    await fetchQuotations();
    await openQuotationDetails(quotationId);

  } catch (err) {
    setDetailsError(err.message);
  } finally {
    setSaving(false);
  }
};


const handleCreateQuotation = async (e) => {
  e.preventDefault();

  setSaving(true);
  setFormError('');

  try {
    const payload = {
      customer_name: formData.customer_name.trim(),
      customer_email: formData.customer_email.trim() || null,
      valid_until: formData.valid_until,
      items: formData.items.map((item) => ({
        description: item.description.trim(),
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
      })),
    };

    const url = isEditingQuotation
      ? `${API_BASE_URL}/quotations/${selectedQuotation.id}/revise`
      : `${API_BASE_URL}/quotations/`;

    const response = await fetch(url, {
      method: isEditingQuotation ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      const errorMessage = Array.isArray(data.detail)
        ? data.detail.map((err) => err.msg).join(', ')
        : typeof data.detail === 'string'
          ? data.detail
          : 'Unable to save quotation.';

      throw new Error(errorMessage);
    }

    await fetchQuotations();

    if (isEditingQuotation) {
      setIsEditingQuotation(false);
      setShowForm(false);
      await openQuotationDetails(selectedQuotation.id);
    } else {
      setFormData({
        customer_name: '',
        customer_email: '',
        valid_until: '',
        items: [
          {
            description: '',
            quantity: 1,
            unit_price: 0,
          },
        ],
      });

      setShowForm(false);
    }

  } catch (err) {
    setFormError(err.message || 'Unable to save quotation.');
  } finally {
    setSaving(false);
  }
};



  useEffect(() => {
    if (token) {
      fetchQuotations();
    }
  }, [token]);

  return (
    <div>
    {detailsLoading && (
  <div className="alert alert-info">
    Loading quotation details...
  </div>
)}

{detailsError && (
  <div className="alert alert-danger">
    {detailsError}
  </div>
)}

{selectedQuotation && (
  <div className="card border-0 shadow-sm mb-4">
    <div className="card-body p-4">

      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1">Quotation Details</h4>
          <p className="text-muted mb-0">
            {selectedQuotation.quotation_number}
          </p>
        </div>

        <button
          className="btn btn-outline-secondary"
          onClick={() => setSelectedQuotation(null)}
        >
          Close Details
        </button>
      </div>

            {selectedQuotation.status === 'REVISION_REQUESTED' && (
        <div className="alert alert-warning mb-4">
          <h6 className="fw-bold mb-2">
            <i className="bi bi-exclamation-circle me-2"></i>
            Revision Requested
          </h6>

          <p className="mb-0">
            {selectedQuotation.revision_comment ||
              'The Manager has requested changes to this quotation.'}
          </p>
        </div>
      )}

      <div className="row mb-4">
        <div className="col-md-4">
          <small className="text-muted">Customer</small>
          <h6>{selectedQuotation.customer_name}</h6>
        </div>

        <div className="col-md-4">
          <small className="text-muted">Customer Email</small>
          <h6>{selectedQuotation.customer_email || 'Not provided'}</h6>
        </div>

        

<div className="col-md-4">
  <small className="text-muted">Status</small>
  <h6>
    <span className="badge bg-secondary">
      {selectedQuotation.status}
    </span>
  </h6>
  {selectedQuotation.status === 'SUBMITTED' &&
  auditLogs.filter(
    (log) =>
      log.action === 'QUOTATION_SUBMITTED' ||
      log.action === 'QUOTATION_RESUBMITTED'
  ).slice(-1)[0]?.action === 'QUOTATION_RESUBMITTED' && (
    <span className="badge bg-info text-dark mt-1">
      Resubmitted
    </span>
)}

  {(selectedQuotation.status === 'DRAFT' ||
  selectedQuotation.status === 'REVISION_REQUESTED') && (
    <button
      className="btn btn-primary btn-sm mt-2"
      onClick={handleSubmitQuotation}
      disabled={saving}
    >
      {saving
  ? 'Submitting...'
  : selectedQuotation.status === 'REVISION_REQUESTED'
    ? 'Resubmit Quotation'
    : 'Submit Quotation'}
    </button>
  )}

  {selectedQuotation.status === 'SUBMITTED' && roleId === 3 && (
    <button
      className="btn btn-warning btn-sm mt-2"
      onClick={() => {
        const comment = window.prompt(
          'Enter the reason for requesting revision:'
        );

        if (comment && comment.trim()) {
          handleRequestRevision(comment);
        }
      }}
      disabled={saving}
    >
      Request Revision
    </button>
  )}
</div>


        <div className="col-md-4 mt-3">
          <small className="text-muted">Quotation Date</small>
          <h6>{selectedQuotation.quotation_date}</h6>
        </div>

        <div className="col-md-4 mt-3">
          <small className="text-muted">Valid Until</small>
          <h6>{selectedQuotation.valid_until}</h6>
        </div>
      </div>

      {selectedQuotation.status === 'REVISION_REQUESTED' && (
  <button
    className="btn btn-primary btn-sm mb-3"
    onClick={handleEditQuotation}
  >
    <i className="bi bi-pencil me-2"></i>
    Edit Quotation
  </button>
)}

      <h5 className="mb-3">Items</h5>

      <div className="table-responsive">
        <table className="table table-bordered align-middle">
          <thead className="table-light">
            <tr>
              <th>Description</th>
              <th>Quantity</th>
              <th>Unit Price</th>
              <th>Subtotal</th>
            </tr>
          </thead>

          <tbody>
            {selectedQuotation.items.map((item) => (
              <tr key={item.id}>
                <td>{item.description}</td>
                <td>{item.quantity}</td>
                <td>₹{Number(item.unit_price).toFixed(2)}</td>
                <td>₹{Number(item.subtotal).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-end">
        <h5 className="fw-bold">
          Total: ₹{Number(selectedQuotation.total_amount).toFixed(2)}
        </h5>
      </div>

    </div>
  </div>
)}
<hr className="my-4" />

<h5 className="fw-bold mb-3">Activity History</h5>

{auditLoading && (
  <p className="text-muted">Loading activity history...</p>
)}

{auditError && (
  <div className="alert alert-danger">
    {auditError}
  </div>
)}

{!auditLoading && !auditError && auditLogs.length === 0 && (
  <p className="text-muted">No activity recorded yet.</p>
)}

{!auditLoading && auditLogs.length > 0 && (
  <div className="list-group">
    {auditLogs.map((log) => (
      <div
        key={log.id}
        className="list-group-item"
      >
        <div className="d-flex justify-content-between flex-wrap gap-2">
          <strong>
            {log.action.replaceAll('_', ' ')}
          </strong>

          <small className="text-muted">
            {new Date(log.created_at).toLocaleString()}
          </small>
        </div>

        {log.details && (
          <p className="text-muted mb-0 mt-1">
            {log.details}
          </p>
        )}
      </div>
    ))}
  </div>
)}
        {showForm && (
  <div className="card shadow-sm border-0 mb-4">
    <div className="card-body p-4">
      <h4 className="mb-4">
  {isEditingQuotation ? 'Edit Quotation' : 'Create New Quotation'}
</h4>

      {formError && (
        <div className="alert alert-danger">{formError}</div>
      )}

      <form onSubmit={handleCreateQuotation}>
        <div className="row mb-3">
          <div className="col-md-6">
            <label className="form-label">Customer Name</label>
            <input
              type="text"
              name="customer_name"
              className="form-control"
              value={formData.customer_name}
              onChange={handleFormChange}
              required
            />
          </div>

          <div className="col-md-6">
            <label className="form-label">Customer Email (Optional)</label>
            <input
              type="email"
              name="customer_email"
              className="form-control"
              value={formData.customer_email}
              onChange={handleFormChange}
            />
          </div>
        </div>

        <div className="mb-4">
          <label className="form-label">Valid Until</label>
          <input
            type="date"
            name="valid_until"
            className="form-control"
            value={formData.valid_until}
            onChange={handleFormChange}
            min={new Date().toISOString().split('T')[0]}
            required
          />
        </div>

        <h5 className="mb-3">Quotation Items</h5>

        {formData.items.map((item, index) => (
          <div className="row align-items-end mb-3" key={index}>
            <div className="col-md-5">
              <label className="form-label">Description</label>
              <input
                type="text"
                className="form-control"
                value={item.description}
                onChange={(e) =>
                  handleItemChange(index, 'description', e.target.value)
                }
                required
              />
            </div>

            <div className="col-md-2">
              <label className="form-label">Quantity</label>
              <input
                type="number"
                className="form-control"
                min="0.01"
                step="0.01"
                value={item.quantity}
                onChange={(e) =>
                  handleItemChange(index, 'quantity', e.target.value)
                }
                required
              />
            </div>

            <div className="col-md-3">
              <label className="form-label">Unit Price (₹)</label>
              <input
                type="number"
                className="form-control"
                min="0"
                step="0.01"
                value={item.unit_price}
                onChange={(e) =>
                  handleItemChange(index, 'unit_price', e.target.value)
                }
                required
              />
            </div>

            <div className="col-md-2">
              <button
                type="button"
                className="btn btn-outline-danger w-100"
                onClick={() => removeItem(index)}
                disabled={formData.items.length === 1}
              >
                Remove
              </button>
            </div>
          </div>
        ))}

        <button
          type="button"
          className="btn btn-outline-primary btn-sm mb-4"
          onClick={addItem}
        >
          + Add Item
        </button>

        <h5 className="mb-4">
          Total: ₹{calculateTotal().toFixed(2)}
        </h5>

        <div className="d-flex gap-2">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving}
          >
            {saving
  ? (isEditingQuotation ? 'Saving Changes...' : 'Creating...')
  : (isEditingQuotation ? 'Save Changes' : 'Create Quotation')}
          </button>

                    <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setShowForm(false);
              setIsEditingQuotation(false);
              setFormError('');
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  </div>
)}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1">All Quotations</h4>
          <p className="text-muted mb-0">
            Manage and track customer quotations.
          </p>
        </div>

        <button
  className="btn btn-primary"
  onClick={() => {
    setShowForm(true);
    setFormError('');
  }}
>
  + Create Quotation
</button>
      </div>

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          {loading ? (
            <p className="text-muted mb-0">
              Loading quotations...
            </p>
          ) : quotations.length === 0 ? (
            <div className="text-center py-5">
              <h5>No quotations yet</h5>
              <p className="text-muted mb-0">
                Your created quotations will appear here.
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle">
                <thead>
                  <tr>
                    <th>Quotation No.</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Valid Until</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {quotations.map((quotation) => (
                    <tr key={quotation.id}>
                     <td>
  <button
    type="button"
    className="btn btn-link p-0 fw-semibold text-decoration-none"
    onClick={() => openQuotationDetails(quotation.id)}
  >
    {quotation.quotation_number}
  </button>
</td>
                      <td>{quotation.customer_name}</td>
                      <td>{quotation.quotation_date}</td>
                      <td>{quotation.valid_until}</td>
                      <td>
                        ₹{Number(quotation.total_amount).toFixed(2)}
                      </td>
                      <td>
                        <span className="badge bg-secondary">
                          {quotation.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Quotations;
