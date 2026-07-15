'use client'

import { useState, useMemo } from 'react'
import { deleteProductAction, restoreProductAction } from '../../../server/actions/products'
import ProductFormModal from './ProductFormModal'
import {
  Search, Plus, Filter, Download, Trash2, RotateCcw, Package,
  ChevronLeft, ChevronRight, ArrowUpDown, Edit, Eye, AlertTriangle,
  CheckCircle, RefreshCw, ArchiveRestore, X
} from 'lucide-react'

const ITEMS_PER_PAGE = 15

export default function ProductsClient({
  initialProducts,
  deletedProducts = [],
  categories,
  brands,
  warehouses,
  suppliers
}) {
  // Search, Filter, Sort State
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterBrand, setFilterBrand] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [currentPage, setCurrentPage] = useState(1)

  // UI State
  const [showModal, setShowModal] = useState(false)
  const [editProduct, setEditProduct] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [showRecycleBin, setShowRecycleBin] = useState(false)
  const [showConfirm, setShowConfirm] = useState(null)
  const [toast, setToast] = useState(null)
  const [loading, setLoading] = useState(false)

  // Filter & Search
  const filtered = useMemo(() => {
    let list = [...initialProducts]

    // Search
    if (searchTerm) {
      const q = searchTerm.toLowerCase()
      list = list.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q))
      )
    }

    // Filters
    if (filterCategory) list = list.filter(p => p.categoryId === filterCategory)
    if (filterBrand) list = list.filter(p => p.brandId === filterBrand)
    if (filterStatus) list = list.filter(p => p.stockStatus === filterStatus)

    // Sort
    switch (sortBy) {
      case 'name-asc': list.sort((a, b) => a.name.localeCompare(b.name)); break
      case 'name-desc': list.sort((a, b) => b.name.localeCompare(a.name)); break
      case 'stock-asc': list.sort((a, b) => a.totalStock - b.totalStock); break
      case 'stock-desc': list.sort((a, b) => b.totalStock - a.totalStock); break
      case 'price-asc': list.sort((a, b) => a.price - b.price); break
      case 'price-desc': list.sort((a, b) => b.price - a.price); break
      case 'newest': list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); break
      case 'oldest': list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); break
    }

    return list
  }, [initialProducts, searchTerm, filterCategory, filterBrand, filterStatus, sortBy])

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const paginated = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)

  // Bulk Selection
  const allSelected = paginated.length > 0 && paginated.every(p => selectedIds.includes(p.id))
  const toggleSelectAll = () => {
    if (allSelected) setSelectedIds(selectedIds.filter(id => !paginated.find(p => p.id === id)))
    else setSelectedIds([...new Set([...selectedIds, ...paginated.map(p => p.id)])])
  }
  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  // Actions
  const showToast = (type, message) => {
    setToast({ type, message })
    setTimeout(() => setToast(null), 4000)
  }

  const handleDelete = async (id) => {
    setLoading(true)
    try {
      const res = await deleteProductAction(id)
      if (res.success) {
        showToast('success', res.message)
        window.location.reload()
      } else showToast('error', res.error)
    } catch { showToast('error', 'Delete failed') }
    finally { setLoading(false); setShowConfirm(null) }
  }

  const handleBulkDelete = async () => {
    setLoading(true)
    for (const id of selectedIds) { await deleteProductAction(id) }
    showToast('success', `${selectedIds.length} products deleted.`)
    setSelectedIds([])
    setLoading(false)
    window.location.reload()
  }

  const handleRestore = async (id) => {
    setLoading(true)
    try {
      const res = await restoreProductAction(id)
      if (res.success) { showToast('success', res.message); window.location.reload() }
      else showToast('error', res.error)
    } catch { showToast('error', 'Restore failed') }
    finally { setLoading(false) }
  }

  const exportCSV = () => {
    const headers = ['Name', 'SKU', 'Category', 'Brand', 'Selling Price', 'Cost Price', 'Stock', 'Status']
    const rows = filtered.map(p => [
      p.name, p.sku, p.category.name, p.brand.name,
      p.price, p.costPrice || '', p.totalStock,
      p.stockStatus === 'in-stock' ? 'In Stock' : p.stockStatus === 'low-stock' ? 'Low Stock' : 'Out of Stock'
    ])
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `kgn-products-${new Date().toISOString().slice(0, 10)}.csv`
    a.click(); URL.revokeObjectURL(url)
  }

  const getStockBadge = (status) => {
    const map = {
      'in-stock': { label: 'In Stock', cls: 'in-stock' },
      'low-stock': { label: 'Low Stock', cls: 'low-stock' },
      'out-of-stock': { label: 'Out of Stock', cls: 'out-of-stock' },
    }
    const s = map[status] || map['in-stock']
    return <span className={`kgn-stock-status-badge ${s.cls}`}>{s.label}</span>
  }

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div className="kgn-toast-container">
          <div className={`kgn-toast ${toast.type}`}>
            {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
            {toast.message}
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      {showConfirm && (
        <div className="kgn-confirm-backdrop">
          <div className="kgn-confirm-dialog">
            <h4>Confirm Delete</h4>
            <p>Are you sure you want to delete this product? It will be moved to the recycle bin and can be restored later.</p>
            <div className="kgn-confirm-actions">
              <button className="kgn-btn kgn-btn-white" onClick={() => setShowConfirm(null)}>Cancel</button>
              <button className="kgn-btn kgn-btn-danger" onClick={() => handleDelete(showConfirm)} disabled={loading}>
                {loading ? <RefreshCw size={14} className="kgn-spin-loader" /> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header Actions */}
      <div className="kgn-users-header-actions" style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            className={`kgn-btn ${showRecycleBin ? 'kgn-btn-white' : 'kgn-btn-primary'}`}
            onClick={() => { setShowRecycleBin(false) }}
            style={!showRecycleBin ? {} : { opacity: 0.7 }}
          >
            <Package size={14} /> Products ({initialProducts.length})
          </button>
          <button
            className={`kgn-btn ${showRecycleBin ? 'kgn-btn-primary' : 'kgn-btn-white'}`}
            onClick={() => setShowRecycleBin(true)}
          >
            <Trash2 size={14} /> Recycle Bin ({deletedProducts.length})
          </button>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="kgn-btn kgn-btn-white" onClick={exportCSV}>
            <Download size={14} /> Export CSV
          </button>
          <button className="kgn-btn kgn-btn-success" onClick={() => { setEditProduct(null); setShowModal(true) }}>
            <Plus size={14} /> Add Product
          </button>
        </div>
      </div>

      {!showRecycleBin ? (
        <>
          {/* Filters Bar */}
          <div className="kgn-product-filters-bar">
            <div className="kgn-search-box" style={{ flex: 1, minWidth: '250px' }}>
              <Search size={16} className="kgn-search-icon" />
              <input
                type="text"
                placeholder="Search by name, SKU, or barcode..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1) }}
              />
            </div>
            <select value={filterCategory} onChange={e => { setFilterCategory(e.target.value); setCurrentPage(1) }}>
              <option value="">All Categories</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={filterBrand} onChange={e => { setFilterBrand(e.target.value); setCurrentPage(1) }}>
              <option value="">All Brands</option>
              {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setCurrentPage(1) }}>
              <option value="">All Status</option>
              <option value="in-stock">In Stock</option>
              <option value="low-stock">Low Stock</option>
              <option value="out-of-stock">Out of Stock</option>
            </select>
            <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="name-asc">Name A→Z</option>
              <option value="name-desc">Name Z→A</option>
              <option value="stock-asc">Stock Low→High</option>
              <option value="stock-desc">Stock High→Low</option>
              <option value="price-asc">Price Low→High</option>
              <option value="price-desc">Price High→Low</option>
            </select>
          </div>

          {/* Bulk Actions */}
          {selectedIds.length > 0 && (
            <div className="kgn-bulk-actions-bar">
              <span>{selectedIds.length} product(s) selected</span>
              <button className="kgn-bulk-btn danger" onClick={handleBulkDelete}>
                <Trash2 size={12} /> Delete Selected
              </button>
              <button className="kgn-bulk-btn" onClick={() => setSelectedIds([])}>
                <X size={12} /> Clear
              </button>
            </div>
          )}

          {/* Products Table */}
          <div className="kgn-card kgn-users-table-card">
            {paginated.length === 0 ? (
              <div style={{ padding: '60px', textAlign: 'center', color: '#64748b' }}>
                <Package size={48} style={{ color: '#cbd5e1', marginBottom: '16px' }} />
                <h4 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '4px', color: '#475569' }}>No products found</h4>
                <p style={{ fontSize: '13px' }}>Try adjusting your filters or add a new product.</p>
              </div>
            ) : (
              <>
                <table className="kgn-data-table">
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }}>
                        <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} />
                      </th>
                      <th>Product</th>
                      <th>SKU</th>
                      <th>Category</th>
                      <th>Brand</th>
                      <th>Selling Price</th>
                      <th>Cost Price</th>
                      <th>Stock</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginated.map(p => (
                      <tr key={p.id}>
                        <td>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(p.id)}
                            onChange={() => toggleSelect(p.id)}
                          />
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            {p.imageUrl ? (
                              <img
                                src={p.imageUrl}
                                alt={p.name}
                                style={{ width: '36px', height: '36px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #e2e8f0' }}
                              />
                            ) : (
                              <div style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Package size={16} style={{ color: '#2563eb' }} />
                              </div>
                            )}
                            <div>
                              <strong style={{ fontSize: '14px', color: '#0f172a', display: 'block' }}>{p.name}</strong>
                              <span style={{ fontSize: '11px', color: '#64748b' }}>{p.unit}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#475569', backgroundColor: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>
                            {p.sku}
                          </span>
                        </td>
                        <td><span className="kgn-badge kgn-badge-info">{p.category.name}</span></td>
                        <td><span style={{ fontSize: '13px', fontWeight: '600' }}>{p.brand.name}</span></td>
                        <td><strong style={{ color: '#2563eb' }}>₹{p.price.toFixed(2)}</strong></td>
                        <td>
                          <span style={{ fontSize: '13px', color: '#475569' }}>
                            {p.costPrice ? `₹${p.costPrice.toFixed(2)}` : '—'}
                          </span>
                        </td>
                        <td>
                          <span style={{ fontSize: '14px', fontWeight: '700', color: p.totalStock <= 0 ? '#ef4444' : p.totalStock <= p.minStock ? '#f59e0b' : '#10b981' }}>
                            {p.totalStock}
                          </span>
                        </td>
                        <td>{getStockBadge(p.stockStatus)}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <a
                              href={`/dashboard/products/${p.id}`}
                              style={{ padding: '6px', borderRadius: '6px', border: '1px solid #e2e8f0', background: 'white', cursor: 'pointer', display: 'flex', color: '#475569' }}
                              title="View Details"
                            >
                              <Eye size={14} />
                            </a>
                            <button
                              style={{ padding: '6px', borderRadius: '6px', border: '1px solid #e2e8f0', background: 'white', cursor: 'pointer', display: 'flex', color: '#475569' }}
                              onClick={() => { setEditProduct(p); setShowModal(true) }}
                              title="Edit"
                            >
                              <Edit size={14} />
                            </button>
                            <button
                              style={{ padding: '6px', borderRadius: '6px', border: '1px solid #fee2e2', background: 'white', cursor: 'pointer', display: 'flex', color: '#ef4444' }}
                              onClick={() => setShowConfirm(p.id)}
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Pagination */}
                <div className="kgn-pagination">
                  <span className="kgn-pagination-info">
                    Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} of {filtered.length} products
                  </span>
                  <div className="kgn-pagination-controls">
                    <button className="kgn-page-btn" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>
                      <ChevronLeft size={14} />
                    </button>
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let page = i + 1
                      if (totalPages > 5) {
                        if (currentPage > 3) page = currentPage - 2 + i
                        if (currentPage > totalPages - 2) page = totalPages - 4 + i
                      }
                      if (page < 1 || page > totalPages) return null
                      return (
                        <button
                          key={page}
                          className={`kgn-page-btn ${currentPage === page ? 'active' : ''}`}
                          onClick={() => setCurrentPage(page)}
                        >
                          {page}
                        </button>
                      )
                    })}
                    <button className="kgn-page-btn" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      ) : (
        /* Recycle Bin */
        <div className="kgn-card kgn-users-table-card">
          {deletedProducts.length === 0 ? (
            <div style={{ padding: '60px', textAlign: 'center', color: '#64748b' }}>
              <Trash2 size={48} style={{ color: '#cbd5e1', marginBottom: '16px' }} />
              <h4 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '4px', color: '#475569' }}>Recycle bin is empty</h4>
              <p style={{ fontSize: '13px' }}>Deleted products will appear here and can be restored.</p>
            </div>
          ) : (
            <table className="kgn-data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Deleted On</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {deletedProducts.map(p => (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong></td>
                    <td><span style={{ fontFamily: 'monospace', fontSize: '12px' }}>{p.sku}</span></td>
                    <td><span className="kgn-badge kgn-badge-info">{p.category.name}</span></td>
                    <td><span style={{ fontSize: '12px', color: '#64748b' }}>{new Date(p.deletedAt).toLocaleDateString()}</span></td>
                    <td>
                      <button className="kgn-btn kgn-btn-white" onClick={() => handleRestore(p.id)} style={{ fontSize: '12px', padding: '6px 12px' }}>
                        <RotateCcw size={12} /> Restore
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <ProductFormModal
          isOpen={showModal}
          onClose={() => { setShowModal(false); setEditProduct(null) }}
          mode={editProduct ? 'edit' : 'add'}
          product={editProduct}
          categories={categories}
          brands={brands}
          warehouses={warehouses}
          suppliers={suppliers}
        />
      )}
    </div>
  )
}
