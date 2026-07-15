'use server';

import prisma from '../../lib/prisma';
import { getSessionUser, hasAccess } from '../../lib/auth';
import { revalidatePath } from 'next/cache';
import { generateGeminiResponse } from '../../lib/gemini';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Safely parse a float from formData, returning fallback if invalid.
 */
function parseFloatSafe(value, fallback = 0) {
  if (value === null || value === undefined || value === '') return fallback;
  const parsed = parseFloat(value);
  return isNaN(parsed) ? fallback : parsed;
}

/**
 * Safely parse an int from formData, returning fallback if invalid.
 */
function parseIntSafe(value, fallback = 0) {
  if (value === null || value === undefined || value === '') return fallback;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? fallback : parsed;
}

/**
 * Trim a string value from formData. Returns null for empty strings.
 */
function trimOrNull(value) {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : null;
}

// ---------------------------------------------------------------------------
// 1. createProductAction
// ---------------------------------------------------------------------------

/**
 * Creates a new product with optional initial inventory, notifications,
 * and a full audit trail — all wrapped in a Prisma transaction.
 *
 * RBAC: Owner, Admin, Warehouse
 */
export async function createProductAction(prevState, formData) {
  try {
    // ---- Auth & RBAC ----
    const user = await getSessionUser();
    if (!user) {
      return { success: false, error: 'Authentication required. Please log in.' };
    }
    if (!hasAccess(user.role, ['Owner', 'Admin', 'Warehouse'])) {
      return { success: false, error: 'Access denied. Insufficient permissions to create products.' };
    }

    // ---- Extract fields ----
    const name = trimOrNull(formData.get('name'));
    const description = trimOrNull(formData.get('description'));
    const sku = trimOrNull(formData.get('sku'));
    const barcode = trimOrNull(formData.get('barcode'));
    const qrCode = trimOrNull(formData.get('qrCode'));
    const hsnCode = trimOrNull(formData.get('hsnCode'));
    const price = parseFloatSafe(formData.get('price'), 0);
    const retailPrice = parseFloatSafe(formData.get('retailPrice'), null);
    const costPrice = parseFloatSafe(formData.get('costPrice'), null);
    const taxRate = parseFloatSafe(formData.get('taxRate'), 18.0);
    const discount = parseFloatSafe(formData.get('discount'), 0);
    const unit = trimOrNull(formData.get('unit')) || 'Piece';
    const status = trimOrNull(formData.get('status')) || 'Active';
    const minStock = parseFloatSafe(formData.get('minStock'), 10);
    const maxStock = parseFloatSafe(formData.get('maxStock'), 1000);
    const reorderLevel = parseFloatSafe(formData.get('reorderLevel'), 20);
    const shelfLife = trimOrNull(formData.get('shelfLife'));
    const imageUrl = trimOrNull(formData.get('imageUrl'));
    const categoryId = trimOrNull(formData.get('categoryId'));
    const brandId = trimOrNull(formData.get('brandId'));
    const supplierId = trimOrNull(formData.get('supplierId'));
    const warehouseId = trimOrNull(formData.get('warehouseId'));
    const initialStock = parseFloatSafe(formData.get('initialStock'), 0);
    const rackLocation = trimOrNull(formData.get('rackLocation'));
    const batchNumber = trimOrNull(formData.get('batchNumber'));
    const expiryDateStr = trimOrNull(formData.get('expiryDate'));
    const manufacturingDateStr = trimOrNull(formData.get('manufacturingDate'));

    const expiryDate = expiryDateStr ? new Date(expiryDateStr) : null;
    const manufacturingDate = manufacturingDateStr ? new Date(manufacturingDateStr) : null;

    // ---- Validation ----
    if (!name || name.length < 2) {
      return { success: false, error: 'Product name is required and must be at least 2 characters.' };
    }
    if (!sku || sku.length < 2) {
      return { success: false, error: 'SKU is required and must be at least 2 characters.' };
    }
    if (price <= 0) {
      return { success: false, error: 'Selling price must be greater than 0.' };
    }
    if (!categoryId) {
      return { success: false, error: 'Category is required.' };
    }
    if (!brandId) {
      return { success: false, error: 'Brand is required.' };
    }

    // SKU uniqueness check
    const existingSku = await prisma.product.findFirst({
      where: { sku, deletedAt: null },
    });
    if (existingSku) {
      return { success: false, error: `SKU "${sku}" is already in use. Please choose a unique SKU.` };
    }

    // Cost vs price warning (allowed, but log it)
    if (costPrice !== null && costPrice > price) {
      console.warn(
        `[PRODUCT WARNING] Cost price (${costPrice}) exceeds selling price (${price}) for product "${name}" (SKU: ${sku}). Created by user ${user.id}.`
      );
    }

    // ---- Transaction ----
    const result = await prisma.$transaction(async (tx) => {
      // (a) Create the Product record
      const product = await tx.product.create({
        data: {
          name,
          description,
          sku,
          barcode,
          qrCode,
          hsnCode,
          price,
          retailPrice,
          costPrice,
          taxRate,
          discount,
          unit,
          status,
          minStock,
          maxStock,
          reorderLevel,
          shelfLife,
          imageUrl,
          categoryId,
          brandId,
          supplierId,
          createdBy: user.id,
          updatedBy: user.id,
        },
      });

      // (b) If initialStock > 0 and warehouseId provided, create Inventory + StockTransaction
      if (initialStock > 0 && warehouseId) {
        await tx.inventory.create({
          data: {
            productId: product.id,
            warehouseId,
            quantity: initialStock,
            reservedQuantity: 0,
            batchNumber,
            expiryDate,
            rackLocation,
            createdBy: user.id,
            updatedBy: user.id,
          },
        });

        await tx.stockTransaction.create({
          data: {
            productId: product.id,
            warehouseId,
            type: 'INITIAL',
            quantity: initialStock,
            reference: `INIT-${product.sku}`,
            notes: `Initial stock of ${initialStock} ${unit}(s) added during product creation.`,
            createdBy: user.id,
            updatedBy: user.id,
          },
        });
      }

      // (c) Low-stock notification
      if (initialStock < minStock) {
        await tx.notification.create({
          data: {
            type: 'LOW_STOCK',
            title: `Low Stock Alert: ${name}`,
            message: `Product "${name}" (SKU: ${sku}) has stock of ${initialStock} ${unit}(s), which is below the minimum threshold of ${minStock}.`,
            createdBy: user.id,
            updatedBy: user.id,
          },
        });
      }

      // (d) Expiry warning if expiry is within 30 days
      if (expiryDate) {
        const now = new Date();
        const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        if (expiryDate <= thirtyDaysFromNow) {
          await tx.notification.create({
            data: {
              type: 'EXPIRY_WARNING',
              title: `Expiry Warning: ${name}`,
              message: `Product "${name}" (SKU: ${sku}) expires on ${expiryDate.toISOString().split('T')[0]}. Please take action.`,
              createdBy: user.id,
              updatedBy: user.id,
            },
          });
        }
      }

      // (e) Activity log
      await tx.activityLog.create({
        data: {
          userId: user.id,
          action: 'CREATE_PRODUCT',
          details: `Created product "${name}" (SKU: ${sku}) with price ₹${price}${initialStock > 0 ? `, initial stock: ${initialStock} ${unit}(s)` : ''}.`,
          createdBy: user.id,
          updatedBy: user.id,
        },
      });

      return product;
    });

    // ---- Revalidate ----
    revalidatePath('/dashboard/products');
    revalidatePath('/dashboard/inventory');

    return { success: true, message: `Product "${result.name}" created successfully.` };
  } catch (error) {
    console.error('[createProductAction] Error:', error);
    return { success: false, error: error.message || 'An unexpected error occurred while creating the product.' };
  }
}

