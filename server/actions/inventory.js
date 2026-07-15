'use server';

import prisma from '../../lib/prisma';
import { getSessionUser, hasAccess } from '../../lib/auth';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

// Schema for manual stock adjustment
const adjustSchema = z.object({
  productId: z.string().min(1, { message: 'Product is required.' }),
  warehouseId: z.string().min(1, { message: 'Warehouse is required.' }),
  adjustmentQuantity: z.number({ invalid_type_error: 'Quantity must be a number.' }),
  type: z.enum(['ADD', 'SUBTRACT', 'SET']),
  reason: z.string().min(1, { message: 'Reason for adjustment is required.' }),
});

// Schema for stock transfers
const transferSchema = z.object({
  productId: z.string().min(1, { message: 'Product is required.' }),
  fromWarehouseId: z.string().min(1, { message: 'Source warehouse is required.' }),
  toWarehouseId: z.string().min(1, { message: 'Destination warehouse is required.' }),
  quantity: z.number().positive({ message: 'Quantity must be a positive number.' }),
});

/**
 * Adjust stock level for a product in a warehouse.
 */
export async function adjustStockAction(prevState, formData) {
  const user = await getSessionUser();
  if (!user || !hasAccess(user.role, ['Owner', 'Admin', 'Warehouse'])) {
    return { success: false, error: 'Unauthorized. Only Owner, Admin, or Warehouse Managers can adjust stock.' };
  }

  const productId = formData.get('productId');
  const warehouseId = formData.get('warehouseId');
  const adjustmentQuantity = parseFloat(formData.get('quantity'));
  const type = formData.get('type'); // ADD, SUBTRACT, SET
  const reason = formData.get('reason');

  const validation = adjustSchema.safeParse({ productId, warehouseId, adjustmentQuantity, type, reason });
  if (!validation.success) {
    return { success: false, error: validation.error.issues[0].message };
  }

  try {
    // 1. Find existing inventory entry or create one
    const inventory = await prisma.inventory.findFirst({
      where: { productId, warehouseId, deletedAt: null },
    });

    let currentQty = inventory ? inventory.quantity : 0;
    let newQty = currentQty;

    if (type === 'ADD') {
      newQty = currentQty + adjustmentQuantity;
    } else if (type === 'SUBTRACT') {
      newQty = currentQty - adjustmentQuantity;
      if (newQty < 0) {
        return { success: false, error: `Insufficient stock. Current stock is ${currentQty}.` };
      }
    } else if (type === 'SET') {
      newQty = adjustmentQuantity;
      if (newQty < 0) {
        return { success: false, error: 'Stock quantity cannot be negative.' };
      }
    }

    await prisma.$transaction(async (tx) => {
      if (inventory) {
        await tx.inventory.update({
          where: { id: inventory.id },
          data: { quantity: newQty, updatedBy: user.id },
        });
      } else {
        await tx.inventory.create({
          data: {
            productId,
            warehouseId,
            quantity: newQty,
            batchNumber: 'MANUAL-' + new Date().getFullYear(),
            createdBy: user.id,
          },
        });
      }
      await tx.stockTransaction.create({
        data: {
          productId,
          warehouseId,
          type: 'ADJUSTMENT',
          quantity: newQty - currentQty,
          reference: type,
          notes: reason,
          createdBy: user.id,
        },
      });
      await tx.activityLog.create({
        data: {
          userId: user.id,
          action: 'INVENTORY_ADJUST',
          details: `Adjusted SKU ${productId} in ${warehouseId}: ${type} ${adjustmentQuantity}. New Qty: ${newQty}. Reason: ${reason}`,
        },
      });
    });

    revalidatePath('/dashboard/inventory');
    return { success: true, message: 'Stock level adjusted successfully!' };
  } catch (err) {
    return { success: false, error: err.message || 'Failed to adjust stock.' };
  }
}

/**
 * Transfer stock from one warehouse to another.
 */
export async function transferStockAction(prevState, formData) {
  const user = await getSessionUser();
  if (!user || !hasAccess(user.role, ['Owner', 'Admin', 'Warehouse'])) {
    return { success: false, error: 'Unauthorized. Only Owner, Admin, or Warehouse Managers can transfer stock.' };
  }

  const productId = formData.get('productId');
  const fromWarehouseId = formData.get('fromWarehouseId');
  const toWarehouseId = formData.get('toWarehouseId');
  const quantity = parseFloat(formData.get('quantity'));

  const validation = transferSchema.safeParse({ productId, fromWarehouseId, toWarehouseId, quantity });
  if (!validation.success) {
    return { success: false, error: validation.error.issues[0].message };
  }

  if (fromWarehouseId === toWarehouseId) {
    return { success: false, error: 'Source and destination warehouses cannot be the same.' };
  }

  try {
    // 1. Check source inventory
    const sourceInventory = await prisma.inventory.findFirst({
      where: { productId, warehouseId: fromWarehouseId, deletedAt: null },
    });

    if (!sourceInventory || sourceInventory.quantity < quantity) {
      const avail = sourceInventory ? sourceInventory.quantity : 0;
      return { success: false, error: `Insufficient stock in source warehouse. Available: ${avail}.` };
    }

    // 2. Perform transaction to deduct source and add to destination
    await prisma.$transaction(async (tx) => {
      // Create transfer log
      await tx.warehouseTransfer.create({
        data: {
          productId,
          fromWarehouseId,
          toWarehouseId,
          quantity,
          status: 'COMPLETED',
          createdBy: user.id,
        },
      });

      // Deduct from source
      await tx.inventory.update({
        where: { id: sourceInventory.id },
        data: {
          quantity: sourceInventory.quantity - quantity,
          updatedBy: user.id,
        },
      });

      // Add to destination
      const destInventory = await tx.inventory.findFirst({
        where: { productId, warehouseId: toWarehouseId, deletedAt: null },
      });

      if (destInventory) {
        await tx.inventory.update({
          where: { id: destInventory.id },
          data: {
            quantity: destInventory.quantity + quantity,
            updatedBy: user.id,
          },
        });
      } else {
        await tx.inventory.create({
          data: {
            productId,
            warehouseId: toWarehouseId,
            quantity,
            batchNumber: sourceInventory.batchNumber || 'TRANSFER',
            expiryDate: sourceInventory.expiryDate,
            rackLocation: 'TRANSFERRED',
            createdBy: user.id,
          },
        });
      }
      await tx.stockTransaction.createMany({
        data: [
          { productId, warehouseId: fromWarehouseId, type: 'TRANSFER', quantity: -quantity, reference: toWarehouseId, notes: 'Warehouse transfer out', createdBy: user.id },
          { productId, warehouseId: toWarehouseId, type: 'TRANSFER', quantity, reference: fromWarehouseId, notes: 'Warehouse transfer in', createdBy: user.id },
        ],
      });
      await tx.activityLog.create({
        data: {
          userId: user.id,
          action: 'INVENTORY_TRANSFER',
          details: `Transferred ${quantity} units of product ${productId} from ${fromWarehouseId} to ${toWarehouseId}`,
        },
      });
    });

    revalidatePath('/dashboard/inventory');
    return { success: true, message: 'Stock transfer completed successfully!' };
  } catch (err) {
    return { success: false, error: err.message || 'Failed to execute stock transfer.' };
  }
}
