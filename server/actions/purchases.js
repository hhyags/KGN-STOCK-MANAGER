'use server';

import prisma from '../../lib/prisma';
import { getSessionUser, hasAccess } from '../../lib/auth';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const purchaseSchema = z.object({
  supplierId: z.string().min(1, { message: 'Supplier is required.' }),
  productId: z.string().min(1, { message: 'Product is required.' }),
  quantity: z.number().positive({ message: 'Quantity must be a positive number.' }),
  costPrice: z.number().positive({ message: 'Cost price must be positive.' }),
  paidAmount: z.number().nonnegative(),
  status: z.enum(['DRAFT', 'ORDERED', 'RECEIVED']),
});

/**
 * Log a new purchase order.
 */
export async function createPurchaseOrderAction(prevState, formData) {
  const user = await getSessionUser();
  if (!user || !hasAccess(user.role, ['Owner', 'Admin', 'Accountant'])) {
    return { success: false, error: 'Unauthorized. Only Owner, Admin, or Accountants can register purchases.' };
  }

  const supplierId = formData.get('supplierId');
  const productId = formData.get('productId');
  const quantity = parseFloat(formData.get('quantity')) || 0;
  const costPrice = parseFloat(formData.get('costPrice')) || 0;
  const paidAmount = parseFloat(formData.get('paidAmount')) || 0;
  const status = formData.get('status') || 'DRAFT';

  const validation = purchaseSchema.safeParse({
    supplierId,
    productId,
    quantity,
    costPrice,
    paidAmount,
    status,
  });

  if (!validation.success) {
    return { success: false, error: validation.error.issues[0].message };
  }

  try {
    const totalAmount = quantity * costPrice;
    if (paidAmount > totalAmount) {
      return { success: false, error: 'Paid amount cannot exceed the purchase total.' };
    }
    const unpaidAmount = totalAmount - paidAmount;
    let paymentStatus = 'UNPAID';
    if (paidAmount >= totalAmount) {
      paymentStatus = 'PAID';
    } else if (paidAmount > 0) {
      paymentStatus = 'PARTIAL';
    }

    await prisma.$transaction(async (tx) => {
      // 1. Create Purchase Order
      const po = await tx.purchaseOrder.create({
        data: {
          supplierId,
          status,
          totalAmount,
          paidAmount,
          paymentStatus,
          createdBy: user.id,
          items: {
            create: [
              {
                productId,
                quantity,
                costPrice,
                batchNumber: 'BATCH-PO-' + new Date().getFullYear(),
                expiryDate: new Date(new Date().setMonth(new Date().getMonth() + 6)),
              },
            ],
          },
        },
      });

      // 2. Update Supplier Outstanding balance (payables)
      if (unpaidAmount > 0) {
        const supplier = await tx.supplier.findUnique({
          where: { id: supplierId },
        });
        if (supplier) {
          await tx.supplier.update({
            where: { id: supplierId },
            data: {
              outstandingBalance: supplier.outstandingBalance + unpaidAmount,
            },
          });
        }
      }

      // 3. If RECEIVED, automatically restock Main Warehouse
      if (status === 'RECEIVED') {
        const mainWarehouse = await tx.warehouse.findFirst({
          where: { name: 'Main Warehouse', deletedAt: null },
        });

        if (mainWarehouse) {
          const inventory = await tx.inventory.findFirst({
            where: { productId, warehouseId: mainWarehouse.id, deletedAt: null },
          });

          if (inventory) {
            await tx.inventory.update({
              where: { id: inventory.id },
              data: {
                quantity: inventory.quantity + quantity,
              },
            });
          } else {
            await tx.inventory.create({
              data: {
                productId,
                warehouseId: mainWarehouse.id,
                quantity,
                batchNumber: 'BATCH-PO-' + new Date().getFullYear(),
                expiryDate: new Date(new Date().setMonth(new Date().getMonth() + 6)),
                rackLocation: 'RACK-W1-INCOMING',
                createdBy: user.id,
              },
            });
          }
          await tx.stockTransaction.create({
            data: {
              productId,
              warehouseId: mainWarehouse.id,
              type: 'IN',
              quantity,
              reference: po.id,
              notes: 'Stock received from purchase order',
              createdBy: user.id,
            },
          });
        } else {
          throw new Error('Main Warehouse is not configured.');
        }
      }

      // 4. Record Payment outward log
      if (paidAmount > 0) {
        await tx.payment.create({
          data: {
            amount: paidAmount,
            type: 'BANK',
            direction: 'OUT',
            reference: po.id,
            notes: `Purchase order payment to supplier. PO: ${po.id}`,
            createdBy: user.id,
          },
        });
      }

      // Audit Log
      await tx.activityLog.create({
        data: {
          userId: user.id,
          action: 'CREATE_PURCHASE_ORDER',
          details: `Registered PO from supplier. Total: ${totalAmount}. Status: ${status}`,
        },
      });
    });

    revalidatePath('/dashboard/purchases');
    return { success: true, message: 'Purchase Order registered successfully!' };
  } catch (err) {
    return { success: false, error: err.message || 'Failed to create purchase order.' };
  }
}