// ---------------------------------------------------------------------------
// 2. updateProductAction
// ---------------------------------------------------------------------------

/**
 * Updates an existing product with change tracking.
 *
 * RBAC: Owner, Admin, Warehouse
 */
export async function updateProductAction(prevState, formData) {
  try {
    // ---- Auth & RBAC ----
    const user = await getSessionUser();
    if (!user) {
      return { success: false, error: 'Authentication required. Please log in.' };
    }
    if (!hasAccess(user.role, ['Owner', 'Admin', 'Warehouse'])) {
      return { success: false, error: 'Access denied. Insufficient permissions to update products.' };
    }

    // ---- Extract productId ----
    const productId = trimOrNull(formData.get('productId'));
    if (!productId) {
      return { success: false, error: 'Product ID is required for updates.' };
    }

    // ---- Fetch existing product ----
    const existingProduct = await prisma.product.findFirst({
      where: { id: productId, deletedAt: null },
    });
    if (!existingProduct) {
      return { success: false, error: 'Product not found or has been deleted.' };
    }

    // ---- Extract editable fields ----
    const name = trimOrNull(formData.get('name'));
    const description = trimOrNull(formData.get('description'));
    const sku = trimOrNull(formData.get('sku'));
    const barcode = trimOrNull(formData.get('barcode'));
    const qrCode = trimOrNull(formData.get('qrCode'));
    const hsnCode = trimOrNull(formData.get('hsnCode'));
    const price = parseFloatSafe(formData.get('price'), null);
    const retailPrice = parseFloatSafe(formData.get('retailPrice'), null);
    const costPrice = parseFloatSafe(formData.get('costPrice'), null);
    const taxRate = parseFloatSafe(formData.get('taxRate'), null);
    const discount = parseFloatSafe(formData.get('discount'), null);
    const unit = trimOrNull(formData.get('unit'));
    const status = trimOrNull(formData.get('status'));
    const minStock = parseFloatSafe(formData.get('minStock'), null);
    const maxStock = parseFloatSafe(formData.get('maxStock'), null);
    const reorderLevel = parseFloatSafe(formData.get('reorderLevel'), null);
    const shelfLife = trimOrNull(formData.get('shelfLife'));
    const imageUrl = trimOrNull(formData.get('imageUrl'));
    const categoryId = trimOrNull(formData.get('categoryId'));
    const brandId = trimOrNull(formData.get('brandId'));
    const supplierId = trimOrNull(formData.get('supplierId'));

    // ---- Validation ----
    if (name !== null && name.length < 2) {
      return { success: false, error: 'Product name must be at least 2 characters.' };
    }
    if (sku !== null && sku.length < 2) {
      return { success: false, error: 'SKU must be at least 2 characters.' };
    }
    if (price !== null && price <= 0) {
      return { success: false, error: 'Selling price must be greater than 0.' };
    }

    // SKU uniqueness check (only if changing the SKU)
    if (sku && sku !== existingProduct.sku) {
      const duplicateSku = await prisma.product.findFirst({
        where: { sku, deletedAt: null, id: { not: productId } },
      });
      if (duplicateSku) {
        return { success: false, error: `SKU "${sku}" is already in use by another product.` };
      }
    }

    // Build the update data object (only include fields that were submitted)
    const updateData = { updatedBy: user.id };
    const changes = [];

    const fieldMap = {
      name, description, sku, barcode, qrCode, hsnCode,
      price, retailPrice, costPrice, taxRate, discount,
      unit, status, minStock, maxStock, reorderLevel,
      shelfLife, imageUrl, categoryId, brandId, supplierId,
    };

    for (const [key, value] of Object.entries(fieldMap)) {
      if (value !== null && value !== undefined) {
        const oldVal = existingProduct[key];
        if (String(oldVal) !== String(value)) {
          changes.push(`${key}: "${oldVal}" → "${value}"`);
        }
        updateData[key] = value;
      }
    }

    if (changes.length === 0) {
      return { success: true, message: 'No changes detected.' };
    }

    // ---- Transaction ----
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: productId },
        data: updateData,
      });

      await tx.activityLog.create({
        data: {
          userId: user.id,
          action: 'UPDATE_PRODUCT',
          details: `Updated product "${existingProduct.name}" (SKU: ${existingProduct.sku}). Changes: ${changes.join('; ')}.`,
          createdBy: user.id,
          updatedBy: user.id,
        },
      });
    });

    // ---- Revalidate ----
    revalidatePath('/dashboard/products');
    revalidatePath('/dashboard/inventory');

    return { success: true, message: `Product "${name || existingProduct.name}" updated successfully.` };
  } catch (error) {
    console.error('[updateProductAction] Error:', error);
    return { success: false, error: error.message || 'An unexpected error occurred while updating the product.' };
  }
}

