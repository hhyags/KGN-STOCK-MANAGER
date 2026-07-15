'use client'

import { useState } from 'react'
import { createBrandAction } from '../../../server/actions/products'
import {
  Tag,
  Search,
  Plus,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Calendar
} from 'lucide-react'

export default function BrandsClient({ initialBrands }) {
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)

  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [loading, setLoading] = useState(false)

  const filteredBrands = initialBrands.filter(b => 
    b.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleCreateBrand = async (e) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setLoading(true)

    const formData = new FormData(e.target)
    try {
      const res = await createBrandAction(null, formData)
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
    <div className="kgn-brands-client-container">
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

      {/* Header controls */}
      <div className="kgn-users-header-actions" style={{ marginBottom: '24px' }}>
        <div className="kgn-search-box">
          <Search size={16} className="kgn-search-icon" />
          <input
            type="text"
            placeholder="Search brand by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <button onClick={() => setShowAddForm(!showAddForm)} className="kgn-btn kgn-btn-primary">
          <Plus size={14} /> {showAddForm ? 'Close Drawer' : 'Create Brand'}
        </button>
      </div>

      {/* Add Form Drawer */}
      {showAddForm && (
        <div className="kgn-card kgn-add-user-drawer" style={{ marginBottom: '32px' }}>
          <h4>Add New Product Brand</h4>
          <form onSubmit={handleCreateBrand} className="kgn-modal-form" style={{ maxWidth: '400px' }}>
            <div className="kgn-form-input">
              <label>Brand Name *</label>
              <input type="text" name="name" required placeholder="e.g. Bisleri International" />
            </div>

            <div className="kgn-drawer-footer" style={{ marginTop: '16px', display: 'flex', gap: '12px' }}>
              <button type="button" onClick={() => setShowAddForm(false)} className="kgn-btn kgn-btn-white">Cancel</button>
              <button type="submit" disabled={loading} className="kgn-btn kgn-btn-primary">
                {loading ? <RefreshCw size={14} className="kgn-spin" /> : 'Create Brand'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table List */}
      <div className="kgn-card kgn-users-table-card">
        {filteredBrands.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
            No product brands registered.
          </div>
        ) : (
          <table className="kgn-data-table">
            <thead>
              <tr>
                <th>Brand Name</th>
                <th>Brand ID</th>
                <th>Created Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredBrands.map(b => (
                <tr key={b.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Tag size={16} style={{ color: '#10b981' }} />
                      <strong style={{ fontSize: '14px', color: '#0f172a' }}>{b.name}</strong>
                    </div>
                  </td>
                  <td>
                    <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#64748b' }}>{b.id}</span>
                  </td>
                  <td>
                    <span style={{ fontSize: '13px', color: '#475569' }}>
                      {new Date(b.createdAt).toLocaleDateString()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
