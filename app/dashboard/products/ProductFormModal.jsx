'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  X,
  Package,
  DollarSign,
  Warehouse,
  Calendar,
  Truck,
  Sparkles,
  RefreshCw,
  Upload,
  Check,
  AlertTriangle,
  Info,
} from 'lucide-react';
import {
  createProductAction,
  updateProductAction,
  generateSkuAction,
  aiGenerateDescriptionAction,
  aiSuggestPriceAction,
} from '../../../server/actions/products';

const UNIT_OPTIONS = ['Bottle', 'Can', 'Box', 'Carton', 'Piece', 'Kg', 'Litre'];
const STATUS_OPTIONS = ['Active', 'Inactive'];
const GST_RATES = ['0', '5', '12', '18', '28'];

const TABS = [
  { key: 'basic', label: 'Basic Information', icon: Package },
  { key: 'pricing', label: 'Pricing', icon: DollarSign },
  { key: 'inventory', label: 'Inventory', icon: Warehouse },
  { key: 'manufacturing', label: 'Manufacturing', icon: Calendar },
  { key: 'supplier', label: 'Supplier', icon: Truck },
];

const initialFormState = {
  name: '',
  description: '',
  sku: '',
  barcode: '',
  categoryId: '',
  brandId: '',
  unit: 'Piece',
  status: 'Active',
  imageUrl: '',
  costPrice: '',
  sellingPrice: '',
  mrp: '',
  gstRate: '18',
  discount: '',
  stockQuantity: '0',
  minStockLevel: '10',
  maxStockLevel: '1000',
  reorderLevel: '20',
  warehouseId: '',
  rackLocation: '',
  batchNumber: '',
  manufacturingDate: '',
  expiryDate: '',
  supplierId: '',
};