// ---------------------------------------------------------------------------
// 3. deleteProductAction (soft delete)
// ---------------------------------------------------------------------------

/**
 * Soft-deletes a product by setting deletedAt.
 *
 * RBAC: Owner, Admin
 */
export async function deleteProductAction(productId) {
  try {
    // ---- Auth & RBAC ----
    const user = await getSessionUser();
    if (!user) {
      return { success: false, error: 'Authentication required. Please log in.' };
    }
    if (!hasAccess(user.role, ['Owner', 'Admin'])) {
      return { success: false, error: 'Access denied. Only Owner and Admin can delete products.' };
    }

    if (!productId) {
      return { success: false, error: 'Product ID is required.' };
    }

    // ---- Fetch product ----
    const product = await prisma.product.findFirst({
      where: { id: productId, deletedAt: null },
    });
    if (!product) {
      return { success: false, error: 'Product not found or already deleted.' };
    }

    // ---- Soft delete + audit log ----
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: productId },
        data: {
          deletedAt: new Date(),
          updatedBy: user.id,
        },
      });

      await tx.activityLog.create({
        data: {
          userId: user.id,
          action: 'DELETE_PRODUCT',
          details: `Soft-deleted product "${product.name}" (SKU: ${product.sku}).`,
          createdBy: user.id,
          updatedBy: user.id,
        },
      });
    });

    // ---- Revalidate ----
    revalidatePath('/dashboard/products');
    revalidatePath('/dashboard/inventory');

    return { success: true, message: `Product "${product.name}" deleted successfully.` };
  } catch (error) {
    console.error('[deleteProductAction] Error:', error);
    return { success: false, error: error.message || 'An unexpected error occurred while deleting the product.' };
  }
}

