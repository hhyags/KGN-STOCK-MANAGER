'use server';

import { authenticateUser, logoutUser } from '../../lib/auth';
import { redirect } from 'next/navigation';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email({ message: 'Invalid email address.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
});

/**
 * Server Action for User Login
 */
export async function loginAction(prevState, formData) {
  const email = formData.get('email');
  const password = formData.get('password');

  // Input validation
  const validation = loginSchema.safeParse({ email, password });
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0].message,
    };
  }

  try {
    // Authenticate and set HTTP-only cookie
    await authenticateUser(email, password, '127.0.0.1', 'NextJS Server Action');
  } catch (err) {
    return {
      success: false,
      error: err.message || 'Authentication failed.',
    };
  }

  // Redirect to dashboard on success
    redirect('/dashboard/inventory');
}

/**
 * Server Action for User Logout
 */
export async function logoutAction() {
  await logoutUser();
  redirect('/login');
}
