'use client'

import { useState } from 'react'
import { createSupplierAction } from '../../../server/actions/suppliers'
import {
  Briefcase,
  Star,
  Search,
  Plus,
  Phone,
  Mail,
  MapPin,
  FileText,
  DollarSign,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  X
} from 'lucide-react'

export default function SuppliersClient({ initialSuppliers }) {
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)

  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [loading, setLoading] = useState(false)

  // Calculations
  const totalPayables = initialSuppliers.reduce((acc, s) => acc + s.outstandingBalance, 0)
  const totalSuppliersCount = initialSuppliers.length

  // Filter suppliers list
  const filteredSuppliers = initialSuppliers.filter(s => {
    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase()
      return s.name.toLowerCase().includes(q) || (s.contactPerson && s.contactPerson.toLowerCase().includes(q))
    }
    return true
  })

  const handleCreateSupplier = async (e) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setLoading(true)

    const formData = new FormData(e.target)
    try {
      const res = await createSupplierAction(null, formData)
      if (res && res.success) {
        setSuccess(res.message)
        e.target.reset()
        setShowAddForm(false)
        window.location.reload()
      } else {
        setError(res.error)
      }
    } catch (err) {
      setError('An unexpected error occurred.')
    } finally {
      setLoading(false)
    }
  }

  // Render stars
  const renderStars = (rating) => {
    const stars = []
    const roundedRating = Math.round(rating)
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Star
          key={i}
          size={14}
          fill={i <= roundedRating ? '#fbbf24' : 'none'}
          color={i <= roundedRating ? '#fbbf24' : '#cbd5e1'}
          style={{ display: 'inline', marginRight: '2px' }}
        />
      )
    }
    return stars
  }

  return (
    <div className="kgn-suppliers-client-container">
      {success && (
        <div className="kgn-alert kgn-alert-success" style={{ marginBottom: '24px' }}>
          <CheckCircle size={18} />
          <p>{success}</p>
        </div>
      )}

      {error && (
        <div className="kgn-alert kgn-alert-danger" style={{ marginBottom: '24px' }}>
          <AlertTriangle size={18} />
          <p>{error}</p>
        </div>
      )}

      {/* Summary Cards */}
      <div className="kgn-suppliers-summary-cards">
        <div className="kgn-summary-card kgn-card">
          <div className="kgn-card-icon-wrap" style={{ backgroundColor: '#fee2e2', color: '#ef4444' }}>
            <DollarSign size={24} />
          </div>
          <div className="kgn-summary-details">
            <span>Outstanding Payables</span>
            <h3>₹{totalPayables.toFixed(2)}</h3>
          </div>
        </div>

        <div className="kgn-summary-card kgn-card">
          <div className="kgn-card-icon-wrap" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
            <Briefcase size={24} />
          </div>
          <div className="kgn-summary-details">
            <span>Registered Suppliers</span>
            <h3>{totalSuppliersCount} Brands</h3>
          </div>
        </div>
      </div>

      {/* CRM Actions header */}
      <div className="kgn-suppliers-actions-bar">
        <div className="kgn-search-box">
          <Search size={16} className="kgn-search-icon" />
          <input
            type="text"
            placeholder="Search supplier by name or contact person..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <button onClick={() => setShowAddForm(!showAddForm)} className="kgn-btn kgn-btn-primary">
          <Plus size={14} /> {showAddForm ? 'Close Drawer' : 'Register Supplier'}
        </button>
      </div>

      {/* Add Supplier Drawer */}
      {showAddForm && (
        <div className="kgn-card kgn-add-supplier-drawer" style={{ marginBottom: '32px' }}>
          <h4>Register New Supplier Profile</h4>
          <form onSubmit={handleCreateSupplier} className="kgn-add-supplier-form">
            <div className="kgn-form-grid-3">
              <div className="kgn-form-input">
                <label>Supplier Company Name *</label>
                <input type="text" name="name" required placeholder="e.g. Kinley Springs India" />
              </div>
              <div className="kgn-form-input">
                <label>Key Contact Person</label>
                <input type="text" name="contactPerson" placeholder="e.g. Ramesh Reddy" />
              </div>
              <div className="kgn-form-input">
                <label>Phone Number</label>
                <input type="text" name="phone" placeholder="e.g. 1800-456-789" />
              </div>
            </div>

            <div className="kgn-form-grid-3" style={{ marginTop: '16px' }}>
              <div className="kgn-form-input">
                <label>Email Address</label>
                <input type="email" name="email" placeholder="e.g. orders@supplier.com" />
              </div>
              <div className="kgn-form-input">
                <label>GSTIN Registration Number</label>
                <input type="text" name="gstNumber" placeholder="e.g. 36AAACB8888A1Z5" />
              </div>
              <div className="kgn-form-input">
                <label>Vendor Rating (1 to 5 Stars)</label>
                <select name="rating" defaultValue="5">
                  <option value="5">⭐⭐⭐⭐⭐ Excellent (5.0)</option>
                  <option value="4">⭐⭐⭐⭐ Good (4.0)</option>
                  <option value="3">⭐⭐⭐ Average (3.0)</option>
                  <option value="2">⭐⭐ Fair (2.0)</option>
                  <option value="1">⭐ Poor (1.0)</option>
                </select>
              </div>
            </div>

            <div className="kgn-form-input" style={{ marginTop: '16px' }}>
              <label>Warehouse Address</label>
              <textarea name="address" rows={2} placeholder="e.g. Block C, Cherlapally Industrial Area, Hyderabad" />
            </div>

            <div className="kgn-drawer-footer" style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button type="button" onClick={() => setShowAddForm(false)} className="kgn-btn kgn-btn-white">Cancel</button>
              <button type="submit" disabled={loading} className="kgn-btn kgn-btn-primary">
                {loading ? <RefreshCw size={14} className="kgn-spin" /> : 'Register Supplier'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Suppliers Table */}
      <div className="kgn-card kgn-suppliers-table-card">
        {filteredSuppliers.length === 0 ? (
          <div className="kgn-no-supplier-records">
            <Briefcase size={48} style={{ color: '#94a3b8', margin: '0 auto 16px' }} />
            <p>No supplier profiles found.</p>
          </div>
        ) : (
          <table className="kgn-suppliers-table">
            <thead>
              <tr>
                <th>Supplier details</th>
                <th>Contact Representative</th>
                <th>GSTIN</th>
                <th>Performance Rating</th>
                <th>Outstanding Payables</th>
                <th>Location Address</th>
              </tr>
            </thead>
            <tbody>
              {filteredSuppliers.map(s => (
                <tr key={s.id}>
                  <td>
                    <div className="kgn-suppliers-name-cell">
                      <strong>{s.name}</strong>
                      <div className="kgn-suppliers-contact-links">
                        {s.phone && <span><Phone size={10} style={{ display: 'inline', marginRight: '4px' }} /> {s.phone}</span>}
                        {s.email && <span><Mail size={10} style={{ display: 'inline', marginRight: '4px' }} /> {s.email}</span>}
                      </div>
                    </div>
                  </td>
                  <td>
                    <span style={{ fontSize: '13px', color: '#0f172a', fontWeight: '600' }}>
                      {s.contactPerson || 'N/A'}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#475569' }}>
                      {s.gstNumber || 'N/A'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      {renderStars(s.rating)}
                      <span style={{ fontSize: '11px', color: '#64748b', marginLeft: '6px', fontWeight: '700' }}>
                        ({s.rating.toFixed(1)})
                      </span>
                    </div>
                  </td>
                  <td>
                    <strong style={{ color: s.outstandingBalance > 0 ? '#ef4444' : '#0f172a' }}>
                      ₹{s.outstandingBalance.toFixed(2)}
                    </strong>
                  </td>
                  <td>
                    <div style={{ maxWidth: '240px', fontSize: '12px', color: '#64748b' }}>
                      <span style={{ display: 'flex', gap: '4px', alignItems: 'start' }}>
                        <MapPin size={12} style={{ marginTop: '2px', flexShrink: 0 }} />
                        {s.address || 'No registered location'}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <style jsx>{`
        .kgn-suppliers-client-container {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .kgn-suppliers-summary-cards {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 24px;
        }

        .kgn-summary-card {
          display: flex;
          align-items: center;
          gap: 20px;
        }

        .kgn-card-icon-wrap {
          width: 52px;
          height: 52px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .kgn-summary-details span {
          display: block;
          font-size: 12px;
          color: #64748b;
        }

        .kgn-summary-details h3 {
          font-size: 20px;
          font-weight: 800;
          color: #0f172a;
          margin-top: 2px;
        }

        .kgn-suppliers-actions-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 24px;
        }

        .kgn-search-box {
          position: relative;
          display: flex;
          align-items: center;
          min-width: 320px;
        }

        .kgn-search-icon {
          position: absolute;
          left: 14px;
          color: #94a3b8;
        }

        .kgn-search-box input {
          width: 100%;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          padding: 10px 14px 10px 42px;
          font-size: 14px;
        }

        .kgn-search-box input:focus {
          outline: none;
          border-color: #2563eb;
        }

        .kgn-add-supplier-drawer {
          background-color: #f8fafc;
          border: 1px solid #e2e8f0;
          padding: 24px;
        }

        .kgn-add-supplier-drawer h4 {
          font-size: 14px;
          font-weight: 700;
          margin-bottom: 16px;
        }

        .kgn-form-grid-3 {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }

        .kgn-form-input {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .kgn-form-input label {
          font-size: 12px;
          font-weight: 700;
          color: #475569;
        }

        .kgn-form-input input,
        .kgn-form-input select,
        .kgn-form-input textarea {
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 10px 14px;
          font-size: 14px;
        }

        .kgn-form-input input:focus,
        .kgn-form-input select:focus,
        .kgn-form-input textarea:focus {
          outline: none;
          border-color: #2563eb;
        }

        .kgn-suppliers-table-card {
          padding: 0;
          overflow: hidden;
        }

        .kgn-no-supplier-records {
          padding: 60px;
          text-align: center;
          font-size: 14px;
          color: #64748b;
        }

        .kgn-suppliers-table {
          width: 100%;
          border-collapse: collapse;
        }

        .kgn-suppliers-table th,
        .kgn-suppliers-table td {
          padding: 16px 24px;
          text-align: left;
          border-bottom: 1px solid #e2e8f0;
        }

        .kgn-suppliers-table th {
          background-color: #f8fafc;
          font-size: 12px;
          font-weight: 700;
          color: #475569;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .kgn-suppliers-name-cell strong {
          display: block;
          font-size: 14px;
          color: #0f172a;
        }

        .kgn-suppliers-contact-links {
          display: flex;
          gap: 12px;
          margin-top: 4px;
          color: #64748b;
          font-size: 11px;
        }

        .kgn-alert {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 20px;
          border-radius: 10px;
          font-size: 14px;
        }

        .kgn-alert-success {
          background-color: #dcfce7;
          border: 1px solid #bbf7d0;
          color: #15803d;
        }

        .kgn-alert-danger {
          background-color: #fee2e2;
          border: 1px solid #fecaca;
          color: #b91c1c;
        }

        .kgn-spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