// ---------------------------------------------------------------------------
// 4. restoreProductAction
// ---------------------------------------------------------------------------

/**
 * Restores a soft-deleted product by clearing deletedAt.
 *
 * RBAC: Owner, Admin
 */
export async function restoreProductAction(productId) {
  try {
    // ---- Auth & RBAC ----
    const user = await getSessionUser();
    if (!user) {
      return { success: false, error: 'Authentication required. Please log in.' };
    }
    if (!hasAccess(user.role, ['Owner', 'Admin'])) {
      return { success: false, error: 'Access denied. Only Owner and Admin can restore products.' };
    }

    if (!productId) {
      return { success: false, error: 'Product ID is required.' };
    }

    // ---- Fetch soft-deleted product ----
    const product = await prisma.product.findFirst({
      where: { id: productId, deletedAt: { not: null } },
    });
    if (!product) {
      return { success: false, error: 'Product not found or is not currently deleted.' };
    }

    // ---- Restore + audit log ----
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: productId },
        data: {
          deletedAt: null,
          updatedBy: user.id,
        },
      });

      await tx.activityLog.create({
        data: {
          userId: user.id,
          action: 'RESTORE_PRODUCT',
          details: `Restored soft-deleted product "${product.name}" (SKU: ${product.sku}).`,
          createdBy: user.id,
          updatedBy: user.id,
        },
      });
    });

    // ---- Revalidate ----
    revalidatePath('/dashboard/products');
    revalidatePath('/dashboard/inventory');

    return { success: true, message: `Product "${product.name}" restored successfully.` };
  } catch (error) {
    console.error('[restoreProductAction] Error:', error);
    return { success: false, error: error.message || 'An unexpected error occurred while restoring the product.' };
  }
}

// ---------------------------------------------------------------------------
// 5. generateSkuAction
// ---------------------------------------------------------------------------

