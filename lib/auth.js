import crypto from 'crypto';
import prisma from './prisma';
import { cookies } from 'next/headers';

const LOCKOUT_LIMIT = 5;
const LOCKOUT_DURATION_MINUTES = 5;
const SESSION_EXPIRY_DAYS = 7;
const COOKIE_NAME = 'kgn_session_token';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derivedKey}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash) return false;

  if (storedHash.startsWith('scrypt:')) {
    const [, salt, expectedKey] = storedHash.split(':');
    if (!salt || !expectedKey) return false;
    const actualKey = crypto.scryptSync(password, salt, 64);
    const expectedBuffer = Buffer.from(expectedKey, 'hex');
    return actualKey.length === expectedBuffer.length
      && crypto.timingSafeEqual(actualKey, expectedBuffer);
  }

  // Accept legacy SHA-256 hashes once, then upgrade them after login.
  const legacyHash = crypto.createHash('sha256').update(password).digest('hex');
  const storedBuffer = Buffer.from(storedHash, 'utf8');
  const legacyBuffer = Buffer.from(legacyHash, 'utf8');
  return storedBuffer.length === legacyBuffer.length
    && crypto.timingSafeEqual(storedBuffer, legacyBuffer);
}

/**
 * Validates a user's password and manages account lockout logic.
 * Returns the user object on success, or throws an error.
 */
export async function authenticateUser(email, password, ipAddress = null, userAgent = null) {
  const user = await prisma.user.findFirst({
    where: { email, deletedAt: null },
  });

  if (!user) {
    throw new Error('Invalid email or password.');
  }

  if (user.status === 'Inactive') {
    throw new Error('Your account has been deactivated. Please contact the owner.');
  }

  // Check if account is locked out
  if (user.status === 'Locked' && user.lockoutUntil) {
    const now = new Date();
    if (now < user.lockoutUntil) {
      const minutesLeft = Math.ceil((user.lockoutUntil - now) / 60000);
      throw new Error(`Account is locked due to multiple failed login attempts. Try again in ${minutesLeft} minutes.`);
    } else {
      // Lockout expired, reset status
      await prisma.user.update({
        where: { id: user.id },
        data: { status: 'Active', failedLoginAttempts: 0, lockoutUntil: null },
      });
    }
  }

  if (!verifyPassword(password, user.passwordHash)) {
    // Increment failed attempts
    const newAttempts = user.failedLoginAttempts + 1;
    let updateData = { failedLoginAttempts: newAttempts };

    if (newAttempts >= LOCKOUT_LIMIT) {
      const lockoutTime = new Date();
      lockoutTime.setMinutes(lockoutTime.getMinutes() + LOCKOUT_DURATION_MINUTES);
      updateData.status = 'Locked';
      updateData.lockoutUntil = lockoutTime;
      
      // Log action
      await prisma.activityLog.create({
        data: {
          userId: user.id,
          action: 'AUTH_LOCKOUT',
          details: `Account locked until ${lockoutTime.toISOString()}`,
          ipAddress,
        },
      });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: updateData,
    });

    if (newAttempts >= LOCKOUT_LIMIT) {
      throw new Error(`Too many failed login attempts. Your account has been locked for ${LOCKOUT_DURATION_MINUTES} minutes.`);
    } else {
      throw new Error(`Invalid email or password. Attempt ${newAttempts} of ${LOCKOUT_LIMIT}.`);
    }
  }

  // Success, reset failed attempts
  const upgradedPasswordHash = user.passwordHash?.startsWith('scrypt:')
    ? undefined
    : hashPassword(password);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginAttempts: 0,
      lockoutUntil: null,
      status: 'Active',
      ...(upgradedPasswordHash ? { passwordHash: upgradedPasswordHash } : {}),
    },
  });

  // Create session
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + SESSION_EXPIRY_DAYS);

  const session = await prisma.session.create({
    data: {
      userId: user.id,
      token,
      expiresAt,
      ipAddress,
      userAgent,
    },
  });

  // Log login action
  await prisma.activityLog.create({
    data: {
      userId: user.id,
      action: 'AUTH_LOGIN',
      details: `Successful login from ${userAgent || 'Unknown Device'}`,
      ipAddress,
    },
  });

  // Set HTTP-Only Cookie
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    expires: expiresAt,
    path: '/',
  });

  return user;
}

/**
 * Gets the current authenticated session user.
 */
export async function getSessionUser() {
  const cookieStore = await cookies();
  const tokenCookie = cookieStore.get(COOKIE_NAME);
  if (!tokenCookie || !tokenCookie.value) {
    return null;
  }

  const session = await prisma.session.findUnique({
    where: { token: tokenCookie.value, deletedAt: null },
    include: { user: true },
  });

  if (!session) {
    return null;
  }

  // Check if session has expired
  const now = new Date();
  if (now > session.expiresAt) {
    await prisma.session.update({
      where: { id: session.id },
      data: { deletedAt: now },
    });
    return null;
  }

  // Rotate/extend session if less than 3 days left
  const daysLeft = (session.expiresAt - now) / (24 * 60 * 60 * 1000);
  if (daysLeft < 3) {
    const newExpiresAt = new Date();
    newExpiresAt.setDate(newExpiresAt.getDate() + SESSION_EXPIRY_DAYS);
    await prisma.session.update({
      where: { id: session.id },
      data: { expiresAt: newExpiresAt },
    });
    // Set updated cookie
    cookieStore.set(COOKIE_NAME, session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      expires: newExpiresAt,
      path: '/',
    });
  }

  // Return user without sensitive fields
  const { passwordHash, twoFactorSecret, ...safeUser } = session.user;
  return safeUser;
}

/**
 * Logs out the current session.
 */
export async function logoutUser() {
  const cookieStore = await cookies();
  const tokenCookie = cookieStore.get(COOKIE_NAME);
  if (tokenCookie && tokenCookie.value) {
    // Delete session from DB
    await prisma.session.updateMany({
      where: { token: tokenCookie.value },
      data: { deletedAt: new Date() },
    });
  }
  
  // Clear cookie
  cookieStore.delete(COOKIE_NAME);
}

/**
 * Validates role permission access.
 * Returns true if allowed, otherwise false.
 */
export function hasAccess(userRole, requiredRoles) {
  if (!userRole) return false;
  if (userRole === 'Owner') return true; // Owner has root access to everything
  return requiredRoles.includes(userRole);
}
