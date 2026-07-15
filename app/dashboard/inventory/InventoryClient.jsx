'use client'

import { useState } from 'react'
import { adjustStockAction, transferStockAction } from '../../../server/actions/inventory'
import {
  Boxes,
  ArrowLeftRight,
  TrendingDown,
  Calendar,
  AlertTriangle,
  Layers,
  MapPin,
  RefreshCw,
  Search,
  Filter,
  CheckCircle,
  Plus
} from 'lucide-react'

export default function InventoryClient({ initialInventory, products, warehouses }) {
  const [filterWarehouse, setFilterWarehouse] = useState('ALL')
  const [filterAlerts, setFilterAlerts] = useState('ALL') // ALL, LOW_STOCK, EXPIRING
  const [searchTerm, setSearchTerm] = useState('')
  const [showAdjustModal, setShowAdjustModal] = useState(false)
  const [showTransferModal, setShowTransferModal] = useState(false)

  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [loading, setLoading] = useState(false)

  // Filter Inventory Logic
  const filteredInventory = initialInventory.filter(item => {
    // 1. Warehouse filter
    if (filterWarehouse !== 'ALL' && item.warehouseId !== filterWarehouse) return false

    // 2. Alert filters
    if (filterAlerts === 'LOW_STOCK' && item.quantity > 10) return false
    
    if (filterAlerts === 'EXPIRING') {
      if (!item.expiryDate) return false
      const expiry = new Date(item.expiryDate)
      const diffTime = expiry - new Date()
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
      if (diffDays > 30 || diffDays < 0) return false
    }

    // 3. Search query
    if (searchTerm.trim() !== '') {
      const query = searchTerm.toLowerCase()
      const matchesName = item.product.name.toLowerCase().includes(query)
      const matchesSku = item.product.sku.toLowerCase().includes(query)
      const matchesBatch = item.batchNumber && item.batchNumber.toLowerCase().includes(query)
      return matchesName || matchesSku || matchesBatch
    }

    return true
  })

  const handleAdjustSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setLoading(true)

    const formData = new FormData(e.target)
    try {
      const res = await adjustStockAction(null, formData)
      if (res && res.success) {
        setSuccess(res.message)
        setShowAdjustModal(false)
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

  const handleTransferSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setLoading(true)

    const formData = new FormData(e.target)
    try {
      const res = await transferStockAction(null, formData)
      if (res && res.success) {
        setSuccess(res.message)
        setShowTransferModal(false)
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
    <div className="kgn-inventory-client-container">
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

      {/* Top action buttons & filters bar */}
      <div className="kgn-inventory-actions-header">
        <div className="kgn-header-left-filters">
          <div className="kgn-search-box">
            <Search size={18} className="kgn-search-icon" />
            <input
              type="text"
              placeholder="Search by name, SKU, or batch..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="kgn-filter-group">
            <div className="kgn-select-wrapper">
              <MapPin size={14} className="kgn-select-icon" />
              <select value={filterWarehouse} onChange={(e) => setFilterWarehouse(e.target.value)}>
                <option value="ALL">All Warehouses</option>
                {warehouses.map(w => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>

            <div className="kgn-select-wrapper">
              <Filter size={14} className="kgn-select-icon" />
              <select value={filterAlerts} onChange={(e) => setFilterAlerts(e.target.value)}>
                <option value="ALL">All Stock Levels</option>
                <option value="LOW_STOCK">⚠️ Low Stock Alerts</option>
                <option value="EXPIRING">⏰ Expiring (30 Days)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="kgn-header-right-buttons">
          <button onClick={() => setShowTransferModal(true)} className="kgn-btn kgn-btn-secondary">
            <ArrowLeftRight size={14} /> Stock Transfer
          </button>
          <button onClick={() => setShowAdjustModal(true)} className="kgn-btn kgn-btn-primary">
            <Plus size={14} /> Adjust Stock
          </button>
        </div>
      </div>

      {/* 1. Modal overlay for stock adjustment */}
      {showAdjustModal && (
        <div className="kgn-modal-backdrop">
          <div className="kgn-modal-card kgn-card">
            <div className="kgn-modal-header">
              <h3>Manual Stock Reconciliation</h3>
              <button onClick={() => setShowAdjustModal(false)} className="kgn-modal-close"><X size={18} /></button>
            </div>
            <form onSubmit={handleAdjustSubmit} className="kgn-modal-form">
              <div className="kgn-form-row">
                <label>Select Product *</label>
                <select name="productId" required>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                  ))}
                </select>
              </div>

              <div className="kgn-form-row">
                <label>Select Location Warehouse *</label>
                <select name="warehouseId" required>
                  {warehouses.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>

              <div className="kgn-form-grid-2">
                <div className="kgn-form-row">
                  <label>Adjustment Type *</label>
                  <select name="type" required>
                    <option value="ADD">Add (+) Stock</option>
                    <option value="SUBTRACT">Subtract (-) Stock</option>
                    <option value="SET">Set (=) Exact Stock</option>
                  </select>
                </div>
                <div className="kgn-form-row">
                  <label>Adjustment Quantity *</label>
                  <input type="number" name="quantity" required min={1} defaultValue={1} />
                </div>
              </div>

              <div className="kgn-form-row">
                <label>Reason / Audit Note *</label>
                <input type="text" name="reason" required placeholder="e.g. Broken packaging / Cycle count audit" />
              </div>

              <div className="kgn-modal-footer">
                <button type="button" onClick={() => setShowAdjustModal(false)} className="kgn-btn kgn-btn-white">Cancel</button>
                <button type="submit" disabled={loading} className="kgn-btn kgn-btn-primary">
                  {loading ? <RefreshCw size={14} className="kgn-spin" /> : 'Apply Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Modal overlay for stock transfer */}
      {showTransferModal && (
        <div className="kgn-modal-backdrop">
          <div className="kgn-modal-card kgn-card">
            <div className="kgn-modal-header">
              <h3>Warehouse Transfer Request</h3>
              <button onClick={() => setShowTransferModal(false)} className="kgn-modal-close"><X size={18} /></button>
            </div>
            <form onSubmit={handleTransferSubmit} className="kgn-modal-form">
              <div className="kgn-form-row">
                <label>Select Product *</label>
                <select name="productId" required>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                  ))}
                </select>
              </div>

              <div className="kgn-form-grid-2">
                <div className="kgn-form-row">
                  <label>From Warehouse *</label>
                  <select name="fromWarehouseId" required>
                    {warehouses.map(w => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
                <div className="kgn-form-row">
                  <label>To Warehouse *</label>
                  <select name="toWarehouseId" required>
                    {warehouses.map(w => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="kgn-form-row">
                <label>Transfer Volume Quantity *</label>
                <input type="number" name="quantity" required min={1} defaultValue={10} />
              </div>

              <div className="kgn-modal-footer">
                <button type="button" onClick={() => setShowTransferModal(false)} className="kgn-btn kgn-btn-white">Cancel</button>
                <button type="submit" disabled={loading} className="kgn-btn kgn-btn-primary">
                  {loading ? <RefreshCw size={14} className="kgn-spin" /> : 'Confirm Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inventory Stock Level Table */}
      <div className="kgn-card kgn-inventory-table-card">
        {filteredInventory.length === 0 ? (
          <div className="kgn-no-inventory-records">
            <Boxes size={48} style={{ color: '#94a3b8', margin: '0 auto 16px' }} />
            <p>No inventory records matching active filter options found.</p>
          </div>
        ) : (
          <table className="kgn-inventory-table">
            <thead>
              <tr>
                <th>Product details</th>
                <th>Location / Warehouse</th>
                <th>Current Stock</th>
                <th>Reserved Stock</th>
                <th>Batch Number</th>
                <th>Rack Location</th>
                <th>Expiration Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredInventory.map(item => {
                // Determine alerts status
                const isLow = item.quantity <= 10
                const expiryDate = item.expiryDate ? new Date(item.expiryDate) : null
                const diffTime = expiryDate ? expiryDate - new Date() : null
                const diffDays = diffTime ? Math.ceil(diffTime / (1000 * 60 * 60 * 24)) : null
                const isExpSoon = diffDays !== null && diffDays <= 30 && diffDays >= 0
                const isExpired = diffDays !== null && diffDays < 0

                return (
                  <tr key={item.id}>
                    <td>
                      <div className="kgn-inventory-product-cell">
                        <strong>{item.product.name}</strong>
                        <span>SKU: {item.product.sku} | Barcode: {item.product.barcode || 'N/A'}</span>
                      </div>
                    </td>
                    <td>
                      <span style={{ fontSize: '14px', fontWeight: '600', color: '#334155' }}>
                        {item.warehouse.name}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <strong style={{ fontSize: '15px' }}>{item.quantity} units</strong>
                        {isLow && (
                          <span className="kgn-badge kgn-badge-warning" style={{ fontSize: '10px' }}>
                            ⚠️ Low Stock
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span style={{ color: '#64748b', fontSize: '14px' }}>
                        {item.reservedQuantity} units
                      </span>
                    </td>
                    <td>
                      <span className="kgn-batch-badge">{item.batchNumber || 'N/A'}</span>
                    </td>
                    <td>
                      <span style={{ fontSize: '13px', color: '#475569', fontWeight: '500' }}>
                        {item.rackLocation || 'Unallocated'}
                      </span>
                    </td>
                    <td>
                      {expiryDate ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontSize: '13px', color: isExpired ? '#ef4444' : (isExpSoon ? '#d97706' : '#475569'), fontWeight: '600' }}>
                            {expiryDate.toLocaleDateString()}
                          </span>
                          {isExpired ? (
                            <span className="kgn-badge kgn-badge-danger" style={{ fontSize: '9px' }}>EXPIRED</span>
                          ) : (isExpSoon && (
                            <span className="kgn-badge kgn-badge-warning" style={{ fontSize: '9px' }}>⏰ Expiring</span>
                          ))}
                        </div>
                      ) : (
                        <span style={{ color: '#94a3b8', fontSize: '13px' }}>No Expiry</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <style jsx>{`
        .kgn-inventory-client-container {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .kgn-inventory-actions-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 24px;
          flex-wrap: wrap;
        }

        .kgn-header-left-filters {
          display: flex;
          align-items: center;
          gap: 16px;
          flex-wrap: wrap;
          flex: 1;
        }

        .kgn-search-box {
          position: relative;
          display: flex;
          align-items: center;
          min-width: 280px;
          flex: 1;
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

        .kgn-filter-group {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .kgn-select-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }

        .kgn-select-icon {
          position: absolute;
          left: 12px;
          color: #64748b;
        }

        .kgn-select-wrapper select {
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          padding: 10px 14px 10px 32px;
          font-size: 13px;
          font-weight: 600;
          background-color: white;
          cursor: pointer;
        }

        .kgn-header-right-buttons {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .kgn-inventory-table-card {
          padding: 0;
          overflow: hidden;
        }

        .kgn-no-inventory-records {
          padding: 60px;
          text-align: center;
          font-size: 14px;
          color: #64748b;
        }

        .kgn-inventory-table {
          width: 100%;
          border-collapse: collapse;
        }

        .kgn-inventory-table th,
        .kgn-inventory-table td {
          padding: 16px 24px;
          text-align: left;
          border-bottom: 1px solid #e2e8f0;
        }

        .kgn-inventory-table th {
          background-color: #f8fafc;
          font-size: 12px;
          font-weight: 700;
          color: #475569;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .kgn-inventory-product-cell strong {
          display: block;
          font-size: 14px;
          color: #0f172a;
        }

        .kgn-inventory-product-cell span {
          display: block;
          font-size: 11px;
          color: #64748b;
          margin-top: 2px;
        }

        .kgn-batch-badge {
          background-color: #f1f5f9;
          color: #475569;
          font-size: 11px;
          font-weight: 700;
          padding: 4px 8px;
          border-radius: 6px;
          border: 1px solid #e2e8f0;
        }

        /* Modal Overlay */
        .kgn-modal-backdrop {
          position: fixed;
          inset: 0;
          background-color: rgba(15, 23, 42, 0.6);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 500;
          padding: 24px;
        }

        .kgn-modal-card {
          width: 100%;
          max-width: 520px;
          background: white;
          border-radius: 20px;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.15);
          animation: modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes modalSlideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .kgn-modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid #e2e8f0;
          padding-bottom: 16px;
          margin-bottom: 20px;
        }

        .kgn-modal-header h3 {
          font-size: 16px;
          font-weight: 800;
        }

        .kgn-modal-close {
          background: none;
          border: none;
          color: #64748b;
          cursor: pointer;
        }

        .kgn-modal-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .kgn-form-row {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .kgn-form-grid-2 {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
        }

        .kgn-form-row label {
          font-size: 12px;
          font-weight: 700;
          color: #475569;
        }

        .kgn-form-row select,
        .kgn-form-row input {
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 10px 14px;
          font-size: 14px;
        }

        .kgn-form-row select:focus,
        .kgn-form-row input:focus {
          outline: none;
          border-color: #2563eb;
        }

        .kgn-modal-footer {
          margin-top: 12px;
          display: flex;
          justify-content: flex-end;
          gap: 12px;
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
const X = ({ size }) => <span style={{ fontSize: `${size}px`, lineHeight: 1, fontWeight: '800' }}>×</span>;