/**
 * Auto-generates a unique SKU from the category and brand names.
 * Format: CAT-BRD-XXXX (e.g. WAT-AQU-3847)
 */
export async function generateSkuAction(categoryId, brandId) {
  try {
    // ---- Auth ----
    const user = await getSessionUser();
    if (!user) {
      return { success: false, error: 'Authentication required. Please log in.' };
    }

    if (!categoryId || !brandId) {
      return { success: false, error: 'Both category and brand are required to generate a SKU.' };
    }

    // ---- Fetch category & brand ----
    const [category, brand] = await Promise.all([
      prisma.category.findUnique({ where: { id: categoryId } }),
      prisma.brand.findUnique({ where: { id: brandId } }),
    ]);

    if (!category) {
      return { success: false, error: 'Category not found.' };
    }
    if (!brand) {
      return { success: false, error: 'Brand not found.' };
    }

    const catPrefix = category.name.replace(/[^A-Za-z0-9]/g, '').substring(0, 3).toUpperCase();
    const brdPrefix = brand.name.replace(/[^A-Za-z0-9]/g, '').substring(0, 3).toUpperCase();

    // ---- Generate unique SKU with retry ----
    let sku = '';
    let isUnique = false;
    let attempts = 0;
    const maxAttempts = 10;

    while (!isUnique && attempts < maxAttempts) {
      const randomDigits = Math.floor(1000 + Math.random() * 9000); // 4-digit number
      sku = `${catPrefix}-${brdPrefix}-${randomDigits}`;

      const existing = await prisma.product.findFirst({
        where: { sku, deletedAt: null },
      });

      if (!existing) {
        isUnique = true;
      }
      attempts++;
    }

    if (!isUnique) {
      return { success: false, error: 'Could not generate a unique SKU after multiple attempts. Please enter one manually.' };
    }

    return { success: true, sku };
  } catch (error) {
    console.error('[generateSkuAction] Error:', error);
    return { success: false, error: error.message || 'An unexpected error occurred while generating SKU.' };
  }
}

// ---------------------------------------------------------------------------
// 6. aiGenerateDescriptionAction
// ---------------------------------------------------------------------------

/**
 * Uses Gemini AI to generate a compelling product description.
 */
export async function aiGenerateDescriptionAction(productName, categoryName, brandName) {
  try {
    // ---- Auth ----
    const user = await getSessionUser();
    if (!user) {
      return { success: false, error: 'Authentication required. Please log in.' };
    }

    if (!productName) {
      return { success: false, error: 'Product name is required to generate a description.' };
    }

    const systemPrompt =
      'You are a product catalog copywriter for KGN Suppliers, a water supply company. Generate a compelling 2-3 sentence product description. Do not include any markdown formatting, just plain text.';

    const userPrompt =
      `Write a product description for: ${productName}${brandName ? ` by ${brandName}` : ''}${categoryName ? ` in the ${categoryName} category` : ''}.`;

    const description = await generateGeminiResponse(systemPrompt, userPrompt);

    if (!description || description.trim().length === 0) {
      return { success: false, error: 'AI returned an empty description. Please try again.' };
    }

    return { success: true, description: description.trim() };
  } catch (error) {
    console.error('[aiGenerateDescriptionAction] Error:', error);
    return { success: false, error: error.message || 'Failed to generate product description with AI.' };
  }
}

// ---------------------------------------------------------------------------
// 7. aiSuggestPriceAction
// ---------------------------------------------------------------------------

/**
 * Uses Gemini AI to suggest an optimal selling price.
 */
