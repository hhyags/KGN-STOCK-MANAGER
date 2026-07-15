const assert = require('assert');
const crypto = require('crypto');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derivedKey}`;
}

function verifyPassword(password, storedHash) {
  const [, salt, expectedKey] = storedHash.split(':');
  const actualKey = crypto.scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expectedKey, 'hex');
  return actualKey.length === expectedBuffer.length
    && crypto.timingSafeEqual(actualKey, expectedBuffer);
}

function hasAccess(userRole, requiredRoles) {
  if (!userRole) return false;
  if (userRole === 'Owner') return true;
  return requiredRoles.includes(userRole);
}

function calculateAdjustment(currentQty, adjustQty, type) {
  if (type === 'ADD') return currentQty + adjustQty;
  if (type === 'SUBTRACT') {
    const res = currentQty - adjustQty;
    if (res < 0) throw new Error('Insufficient stock');
    return res;
  }
  if (type === 'SET') return adjustQty;
  return currentQty;
}

function getStockStatus(quantity, minimumStock) {
  if (quantity <= 0) return 'OUT_OF_STOCK';
  if (quantity <= minimumStock) return 'LOW_STOCK';
  return 'IN_STOCK';
}

// ----------------------------------------------
// Run tests
// ----------------------------------------------
try {
  console.log('Running KGN Stock Manager test suites...');

  // Test Case 1: Password Hash matching
  console.log('Test 1: Verifying password hashing... ');
  const hash1 = hashPassword('password123');
  const hash2 = hashPassword('password123');
  assert.notStrictEqual(hash1, hash2, 'Password hashes must use unique salts');
  assert.strictEqual(verifyPassword('password123', hash1), true, 'Correct password must verify');
  assert.strictEqual(verifyPassword('wrong-password', hash1), false, 'Incorrect password must fail');
  assert.notStrictEqual(hash1, 'password123', 'Password hash must not match plain text');
  console.log('  PASSED');

  // Test Case 2: Role checking rules
  console.log('Test 2: Verifying RBAC permission checks... ');
  assert.strictEqual(hasAccess('Owner', ['Sales']), true, 'Owner role must have universal access');
  assert.strictEqual(hasAccess('Warehouse', ['Warehouse', 'Admin']), true, 'Warehouse user should access Warehouse modules');
  assert.strictEqual(hasAccess('Sales', ['Warehouse']), false, 'Sales user should not access Warehouse modules');
  console.log('  PASSED');

  // Test Case 3: Stock Adjustment math
  console.log('Test 3: Verifying inventory adjustment math...');
  assert.strictEqual(calculateAdjustment(50, 10, 'ADD'), 60, '50 + 10 ADD should equal 60');
  assert.strictEqual(calculateAdjustment(50, 10, 'SUBTRACT'), 40, '50 - 10 SUBTRACT should equal 40');
  assert.strictEqual(calculateAdjustment(50, 10, 'SET'), 10, 'SET to 10 should equal 10');
  assert.throws(() => calculateAdjustment(5, 10, 'SUBTRACT'), /Insufficient stock/, 'Subtracting more than available should throw Insufficient stock');
  console.log('  PASSED');

  // Test Case 4: Stock status and reorder thresholds
  console.log('Test 4: Verifying stock status thresholds...');
  assert.strictEqual(getStockStatus(0, 10), 'OUT_OF_STOCK');
  assert.strictEqual(getStockStatus(8, 10), 'LOW_STOCK');
  assert.strictEqual(getStockStatus(25, 10), 'IN_STOCK');
  console.log('  PASSED');

  console.log('\nAll 4 stock-management test suites completed: 100% PASSED');
  process.exit(0);
} catch (err) {
  console.error('\nTest case failed:', err.message);
  process.exit(1);
}
