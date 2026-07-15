'use client'

import { useState } from 'react'
import { createPurchaseOrderAction } from '../../../server/actions/purchases'
import {
  TrendingUp,
  Plus,
  RefreshCw,
  Search,
  CheckCircle,
  AlertTriangle,
  Briefcase,
  Layers,
  Calendar,
  X,
  CreditCard,
  DollarSign
} from 'lucide-react'

export default function PurchasesClient({ initialPurchases, suppliers, products }) {
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)

  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [loading, setLoading] = useState(false)

  // Calculations
  const totalVolume = initialPurchases.reduce((acc, p) => acc + p.totalAmount, 0)
  const totalPaid = initialPurchases.reduce((acc, p) => acc + p.paidAmount, 0)
  const totalDue = totalVolume - totalPaid

  // Filter purchases
  const filteredPurchases = initialPurchases.filter(p => {
    const sName = p.supplier.name.toLowerCase()
    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase()
      return sName.includes(q)
    }
    return true
  })

  const handleCreatePO = async (e) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setLoading(true)

    const formData = new FormData(e.target)
    try {
      const res = await createPurchaseOrderAction(null, formData)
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

  return (
    <div className="kgn-purchases-client-container">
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
      <div className="kgn-purchases-summary-cards">
        <div className="kgn-summary-card kgn-card">
          <div className="kgn-card-icon-wrap" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
            <TrendingUp size={24} />
          </div>
          <div className="kgn-summary-details">
            <span>Total Supply Spend</span>
            <h3>₹{totalVolume.toFixed(2)}</h3>
          </div>
        </div>

        <div className="kgn-summary-card kgn-card">
          <div className="kgn-card-icon-wrap" style={{ backgroundColor: '#dcfce7', color: '#10b981' }}>
            <CreditCard size={24} />
          </div>
          <div className="kgn-summary-details">
            <span>Disbursed Payments</span>
            <h3>₹{totalPaid.toFixed(2)}</h3>
          </div>
        </div>

        <div className="kgn-summary-card kgn-card">
          <div className="kgn-card-icon-wrap" style={{ backgroundColor: '#fee2e2', color: '#ef4444' }}>
            <DollarSign size={24} />
          </div>
          <div className="kgn-summary-details">
            <span>Outstanding Payables</span>
            <h3>₹{totalDue.toFixed(2)}</h3>
          </div>
        </div>
      </div>

      {/* Actions header */}
      <div className="kgn-purchases-actions-bar">
        <div className="kgn-search-box">
          <Search size={16} className="kgn-search-icon" />
          <input
            type="text"
            placeholder="Search purchases by supplier brand..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <button onClick={() => setShowAddForm(!showAddForm)} className="kgn-btn kgn-btn-primary">
          <Plus size={14} /> {showAddForm ? 'Close Drawer' : 'Log Supply Intake'}
        </button>
      </div>

      {/* Log Intake Form Drawer */}
      {showAddForm && (
        <div className="kgn-card kgn-add-purchase-drawer" style={{ marginBottom: '32px' }}>
          <h4>Log Goods Intake / Supplier Purchase Order</h4>
          <form onSubmit={handleCreatePO} className="kgn-add-purchase-form">
            <div className="kgn-form-grid-3">
              <div className="kgn-form-input">
                <label>Select Supplier *</label>
                <select name="supplierId" required>
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="kgn-form-input">
                <label>Select Product *</label>
                <select name="productId" required>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                  ))}
                </select>
              </div>
              <div className="kgn-form-input">
                <label>Fulfillment Status *</label>
                <select name="status" defaultValue="RECEIVED">
                  <option value="DRAFT">Draft Order</option>
                  <option value="ORDERED">Ordered (Awaiting Goods)</option>
                  <option value="RECEIVED">Received (Auto Restock Main)</option>
                </select>
              </div>
            </div>

            <div className="kgn-form-grid-3" style={{ marginTop: '16px' }}>
              <div className="kgn-form-input">
                <label>Purchase Quantity *</label>
                <input type="number" name="quantity" required min={1} defaultValue={100} />
              </div>
              <div className="kgn-form-input">
                <label>Cost Price Per Unit (₹) *</label>
                <input type="number" name="costPrice" required step="0.01" min={0.01} defaultValue={10} />
              </div>
              <div className="kgn-form-input">
                <label>Initial Disbursed Payment (₹)</label>
                <input type="number" name="paidAmount" defaultValue={0} min={0} />
              </div>
            </div>

            <div className="kgn-drawer-footer" style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button type="button" onClick={() => setShowAddForm(false)} className="kgn-btn kgn-btn-white">Cancel</button>
              <button type="submit" disabled={loading} className="kgn-btn kgn-btn-primary">
                {loading ? <RefreshCw size={14} className="kgn-spin" /> : 'Log Purchase Order'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Purchase Log Table */}
      <div className="kgn-card kgn-purchases-table-card">
        {filteredPurchases.length === 0 ? (
          <div className="kgn-no-purchase-records">
            <TrendingUp size={48} style={{ color: '#94a3b8', margin: '0 auto 16px' }} />
            <p>No purchase order logs found.</p>
          </div>
        ) : (
          <table className="kgn-purchases-table">
            <thead>
              <tr>
                <th>Order Date</th>
                <th>Supplier Vendor</th>
                <th>Purchased Items Detail</th>
                <th>Total Bill</th>
                <th>Paid Segment</th>
                <th>Pending Due</th>
                <th>Fulfillment</th>
                <th>Payment Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredPurchases.map(p => {
                const item = p.items && p.items[0];
                return (
                  <tr key={p.id}>
                    <td>
                      <span style={{ fontSize: '13px', color: '#475569', fontWeight: '600' }}>
                        {new Date(p.createdAt).toLocaleDateString()}
                      </span>
                    </td>
                    <td>
                      <strong style={{ fontSize: '14px', color: '#0f172a' }}>
                        {p.supplier.name}
                      </strong>
                    </td>
                    <td>
                      {item ? (
                        <div style={{ fontSize: '13px', color: '#334155' }}>
                          <span>{item.product.name}</span>
                          <span style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>
                            Qty: {item.quantity} units @ ₹{item.costPrice}/ea
                          </span>
                        </div>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>No items</span>
                      )}
                    </td>
                    <td>
                      <strong style={{ fontSize: '14px' }}>₹{p.totalAmount.toFixed(2)}</strong>
                    </td>
                    <td>
                      <span style={{ color: '#10b981', fontWeight: '600' }}>₹{p.paidAmount.toFixed(2)}</span>
                    </td>
                    <td>
                      <span style={{ color: (p.totalAmount - p.paidAmount) > 0 ? '#ef4444' : '#64748b', fontWeight: '700' }}>
                        ₹{(p.totalAmount - p.paidAmount).toFixed(2)}
                      </span>
                    </td>
                    <td>
                      <span className={`kgn-badge ${p.status === 'RECEIVED' ? 'kgn-badge-success' : (p.status === 'ORDERED' ? 'kgn-badge-info' : 'kgn-badge-warning')}`}>
                        {p.status}
                      </span>
                    </td>
                    <td>
                      <span className={`kgn-badge ${p.paymentStatus === 'PAID' ? 'kgn-badge-success' : (p.paymentStatus === 'PARTIAL' ? 'kgn-badge-warning' : 'kgn-badge-danger')}`}>
                        {p.paymentStatus}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <style jsx>{`
        .kgn-purchases-client-container {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .kgn-purchases-summary-cards {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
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

        .kgn-purchases-actions-bar {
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

        .kgn-add-purchase-drawer {
          background-color: #f8fafc;
          border: 1px solid #e2e8f0;
          padding: 24px;
        }

        .kgn-add-purchase-drawer h4 {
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

        .kgn-purchases-table-card {
          padding: 0;
          overflow: hidden;
        }

        .kgn-no-purchase-records {
          padding: 60px;
          text-align: center;
          font-size: 14px;
          color: #64748b;
        }

        .kgn-purchases-table {
          width: 100%;
          border-collapse: collapse;
        }

        .kgn-purchases-table th,
        .kgn-purchases-table td {
          padding: 16px 24px;
          text-align: left;
          border-bottom: 1px solid #e2e8f0;
        }

        .kgn-purchases-table th {
          background-color: #f8fafc;
          font-size: 12px;
          font-weight: 700;
          color: #475569;
          text-transform: uppercase;
          letter-spacing: 0.05em;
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