export async function aiSuggestPriceAction(productName, costPrice, categoryName) {
  try {
    // ---- Auth ----
    const user = await getSessionUser();
    if (!user) {
      return { success: false, error: 'Authentication required. Please log in.' };
    }

    if (!productName) {
      return { success: false, error: 'Product name is required for price suggestion.' };
    }

    const systemPrompt =
      'You are a pricing analyst for KGN Suppliers, a water supply and distribution company in India. Suggest a selling price based on the product details provided. Return ONLY a valid JSON object like {"suggestedPrice": 25.00, "reasoning": "Brief explanation"}. Do not include any markdown code fences or extra text.';

    const userPrompt =
      `Suggest a selling price for: "${productName}"${categoryName ? ` in the "${categoryName}" category` : ''}${costPrice ? `. The cost price is ₹${costPrice}` : ''}. Consider typical margins for water supply products in India.`;

    const responseText = await generateGeminiResponse(systemPrompt, userPrompt);

    if (!responseText || responseText.trim().length === 0) {
      return { success: false, error: 'AI returned an empty response. Please try again.' };
    }

    // Parse JSON from response (handle potential markdown code fences)
    let suggestion;
    try {
      const jsonStr = responseText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
      suggestion = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error('[aiSuggestPriceAction] JSON parse error:', parseError, 'Raw response:', responseText);
      return { success: false, error: 'AI response could not be parsed. Please try again.' };
    }

    if (!suggestion.suggestedPrice || typeof suggestion.suggestedPrice !== 'number') {
      return { success: false, error: 'AI did not return a valid price suggestion. Please try again.' };
    }

    return { success: true, suggestion };
  } catch (error) {
    console.error('[aiSuggestPriceAction] Error:', error);
    return { success: false, error: error.message || 'Failed to get price suggestion from AI.' };
  }
}

// ---------------------------------------------------------------------------
// 8. aiAnalyzeProductAction
// ---------------------------------------------------------------------------

/**
 * Uses Gemini AI to provide a full product performance analysis
 * including demand prediction, dead stock risk, reorder suggestion,
 * and profit analysis.
 */
export async function aiAnalyzeProductAction(productId) {
  try {
    // ---- Auth ----
    const user = await getSessionUser();
    if (!user) {
      return { success: false, error: 'Authentication required. Please log in.' };
    }

    if (!productId) {
      return { success: false, error: 'Product ID is required for analysis.' };
    }

    // ---- Fetch product with related data ----
    const product = await prisma.product.findFirst({
      where: { id: productId, deletedAt: null },
      include: {
        category: true,
        brand: true,
        inventories: {
          where: { deletedAt: null },
        },
        invoiceItems: {
          where: { deletedAt: null },
          include: {
            invoice: {
              select: { createdAt: true, status: true },
            },
          },
        },
        purchaseItems: {
          where: { deletedAt: null },
          include: {
            purchaseOrder: {
              select: { createdAt: true, status: true },
            },
          },
        },
      },
    });

    if (!product) {
      return { success: false, error: 'Product not found.' };
    }

    // ---- Calculate metrics ----
    const totalSold = product.invoiceItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalPurchased = product.purchaseItems.reduce((sum, item) => sum + item.quantity, 0);
    const currentStock = product.inventories.reduce((sum, inv) => sum + inv.quantity, 0);
    const reservedStock = product.inventories.reduce((sum, inv) => sum + inv.reservedQuantity, 0);

    // Stock velocity (units sold per day over the last 90 days)
    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const recentSales = product.invoiceItems.filter(
      (item) => item.invoice && new Date(item.invoice.createdAt) >= ninetyDaysAgo
    );
    const recentSoldQty = recentSales.reduce((sum, item) => sum + item.quantity, 0);
    const stockVelocity = parseFloat((recentSoldQty / 90).toFixed(2));

    // Revenue and cost
    const totalRevenue = product.invoiceItems.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0
    );
    const totalCost = product.purchaseItems.reduce(
      (sum, item) => sum + item.quantity * item.costPrice,
      0
    );
    const grossProfit = totalRevenue - totalCost;

    // Days of stock remaining
    const daysOfStockRemaining = stockVelocity > 0
      ? Math.round(currentStock / stockVelocity)
      : currentStock > 0 ? 999 : 0;

    // ---- Build AI prompt ----
    const productData = {
      name: product.name,
      sku: product.sku,
      category: product.category?.name || 'Unknown',
      brand: product.brand?.name || 'Unknown',
      sellingPrice: product.price,
      costPrice: product.costPrice,
      currentStock,
      reservedStock,
      minStock: product.minStock,
      maxStock: product.maxStock,
      reorderLevel: product.reorderLevel,
      totalSold,
      totalPurchased,
      stockVelocity: `${stockVelocity} units/day`,
      daysOfStockRemaining,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalCost: Math.round(totalCost * 100) / 100,
      grossProfit: Math.round(grossProfit * 100) / 100,
      recentSalesCount90d: recentSales.length,
      recentSoldQty90d: recentSoldQty,
    };

    const systemPrompt =
      'You are an inventory analyst for KGN Suppliers, a water supply and distribution company. Analyze the provided product data and provide actionable insights. Return ONLY a valid JSON object with these keys: "demandPrediction" (string with forecast), "deadStockRisk" (string "yes" or "no" with brief explanation), "reorderQuantity" (number — suggested units to reorder), "profitAnalysis" (string with margin analysis and recommendations). Do not include any markdown code fences or extra text.';

    const userPrompt =
      `Analyze this product data and provide insights:\n${JSON.stringify(productData, null, 2)}`;

    const responseText = await generateGeminiResponse(systemPrompt, userPrompt);

    if (!responseText || responseText.trim().length === 0) {
      return { success: false, error: 'AI returned an empty analysis. Please try again.' };
    }

    // Parse JSON response
    let analysis;
    try {
      const jsonStr = responseText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
      analysis = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error('[aiAnalyzeProductAction] JSON parse error:', parseError, 'Raw response:', responseText);
      return { success: false, error: 'AI analysis response could not be parsed. Please try again.' };
    }

    // Validate expected keys
    const expectedKeys = ['demandPrediction', 'deadStockRisk', 'reorderQuantity', 'profitAnalysis'];
    const missingKeys = expectedKeys.filter((key) => !(key in analysis));
    if (missingKeys.length > 0) {
      console.warn(`[aiAnalyzeProductAction] Missing keys in AI response: ${missingKeys.join(', ')}`);
    }

    return {
      success: true,
      analysis: {
        ...analysis,
        metrics: productData,
      },
    };
  } catch (error) {
    console.error('[aiAnalyzeProductAction] Error:', error);
    return { success: false, error: error.message || 'Failed to analyze product with AI.' };
  }
}

