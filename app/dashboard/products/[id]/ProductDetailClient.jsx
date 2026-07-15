'use client';

import { useState, useCallback } from 'react';
import { aiAnalyzeProductAction } from '../../../../server/actions/products';
import {
  Package,
  Warehouse,
  ShoppingBag,
  TrendingUp,
  History,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  Info,
  DollarSign,
  Briefcase
} from 'lucide-react';

const TABS = [
  { key: 'stock', label: 'Warehouse Stock', icon: Warehouse },
  { key: 'sales', label: 'Sales History', icon: ShoppingBag },
  { key: 'purchases', label: 'Purchase History', icon: TrendingUp },
  { key: 'transactions', label: 'Stock Transactions', icon: History },
  { key: 'ai', label: 'AI Intelligence', icon: Sparkles },
];

export default function ProductDetailClient({ product, summary }) {
  const [activeTab, setActiveTab] = useState('stock');
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);

  const fetchAiAnalysis = useCallback(async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const result = await aiAnalyzeProductAction(product.id);
      if (result?.success && result.analysis) {
        setAiAnalysis(result.analysis);
      } else {
        setAiError(result?.error || 'Failed to generate AI analysis.');
      }
    } catch (err) {
      setAiError('An error occurred during AI analysis compilation.');
    } finally {
      setAiLoading(false);
    }
  }, [product.id]);

  const handleTabChange = (key) => {
    setActiveTab(key);
    if (key === 'ai' && !aiAnalysis && !aiLoading) {
      fetchAiAnalysis();
    }
  };

  return (
    <div className="kgn-product-detail-grid">
      {/* Left: General Card & Summary */}
      <div className="kgn-product-info-sections">
        {/* Main Image & Base Info */}
        <div className="kgn-product-image-gallery">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="kgn-product-main-image"
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '240px',
                borderRadius: '12px',
                backgroundColor: '#f8fafc',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid #e2e8f0',
                color: '#94a3b8',
              }}
            >
              <Package size={48} />
            </div>
          )}

          <div style={{ marginTop: '20px', textAlign: 'left' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '8px' }}>
              Summary Performance
            </h3>
            <div className="kgn-info-grid">
              <div className="kgn-info-item">
                <label>Current Stock</label>
                <span
                  style={{
                    color:
                      summary.totalStock <= 0
                        ? '#ef4444'
                        : summary.totalStock <= product.minStock
                        ? '#f59e0b'
                        : '#10b981',
                    fontSize: '16px',
                    fontWeight: '800',
                  }}
                >
                  {summary.totalStock} {product.unit}(s)
                </span>
              </div>
              <div className="kgn-info-item">
                <label>Status</label>
                <span style={{ fontWeight: '700' }}>{summary.stockStatus}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Pricing Info */}
        <div className="kgn-product-info-card">
          <h4>
            <DollarSign size={16} /> Pricing & Margin
          </h4>
          <div className="kgn-info-grid">
            <div className="kgn-info-item">
              <label>Selling Price</label>
              <span style={{ color: '#2563eb', fontWeight: '800' }}>
                ₹{product.price.toFixed(2)}
              </span>
            </div>
            <div className="kgn-info-item">
              <label>Cost / Purchase Price</label>
              <span>
                {product.costPrice ? `₹${product.costPrice.toFixed(2)}` : '—'}
              </span>
            </div>
            <div className="kgn-info-item">
              <label>MRP / Retail Price</label>
              <span>{product.retailPrice ? `₹${product.retailPrice.toFixed(2)}` : '—'}</span>
            </div>
            <div className="kgn-info-item">
              <label>GST Rate</label>
              <span>{product.taxRate}%</span>
            </div>
          </div>
        </div>

        {/* Supplier Profile */}
        {product.supplier && (
          <div className="kgn-product-info-card">
            <h4>
              <Briefcase size={16} /> Registered Supplier
            </h4>
            <div className="kgn-info-grid">
              <div className="kgn-info-item">
                <label>Supplier Name</label>
                <span style={{ fontWeight: '700' }}>{product.supplier.name}</span>
              </div>
              <div className="kgn-info-item">
                <label>Contact Person</label>
                <span>{product.supplier.contactPerson || '—'}</span>
              </div>
              <div className="kgn-info-item" style={{ gridColumn: 'span 2' }}>
                <label>Phone / Email</label>
                <span style={{ fontSize: '13px' }}>
                  {product.supplier.phone || '—'} · {product.supplier.email || '—'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right: Dynamic Tabs View */}
      <div className="kgn-card" style={{ padding: '0', overflow: 'hidden' }}>
        {/* Tabs Bar */}
        <div className="kgn-product-tabs" style={{ padding: '0 16px' }}>
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                type="button"
                className={`kgn-product-tab ${activeTab === tab.key ? 'active' : ''}`}
                onClick={() => handleTabChange(tab.key)}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div style={{ padding: '24px' }}>
          {/* Tab 1: Warehouse Stock */}
          {activeTab === 'stock' && (
            <div>
              <h4 style={{ fontSize: '15px', fontWeight: '800', marginBottom: '16px' }}>
                Inventory Allocations Across Warehouses
              </h4>
              {product.inventories.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                  No stock allocations recorded for this product.
                </div>
              ) : (
                <table className="kgn-data-table">
                  <thead>
                    <tr>
                      <th>Warehouse</th>
                      <th>Quantity</th>
                      <th>Reserved</th>
                      <th>Rack Location</th>
                      <th>Batch Number</th>
                      <th>Expiry Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {product.inventories.map((inv) => (
                      <tr key={inv.id}>
                        <td>
                          <strong>{inv.warehouse.name}</strong>
                        </td>
                        <td>
                          <span style={{ fontWeight: '700' }}>{inv.quantity}</span>
                        </td>
                        <td>{inv.reservedQuantity}</td>
                        <td>{inv.rackLocation || '—'}</td>
                        <td>
                          <span className="kgn-batch-badge">{inv.batchNumber || '—'}</span>
                        </td>
                        <td>
                          {inv.expiryDate ? (
                            <span
                              style={{
                                color:
                                  new Date(inv.expiryDate) < new Date() ? '#ef4444' : '#0f172a',
                              }}
                            >
                              {new Date(inv.expiryDate).toLocaleDateString()}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Tab 2: Sales History */}
          {activeTab === 'sales' && (
            <div>
              <h4 style={{ fontSize: '15px', fontWeight: '800', marginBottom: '16px' }}>
                Recent Sales Orders
              </h4>
              {product.invoiceItems.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                  No sales orders recorded for this product yet.
                </div>
              ) : (
                <table className="kgn-data-table">
                  <thead>
                    <tr>
                      <th>Invoice Number</th>
                      <th>Quantity</th>
                      <th>Unit Price</th>
                      <th>Total Value</th>
                      <th>Order Type</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {product.invoiceItems.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.invoice.invoiceNumber}</strong>
                        </td>
                        <td>{item.quantity}</td>
                        <td>₹{item.unitPrice.toFixed(2)}</td>
                        <td>
                          <strong>₹{(item.quantity * item.unitPrice).toFixed(2)}</strong>
                        </td>
                        <td>
                          <span className="kgn-badge kgn-badge-info">
                            {item.invoice.orderType}
                          </span>
                        </td>
                        <td>{new Date(item.invoice.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Tab 3: Purchase History */}
          {activeTab === 'purchases' && (
            <div>
              <h4 style={{ fontSize: '15px', fontWeight: '800', marginBottom: '16px' }}>
                Recent Supplier Intake Orders
              </h4>
              {product.purchaseItems.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                  No supplier purchase orders recorded for this product yet.
                </div>
              ) : (
                <table className="kgn-data-table">
                  <thead>
                    <tr>
                      <th>PO ID</th>
                      <th>Supplier</th>
                      <th>Quantity</th>
                      <th>Cost Price</th>
                      <th>Total Cost</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {product.purchaseItems.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <span style={{ fontSize: '12px', fontFamily: 'monospace' }}>
                            {item.purchaseOrderId.substring(0, 8)}...
                          </span>
                        </td>
                        <td>{item.purchaseOrder.supplier.name}</td>
                        <td>{item.quantity}</td>
                        <td>₹{item.costPrice.toFixed(2)}</td>
                        <td>
                          <strong>₹{(item.quantity * item.costPrice).toFixed(2)}</strong>
                        </td>
                        <td>{new Date(item.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Tab 4: Stock Transactions */}
          {activeTab === 'transactions' && (
            <div>
              <h4 style={{ fontSize: '15px', fontWeight: '800', marginBottom: '16px' }}>
                Stock Ledger Movements
              </h4>
              {product.stockTransactions.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                  No ledger transactions recorded.
                </div>
              ) : (
                <table className="kgn-data-table">
                  <thead>
                    <tr>
                      <th>Transaction Type</th>
                      <th>Quantity</th>
                      <th>Reference</th>
                      <th>Notes</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {product.stockTransactions.map((tx) => (
                      <tr key={tx.id}>
                        <td>
                          <span
                            className={`kgn-badge ${
                              tx.type === 'IN' || tx.type === 'INITIAL'
                                ? 'kgn-badge-success'
                                : tx.type === 'OUT'
                                ? 'kgn-badge-danger'
                                : 'kgn-badge-warning'
                            }`}
                          >
                            {tx.type}
                          </span>
                        </td>
                        <td>
                          <strong
                            style={{
                              color:
                                tx.type === 'IN' || tx.type === 'INITIAL'
                                  ? '#10b981'
                                  : '#ef4444',
                            }}
                          >
                            {tx.type === 'IN' || tx.type === 'INITIAL' ? '+' : '-'}
                            {tx.quantity}
                          </strong>
                        </td>
                        <td>{tx.reference || '—'}</td>
                        <td>{tx.notes || '—'}</td>
                        <td>{new Date(tx.createdAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Tab 5: AI Insights */}
          {activeTab === 'ai' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h4 style={{ fontSize: '15px', fontWeight: '800', margin: '0' }}>
                  Gemini 2.5 Flash Business Analytics
                </h4>
                <button
                  onClick={fetchAiAnalysis}
                  disabled={aiLoading}
                  className="kgn-btn kgn-btn-white"
                  style={{ fontSize: '12px', padding: '6px 12px' }}
                >
                  {aiLoading ? (
                    <RefreshCw size={12} className="kgn-spin-loader" />
                  ) : (
                    <RefreshCw size={12} />
                  )}
                  Refresh Analysis
                </button>
              </div>

              {aiLoading && (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <RefreshCw size={32} className="kgn-spin-loader" style={{ color: '#2563eb', marginBottom: '12px' }} />
                  <p style={{ color: '#64748b', fontSize: '13px' }}>Compiling live stock data and running predictions...</p>
                </div>
              )}

              {aiError && (
                <div className="kgn-alert kgn-alert-danger">
                  <AlertTriangle size={18} />
                  <p>{aiError}</p>
                </div>
              )}

              {!aiLoading && !aiError && aiAnalysis && (
                <div className="kgn-ai-analysis-panel" style={{ padding: '0', border: 'none', background: 'none' }}>
                  <div className="kgn-ai-analysis-grid">
                    <div className="kgn-ai-analysis-item">
                      <h5>Demand Forecasting</h5>
                      <p>{aiAnalysis.demandPrediction}</p>
                    </div>

                    <div className="kgn-ai-analysis-item">
                      <h5>Dead Stock Risk</h5>
                      <p
                        style={{
                          color: aiAnalysis.deadStockRisk.toLowerCase().includes('yes')
                            ? '#ef4444'
                            : '#10b981',
                        }}
                      >
                        {aiAnalysis.deadStockRisk}
                      </p>
                    </div>

                    <div className="kgn-ai-analysis-item">
                      <h5>Suggested Reorder Quantity</h5>
                      <p
                        style={{
                          fontSize: '20px',
                          fontWeight: '800',
                          color: '#2563eb',
                          marginTop: '4px',
                        }}
                      >
                        {aiAnalysis.reorderQuantity} {product.unit}(s)
                      </p>
                    </div>

                    <div className="kgn-ai-analysis-item">
                      <h5>Profit Analysis</h5>
                      <p>{aiAnalysis.profitAnalysis}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
