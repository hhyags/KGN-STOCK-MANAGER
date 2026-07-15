'use client'

import { useState } from 'react'
import { createCategoryAction } from '../../../server/actions/products'
import {
  Layers,
  Search,
  Plus,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Calendar
} from 'lucide-react'

export default function CategoriesClient({ initialCategories }) {
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)

  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [loading, setLoading] = useState(false)

  const filteredCategories = initialCategories.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleCreateCategory = async (e) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setLoading(true)

    const formData = new FormData(e.target)
    try {
      const res = await createCategoryAction(null, formData)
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
    <div className="kgn-categories-client-container">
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
            placeholder="Search category by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <button onClick={() => setShowAddForm(!showAddForm)} className="kgn-btn kgn-btn-primary">
          <Plus size={14} /> {showAddForm ? 'Close Drawer' : 'Create Category'}
        </button>
      </div>

      {/* Add Form Drawer */}
      {showAddForm && (
        <div className="kgn-card kgn-add-user-drawer" style={{ marginBottom: '32px' }}>
          <h4>Add New Product Category</h4>
          <form onSubmit={handleCreateCategory} className="kgn-modal-form" style={{ maxWidth: '400px' }}>
            <div className="kgn-form-input">
              <label>Category Name *</label>
              <input type="text" name="name" required placeholder="e.g. Carbonated Soft Drinks" />
            </div>

            <div className="kgn-drawer-footer" style={{ marginTop: '16px', display: 'flex', gap: '12px' }}>
              <button type="button" onClick={() => setShowAddForm(false)} className="kgn-btn kgn-btn-white">Cancel</button>
              <button type="submit" disabled={loading} className="kgn-btn kgn-btn-primary">
                {loading ? <RefreshCw size={14} className="kgn-spin" /> : 'Create Category'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table List */}
      <div className="kgn-card kgn-users-table-card">
        {filteredCategories.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
            No product categories registered.
          </div>
        ) : (
          <table className="kgn-data-table">
            <thead>
              <tr>
                <th>Category Name</th>
                <th>Category ID</th>
                <th>Created Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredCategories.map(c => (
                <tr key={c.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Layers size={16} style={{ color: '#2563eb' }} />
                      <strong style={{ fontSize: '14px', color: '#0f172a' }}>{c.name}</strong>
                    </div>
                  </td>
                  <td>
                    <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#64748b' }}>{c.id}</span>
                  </td>
                  <td>
                    <span style={{ fontSize: '13px', color: '#475569' }}>
                      {new Date(c.createdAt).toLocaleDateString()}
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