/**
 * Create a new category.
 */
export async function createCategoryAction(prevState, formData) {
  try {
    const user = await getSessionUser();
    if (!user || !hasAccess(user.role, ['Owner', 'Admin'])) {
      return { success: false, error: 'Unauthorized. Only Owner or Admin can create categories.' };
    }

    const name = trimOrNull(formData.get('name'));
    if (!name || name.length < 2) {
      return { success: false, error: 'Category name must be at least 2 characters.' };
    }

    const existing = await prisma.category.findFirst({
      where: { name },
    });
    if (existing) {
      return { success: false, error: 'A category with this name already exists.' };
    }

    await prisma.category.create({
      data: {
        name,
        createdBy: user.id,
      },
    });

    revalidatePath('/dashboard/categories');
    return { success: true, message: `Category "${name}" successfully created!` };
  } catch (err) {
    return { success: false, error: err.message || 'Failed to create category.' };
  }
}

/**
 * Create a new brand.
 */
export async function createBrandAction(prevState, formData) {
  try {
    const user = await getSessionUser();
    if (!user || !hasAccess(user.role, ['Owner', 'Admin'])) {
      return { success: false, error: 'Unauthorized. Only Owner or Admin can create brands.' };
    }

    const name = trimOrNull(formData.get('name'));
    if (!name || name.length < 2) {
      return { success: false, error: 'Brand name must be at least 2 characters.' };
    }

    const existing = await prisma.brand.findFirst({
      where: { name },
    });
    if (existing) {
      return { success: false, error: 'A brand with this name already exists.' };
    }

    await prisma.brand.create({
      data: {
        name,
        createdBy: user.id,
      },
    });

    revalidatePath('/dashboard/brands');
    return { success: true, message: `Brand "${name}" successfully created!` };
  } catch (err) {
    return { success: false, error: err.message || 'Failed to create brand.' };
  }
}