export default function ProductFormModal({
  isOpen,
  onClose,
  mode,
  product,
  categories,
  brands,
  warehouses,
  suppliers,
}) {
  const [activeTab, setActiveTab] = useState('basic');
  const [formData, setFormData] = useState(initialFormState);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message }
  const [aiLoading, setAiLoading] = useState({
    description: false,
    sku: false,
    price: false,
  });
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);
  const modalRef = useRef(null);

  // Pre-fill form in edit mode
  useEffect(() => {
    if (isOpen && mode === 'edit' && product) {
      setFormData({
        name: product.name || '',
        description: product.description || '',
        sku: product.sku || '',
        barcode: product.barcode || '',
        categoryId: product.categoryId ? String(product.categoryId) : '',
        brandId: product.brandId ? String(product.brandId) : '',
        unit: product.unit || 'Piece',
        status: product.status || 'Active',
        imageUrl: product.imageUrl || '',
        costPrice: product.costPrice != null ? String(product.costPrice) : '',
        sellingPrice: product.sellingPrice != null ? String(product.sellingPrice) : '',
        mrp: product.mrp != null ? String(product.mrp) : '',
        gstRate: product.gstRate != null ? String(product.gstRate) : '18',
        discount: product.discount != null ? String(product.discount) : '',
        stockQuantity: product.stockQuantity != null ? String(product.stockQuantity) : '0',
        minStockLevel: product.minStockLevel != null ? String(product.minStockLevel) : '10',
        maxStockLevel: product.maxStockLevel != null ? String(product.maxStockLevel) : '1000',
        reorderLevel: product.reorderLevel != null ? String(product.reorderLevel) : '20',
        warehouseId: product.warehouseId ? String(product.warehouseId) : '',
        rackLocation: product.rackLocation || '',
        batchNumber: product.batchNumber || '',
        manufacturingDate: product.manufacturingDate
          ? new Date(product.manufacturingDate).toISOString().split('T')[0]
          : '',
        expiryDate: product.expiryDate
          ? new Date(product.expiryDate).toISOString().split('T')[0]
          : '',
        supplierId: product.supplierId ? String(product.supplierId) : '',
      });
      setImagePreview(product.imageUrl || null);
    } else if (isOpen && mode === 'add') {
      setFormData(initialFormState);
      setImagePreview(null);
    }
    setActiveTab('basic');
    setFeedback(null);
  }, [isOpen, mode, product]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Close on backdrop click
  const handleBackdropClick = useCallback(
    (e) => {
      if (modalRef.current && !modalRef.current.contains(e.target)) {
        onClose();
      }
    },
    [onClose]
  );

  const handleChange = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setFeedback(null);
  }, []);

  // Image upload handler
  const handleImageUpload = useCallback(
    (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        setFeedback({ type: 'error', message: 'Please select a valid image file.' });
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setFeedback({ type: 'error', message: 'Image must be under 5MB.' });
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target.result;
        setImagePreview(base64);
        handleChange('imageUrl', base64);
      };
      reader.onerror = () => {
        setFeedback({ type: 'error', message: 'Failed to read image file.' });
      };
      reader.readAsDataURL(file);
    },
    [handleChange]
  );

  // AI: Generate Description
  const handleAiDescription = useCallback(async () => {
    if (!formData.name.trim()) {
      setFeedback({ type: 'error', message: 'Enter a product name first to generate a description.' });
      return;
    }
    setAiLoading((prev) => ({ ...prev, description: true }));
    try {
      const result = await aiGenerateDescriptionAction(formData.name, formData.categoryId);
      if (result?.success && result.description) {
        handleChange('description', result.description);
      } else {
        setFeedback({ type: 'error', message: result?.error || 'Failed to generate description.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', message: 'AI description generation failed.' });
    } finally {
      setAiLoading((prev) => ({ ...prev, description: false }));
    }
  }, [formData.name, formData.categoryId, handleChange]);

  // Generate SKU
  const handleGenerateSku = useCallback(async () => {
    setAiLoading((prev) => ({ ...prev, sku: true }));
    try {
      const result = await generateSkuAction(formData.categoryId, formData.brandId);
      if (result?.success && result.sku) {
        handleChange('sku', result.sku);
      } else {
        setFeedback({ type: 'error', message: result?.error || 'Failed to generate SKU.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', message: 'SKU generation failed.' });
    } finally {
      setAiLoading((prev) => ({ ...prev, sku: false }));
    }
  }, [formData.categoryId, formData.brandId, handleChange]);

  // AI: Suggest Price
  const handleAiSuggestPrice = useCallback(async () => {
    if (!formData.name.trim()) {
      setFeedback({ type: 'error', message: 'Enter a product name first to get price suggestions.' });
      return;
    }
    setAiLoading((prev) => ({ ...prev, price: true }));
    try {
      const result = await aiSuggestPriceAction(formData.name, formData.categoryId, formData.costPrice);
      if (result?.success && result.suggestedPrice != null) {
        handleChange('sellingPrice', String(result.suggestedPrice));
        if (result.suggestedMrp != null) {
          handleChange('mrp', String(result.suggestedMrp));
        }
      } else {
        setFeedback({ type: 'error', message: result?.error || 'Failed to suggest price.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', message: 'AI price suggestion failed.' });
    } finally {
      setAiLoading((prev) => ({ ...prev, price: false }));
    }
  }, [formData.name, formData.categoryId, formData.costPrice, handleChange]);

  // Profit margin calculation
  const profitMargin = (() => {
    const cost = parseFloat(formData.costPrice) || 0;
    const selling = parseFloat(formData.sellingPrice) || 0;
    if (selling === 0) return null;
    return ((selling - cost) / selling) * 100;
  })();

  // Shelf life calculation
  const shelfLife = (() => {
    if (!formData.manufacturingDate || !formData.expiryDate) return null;
    const mfg = new Date(formData.manufacturingDate);
    const exp = new Date(formData.expiryDate);
    if (isNaN(mfg.getTime()) || isNaN(exp.getTime()) || exp <= mfg) return null;
    const diffMs = exp - mfg;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays >= 365) {
      const years = Math.floor(diffDays / 365);
      const remainingMonths = Math.floor((diffDays % 365) / 30);
      return remainingMonths > 0 ? `${years} year(s) ${remainingMonths} month(s)` : `${years} year(s)`;
    }
    if (diffDays >= 30) {
      const months = Math.floor(diffDays / 30);
      const remainingDays = diffDays % 30;
      return remainingDays > 0 ? `${months} month(s) ${remainingDays} day(s)` : `${months} month(s)`;
    }
    return `${diffDays} day(s)`;
  })();

  // Expiry warning (< 30 days from now)
  const expiryWarning = (() => {
    if (!formData.expiryDate) return false;
    const exp = new Date(formData.expiryDate);
    if (isNaN(exp.getTime())) return false;
    const now = new Date();
    const diffMs = exp - now;
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    return diffDays < 30;
  })();

  // Selected supplier info
  const selectedSupplier = suppliers?.find((s) => String(s.id) === formData.supplierId) || null;

  // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.name.trim()) {
      setFeedback({ type: 'error', message: 'Product name is required.' });
      setActiveTab('basic');
      return;
    }
    if (!formData.sellingPrice || parseFloat(formData.sellingPrice) <= 0) {
      setFeedback({ type: 'error', message: 'A valid selling price is required.' });
      setActiveTab('pricing');
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const fd = new FormData();
      fd.append('name', formData.name.trim());
      fd.append('description', formData.description.trim());
      fd.append('sku', formData.sku.trim());
      fd.append('barcode', formData.barcode.trim());
      fd.append('categoryId', formData.categoryId);
      fd.append('brandId', formData.brandId);
      fd.append('unit', formData.unit);
      fd.append('status', formData.status);
      fd.append('imageUrl', formData.imageUrl);
      fd.append('costPrice', formData.costPrice);
      fd.append('sellingPrice', formData.sellingPrice);
      fd.append('mrp', formData.mrp);
      fd.append('gstRate', formData.gstRate);
      fd.append('discount', formData.discount);
      fd.append('stockQuantity', formData.stockQuantity);
      fd.append('minStockLevel', formData.minStockLevel);
      fd.append('maxStockLevel', formData.maxStockLevel);
      fd.append('reorderLevel', formData.reorderLevel);
      fd.append('warehouseId', formData.warehouseId);
      fd.append('rackLocation', formData.rackLocation.trim());
      fd.append('batchNumber', formData.batchNumber.trim());
      fd.append('manufacturingDate', formData.manufacturingDate);
      fd.append('expiryDate', formData.expiryDate);
      fd.append('supplierId', formData.supplierId);

      let result;
      if (mode === 'edit' && product?.id) {
        fd.append('id', String(product.id));
        result = await updateProductAction(fd);
      } else {
        result = await createProductAction(fd);
      }

      if (result?.success) {
        setFeedback({ type: 'success', message: result.message || 'Product saved successfully!' });
        setTimeout(() => {
          onClose();
          window.location.reload();
        }, 600);
      } else {
        setFeedback({ type: 'error', message: result?.error || 'Failed to save product.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', message: 'An unexpected error occurred while saving.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="kgn-product-modal-backdrop" onClick={handleBackdropClick}>
      <div className="kgn-product-modal" ref={modalRef}>
        {/* Header */}
        <div className="kgn-product-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Package size={22} />
            <h2>{mode === 'edit' ? 'Edit Product' : 'Add New Product'}</h2>
          </div>
          <button className="kgn-product-modal-close" onClick={onClose} type="button" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="kgn-product-tabs">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                type="button"
                className={`kgn-product-tab ${activeTab === tab.key ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.key)}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit}>
          <div className="kgn-product-modal-body">
            {/* Feedback */}
            {feedback && (
              <div
                className={`kgn-form-feedback ${feedback.type === 'success' ? 'kgn-feedback-success' : 'kgn-feedback-error'}`}
              >
                {feedback.type === 'success' ? <Check size={16} /> : <AlertTriangle size={16} />}
                <span>{feedback.message}</span>
              </div>
            )}

            {/* Tab 1: Basic Information */}
            {activeTab === 'basic' && (
              <div>
                <h3 className="kgn-product-section-title">Basic Information</h3>
                <div className="kgn-form-grid-2">
                  {/* Product Name */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-name">
                      Product Name <span style={{ color: 'var(--danger)' }}>*</span>
                    </label>
                    <input
                      id="prod-name"
                      type="text"
                      placeholder="Enter product name"
                      value={formData.name}
                      onChange={(e) => handleChange('name', e.target.value)}
                      required
                    />
                  </div>

                  {/* SKU */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-sku">SKU</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        id="prod-sku"
                        type="text"
                        placeholder="Product SKU"
                        value={formData.sku}
                        onChange={(e) => handleChange('sku', e.target.value)}
                        style={{ flex: 1 }}
                      />
                      <button
                        type="button"
                        className="kgn-ai-gen-btn"
                        onClick={handleGenerateSku}
                        disabled={aiLoading.sku}
                        title="Generate SKU"
                      >
                        {aiLoading.sku ? <RefreshCw size={14} className="kgn-spin" /> : <RefreshCw size={14} />}
                        Generate
                      </button>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="kgn-form-input" style={{ marginTop: '16px' }}>
                  <label htmlFor="prod-desc">
                    Description
                    <button
                      type="button"
                      className="kgn-ai-gen-btn"
                      onClick={handleAiDescription}
                      disabled={aiLoading.description}
                      style={{ marginLeft: '10px' }}
                    >
                      {aiLoading.description ? (
                        <RefreshCw size={14} className="kgn-spin" />
                      ) : (
                        <Sparkles size={14} />
                      )}
                      Generate with AI
                    </button>
                  </label>
                  <textarea
                    id="prod-desc"
                    rows={3}
                    placeholder="Product description..."
                    value={formData.description}
                    onChange={(e) => handleChange('description', e.target.value)}
                  />
                </div>

                <div className="kgn-form-grid-3" style={{ marginTop: '16px' }}>
                  {/* Barcode */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-barcode">Barcode</label>
                    <input
                      id="prod-barcode"
                      type="text"
                      placeholder="Barcode number"
                      value={formData.barcode}
                      onChange={(e) => handleChange('barcode', e.target.value)}
                    />
                  </div>

                  {/* Category */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-category">Category</label>
                    <select
                      id="prod-category"
                      value={formData.categoryId}
                      onChange={(e) => handleChange('categoryId', e.target.value)}
                    >
                      <option value="">Select Category</option>
                      {categories?.map((cat) => (
                        <option key={cat.id} value={String(cat.id)}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Brand */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-brand">Brand</label>
                    <select
                      id="prod-brand"
                      value={formData.brandId}
                      onChange={(e) => handleChange('brandId', e.target.value)}
                    >
                      <option value="">Select Brand</option>
                      {brands?.map((b) => (
                        <option key={b.id} value={String(b.id)}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Unit */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-unit">Unit</label>
                    <select
                      id="prod-unit"
                      value={formData.unit}
                      onChange={(e) => handleChange('unit', e.target.value)}
                    >
                      {UNIT_OPTIONS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Status */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-status">Status</label>
                    <select
                      id="prod-status"
                      value={formData.status}
                      onChange={(e) => handleChange('status', e.target.value)}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Image Upload */}
                <div className="kgn-form-input" style={{ marginTop: '16px' }}>
                  <label>Product Image</label>
                  <div className="kgn-image-upload-area">
                    {imagePreview ? (
                      <div className="kgn-image-preview">
                        <img src={imagePreview} alt="Product preview" />
                        <button
                          type="button"
                          className="kgn-btn kgn-btn-white"
                          onClick={() => {
                            setImagePreview(null);
                            handleChange('imageUrl', '');
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          style={{ marginTop: '8px', fontSize: '12px' }}
                        >
                          <X size={14} /> Remove
                        </button>
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '8px',
                          cursor: 'pointer',
                        }}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Upload size={32} style={{ opacity: 0.5 }} />
                        <span style={{ fontSize: '13px', opacity: 0.7 }}>
                          Click to upload image (max 5MB)
                        </span>
                      </div>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      style={{ display: 'none' }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Pricing */}
            {activeTab === 'pricing' && (
              <div>
                <h3 className="kgn-product-section-title">
                  Pricing Details
                  <button
                    type="button"
                    className="kgn-ai-gen-btn"
                    onClick={handleAiSuggestPrice}
                    disabled={aiLoading.price}
                    style={{ marginLeft: '12px' }}
                  >
                    {aiLoading.price ? (
                      <RefreshCw size={14} className="kgn-spin" />
                    ) : (
                      <Sparkles size={14} />
                    )}
                    AI Suggest Price
                  </button>
                </h3>

                <div className="kgn-form-grid-3">
                  {/* Cost Price */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-cost">Purchase / Cost Price (₹)</label>
                    <input
                      id="prod-cost"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={formData.costPrice}
                      onChange={(e) => handleChange('costPrice', e.target.value)}
                    />
                  </div>

                  {/* Selling Price */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-selling">
                      Selling Price (₹) <span style={{ color: 'var(--danger)' }}>*</span>
                    </label>
                    <input
                      id="prod-selling"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={formData.sellingPrice}
                      onChange={(e) => handleChange('sellingPrice', e.target.value)}
                      required
                    />
                  </div>

                  {/* MRP */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-mrp">MRP / Retail Price (₹)</label>
                    <input
                      id="prod-mrp"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={formData.mrp}
                      onChange={(e) => handleChange('mrp', e.target.value)}
                    />
                  </div>

                  {/* GST Rate */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-gst">GST Rate</label>
                    <select
                      id="prod-gst"
                      value={formData.gstRate}
                      onChange={(e) => handleChange('gstRate', e.target.value)}
                    >
                      {GST_RATES.map((rate) => (
                        <option key={rate} value={rate}>
                          {rate}%
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Discount */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-discount">Discount (%)</label>
                    <input
                      id="prod-discount"
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      placeholder="0"
                      value={formData.discount}
                      onChange={(e) => handleChange('discount', e.target.value)}
                    />
                  </div>
                </div>

                {/* Profit Margin Display */}
                {profitMargin !== null && (
                  <div
                    className={`kgn-profit-margin-display ${profitMargin < 0 ? 'negative' : ''}`}
                    style={{ marginTop: '20px' }}
                  >
                    <Info size={16} />
                    <span>
                      Profit Margin:{' '}
                      <strong>{profitMargin.toFixed(2)}%</strong>
                      {profitMargin >= 0
                        ? ` (₹${(parseFloat(formData.sellingPrice) - parseFloat(formData.costPrice || 0)).toFixed(2)} profit per unit)`
                        : ` (₹${Math.abs(parseFloat(formData.sellingPrice) - parseFloat(formData.costPrice || 0)).toFixed(2)} loss per unit)`}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Inventory */}
            {activeTab === 'inventory' && (
              <div>
                <h3 className="kgn-product-section-title">Inventory Management</h3>
                <div className="kgn-form-grid-3">
                  {/* Stock Quantity */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-stock">Initial Stock Quantity</label>
                    <input
                      id="prod-stock"
                      type="number"
                      min="0"
                      placeholder="0"
                      value={formData.stockQuantity}
                      onChange={(e) => handleChange('stockQuantity', e.target.value)}
                    />
                  </div>

                  {/* Min Stock */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-min-stock">Minimum Stock Level</label>
                    <input
                      id="prod-min-stock"
                      type="number"
                      min="0"
                      placeholder="10"
                      value={formData.minStockLevel}
                      onChange={(e) => handleChange('minStockLevel', e.target.value)}
                    />
                  </div>

                  {/* Max Stock */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-max-stock">Maximum Stock Level</label>
                    <input
                      id="prod-max-stock"
                      type="number"
                      min="0"
                      placeholder="1000"
                      value={formData.maxStockLevel}
                      onChange={(e) => handleChange('maxStockLevel', e.target.value)}
                    />
                  </div>

                  {/* Reorder Level */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-reorder">Reorder Level</label>
                    <input
                      id="prod-reorder"
                      type="number"
                      min="0"
                      placeholder="20"
                      value={formData.reorderLevel}
                      onChange={(e) => handleChange('reorderLevel', e.target.value)}
                    />
                  </div>

                  {/* Warehouse */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-warehouse">Warehouse</label>
                    <select
                      id="prod-warehouse"
                      value={formData.warehouseId}
                      onChange={(e) => handleChange('warehouseId', e.target.value)}
                    >
                      <option value="">Select Warehouse</option>
                      {warehouses?.map((w) => (
                        <option key={w.id} value={String(w.id)}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Rack Location */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-rack">Rack Location</label>
                    <input
                      id="prod-rack"
                      type="text"
                      placeholder="e.g. A1-R3-S2"
                      value={formData.rackLocation}
                      onChange={(e) => handleChange('rackLocation', e.target.value)}
                    />
                  </div>

                  {/* Batch Number */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-batch">Batch Number</label>
                    <input
                      id="prod-batch"
                      type="text"
                      placeholder="Batch number"
                      value={formData.batchNumber}
                      onChange={(e) => handleChange('batchNumber', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Tab 4: Manufacturing */}
            {activeTab === 'manufacturing' && (
              <div>
                <h3 className="kgn-product-section-title">Manufacturing & Expiry</h3>
                <div className="kgn-form-grid-2">
                  {/* Manufacturing Date */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-mfg">Manufacturing Date</label>
                    <input
                      id="prod-mfg"
                      type="date"
                      value={formData.manufacturingDate}
                      onChange={(e) => handleChange('manufacturingDate', e.target.value)}
                    />
                  </div>

                  {/* Expiry Date */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-expiry">Expiry Date</label>
                    <input
                      id="prod-expiry"
                      type="date"
                      value={formData.expiryDate}
                      onChange={(e) => handleChange('expiryDate', e.target.value)}
                    />
                  </div>
                </div>

                {/* Shelf Life */}
                {shelfLife && (
                  <div
                    className="kgn-profit-margin-display"
                    style={{ marginTop: '20px' }}
                  >
                    <Info size={16} />
                    <span>
                      Shelf Life: <strong>{shelfLife}</strong>
                    </span>
                  </div>
                )}

                {/* Expiry Warning */}
                {expiryWarning && (
                  <div
                    className="kgn-profit-margin-display negative"
                    style={{ marginTop: '12px' }}
                  >
                    <AlertTriangle size={16} />
                    <span>
                      <strong>Warning:</strong> This product expires within 30 days!
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Tab 5: Supplier */}
            {activeTab === 'supplier' && (
              <div>
                <h3 className="kgn-product-section-title">Supplier Information</h3>
                <div className="kgn-form-grid-3">
                  {/* Supplier Select */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-supplier">Supplier</label>
                    <select
                      id="prod-supplier"
                      value={formData.supplierId}
                      onChange={(e) => handleChange('supplierId', e.target.value)}
                    >
                      <option value="">Select Supplier</option>
                      {suppliers?.map((s) => (
                        <option key={s.id} value={String(s.id)}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Contact Person */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-supplier-contact">Contact Person</label>
                    <input
                      id="prod-supplier-contact"
                      type="text"
                      readOnly
                      value={selectedSupplier?.contactPerson || ''}
                      placeholder="Auto-filled from supplier"
                      style={{ backgroundColor: 'var(--bg-secondary, #f5f5f5)' }}
                    />
                  </div>

                  {/* Phone */}
                  <div className="kgn-form-input">
                    <label htmlFor="prod-supplier-phone">Phone</label>
                    <input
                      id="prod-supplier-phone"
                      type="text"
                      readOnly
                      value={selectedSupplier?.phone || ''}
                      placeholder="Auto-filled from supplier"
                      style={{ backgroundColor: 'var(--bg-secondary, #f5f5f5)' }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="kgn-product-modal-footer">
            <button
              type="button"
              className="kgn-btn kgn-btn-white"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="kgn-btn kgn-btn-success"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <RefreshCw size={16} className="kgn-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Check size={16} />
                  {mode === 'edit' ? 'Update Product' : 'Add Product'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
