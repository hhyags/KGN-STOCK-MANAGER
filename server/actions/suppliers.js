'use server';

import prisma from '../../lib/prisma';
import { getSessionUser, hasAccess } from '../../lib/auth';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const supplierSchema = z.object({
  name: z.string().min(2, { message: 'Supplier Name must be at least 2 characters.' }),
  contactPerson: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email({ message: 'Invalid email address.' }).optional().or(z.literal('')),
  address: z.string().optional(),
  gstNumber: z.string().optional(),
  rating: z.number().min(1).max(5),
});

/**
 * Register a new supplier profile.
 */
export async function createSupplierAction(prevState, formData) {
  const user = await getSessionUser();
  if (!user || !hasAccess(user.role, ['Owner', 'Admin', 'Accountant'])) {
    return { success: false, error: 'Unauthorized. Only Owner, Admin, or Accountants can register suppliers.' };
  }

  const name = formData.get('name');
  const contactPerson = formData.get('contactPerson');
  const phone = formData.get('phone');
  const email = formData.get('email');
  const address = formData.get('address');
  const gstNumber = formData.get('gstNumber');
  const rating = parseFloat(formData.get('rating')) || 5.0;

  const validation = supplierSchema.safeParse({
    name,
    contactPerson,
    phone,
    email,
    address,
    gstNumber,
    rating,
  });

  if (!validation.success) {
    return { success: false, error: validation.error.issues[0].message };
  }

  try {
    const newSupplier = await prisma.supplier.create({
      data: {
        ...validation.data,
        outstandingBalance: 0,
        createdBy: user.id,
      },
    });

    // Log action
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: 'CREATE_SUPPLIER',
        details: `Registered supplier profile: ${name}`,
      },
    });

    revalidatePath('/dashboard/suppliers');
    return { success: true, message: `Supplier ${name} successfully registered!` };
  } catch (err) {
    return { success: false, error: err.message || 'Failed to create supplier profile.' };
  }
}
