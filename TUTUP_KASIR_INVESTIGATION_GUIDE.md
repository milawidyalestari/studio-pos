# 🔍 Tutup Kasir Balance Gap - Investigation & Analysis Guide

**Issue:** Transaction balance mismatch ketika tutup kasir  
**Priority:** 🔴 High  
**Status:** 🔄 Pending Investigation  
**Date Created:** March 11, 2026

---

## 📌 Problem Statement

Ketika kasir menutup shift, ada **gap yang besar** antara:
- **Expected Cash**: Calculated saat shift dibuka + transaksi yg masuk
- **Actual Cash**: Kas fisik yang dihitung saat close shift

**Gap ini terjadi meskipun:**
✅ Semua transaksi dalam shift yang sama  
✅ Waktu pembelian overlap dengan waktu shift  
✅ Sistem sudah mencatat transaksi  

### Symptoms
- Difference bisa 100rb, 500rb, bahkan 1juta+
- Tidak selalu di pihak kasir (sometimes kasir: +, sometimes --)
- Happens randomly, tidak pola konsisten

---

## 🔧 Root Cause Investigation

### Step 1: Gather Diagnostic Data

**Get recent shifts dengan gap besar:**
```sql
SELECT 
  id,
  user_name,
  DATE(start_time) as shift_date,
  start_time,
  end_time,
  starting_cash,
  expected_ending_cash,
  ending_cash,
  (ending_cash - expected_ending_cash) as gap_amount,
  CASE 
    WHEN ending_cash > expected_ending_cash THEN 'Kas Lebih'
    WHEN ending_cash < expected_ending_cash THEN 'Kas Kurang'
  END as gap_type,
  ABS(ending_cash - expected_ending_cash) as gap_abs
FROM shifts
WHERE ABS(ending_cash - expected_ending_cash) > 50000  -- Gap > 50rb
ORDER BY end_time DESC
LIMIT 10;
```

### Step 2: Analyze Payment Sources for Specific Shift

**For a specific shift with gap, check all payment sources:**
```sql
-- Replace 'SHIFT_ID' with actual shift ID from Step 1

-- A. Cashier Transactions
SELECT 
  'Cashier Transaction' as source,
  COUNT(*) as count,
  SUM(sub_total) as total_amount,
  JSON_OBJECT_AGG(payment_method, COUNT(*)) as by_method
FROM cashier_transactions
WHERE shift_id = 'SHIFT_ID'
GROUP BY 1;

-- B. Order Down Payments (DP)
SELECT 
  'Order DP' as source,
  COUNT(*) as count,
  SUM(down_payment) as total_amount,
  'N/A' as by_method
FROM orders
WHERE dp_shift_id = 'SHIFT_ID';

-- C. Order Pelunasan (Settlement)
SELECT 
  'Order Pelunasan' as source,
  COUNT(*) as count,
  SUM(pelunasan) as total_amount,
  'N/A' as by_method
FROM orders
WHERE pelunasan_shift_id = 'SHIFT_ID';

-- D. Total Expected
SELECT 
  'TOTAL EXPECTED' as source,
  COUNT(*) as count,
  (
    SELECT COALESCE(SUM(sub_total), 0) FROM cashier_transactions WHERE shift_id = 'SHIFT_ID'
  ) + (
    SELECT COALESCE(SUM(down_payment), 0) FROM orders WHERE dp_shift_id = 'SHIFT_ID'
  ) + (
    SELECT COALESCE(SUM(pelunasan), 0) FROM orders WHERE pelunasan_shift_id = 'SHIFT_ID'
  ) as total_amount,
  'N/A' as by_method;
```

### Step 3: Detailed Cashier Transactions Audit

**Check cashier transactions detail:**
```sql
SELECT 
  id,
  created_at,
  customer_name,
  payment_method,
  sub_total,
  ppn,
  discount,
  uang_diterima,
  uang_kembalian,
  receipt_printed,
  shift_id
FROM cashier_transactions
WHERE shift_id = 'SHIFT_ID'
ORDER BY created_at ASC;

-- Check for data quality issues
SELECT 
  payment_method,
  COUNT(*) as count,
  SUM(sub_total) as sum_sub_total,
  AVG(sub_total) as avg,
  MIN(sub_total) as min,
  MAX(sub_total) as max,
  SUM(CASE WHEN sub_total = 0 THEN 1 ELSE 0 END) as zero_count,
  SUM(CASE WHEN sub_total IS NULL THEN 1 ELSE 0 END) as null_count
FROM cashier_transactions
WHERE shift_id = 'SHIFT_ID'
GROUP BY payment_method;
```

### Step 4: Order Payment Tracking

**Check orders yg dibayar di shift ini:**
```sql
SELECT 
  order_number,
  customer_name,
  down_payment,
  pelunasan,
  (down_payment + pelunasan) as total_payment,
  dp_shift_id,
  pelunasan_shift_id,
  CASE 
    WHEN dp_shift_id = pelunasan_shift_id THEN 'Same Shift'
    WHEN dp_shift_id IS NOT NULL AND pelunasan_shift_id IS NOT NULL THEN 'Different Shifts'
    WHEN dp_shift_id = 'SHIFT_ID' THEN 'Only DP This Shift'
    WHEN pelunasan_shift_id = 'SHIFT_ID' THEN 'Only Pelunasan This Shift'
  END as payment_pattern,
  created_at,
  updated_at
FROM orders
WHERE dp_shift_id = 'SHIFT_ID' OR pelunasan_shift_id = 'SHIFT_ID'
ORDER BY created_at DESC;

-- Check for data quality
SELECT 
  COUNT(*) as total_orders,
  SUM(CASE WHEN down_payment IS NULL THEN 1 ELSE 0 END) as null_dp,
  SUM(CASE WHEN pelunasan IS NULL THEN 1 ELSE 0 END) as null_pelunasan,
  SUM(CASE WHEN down_payment = 0 AND pelunasan = 0 THEN 1 ELSE 0 END) as no_payment
FROM orders
WHERE dp_shift_id = 'SHIFT_ID' OR pelunasan_shift_id = 'SHIFT_ID';
```

### Step 5: Check Shift Record Accuracy

**Compare shift table vs calculated totals:**
```sql
SELECT 
  s.id,
  s.user_name,
  s.starting_cash,
  s.ending_cash,
  s.expected_ending_cash,
  s.payment_breakdown,
  (
    SELECT COALESCE(SUM(sub_total), 0) 
    FROM cashier_transactions 
    WHERE shift_id = s.id
  ) as calculated_cashier_total,
  (
    SELECT COALESCE(SUM(down_payment), 0) 
    FROM orders 
    WHERE dp_shift_id = s.id
  ) as calculated_dp,
  (
    SELECT COALESCE(SUM(pelunasan), 0) 
    FROM orders 
    WHERE pelunasan_shift_id = s.id
  ) as calculated_pelunasan,
  -- Compare payment_breakdown with calculated totals
  CASE 
    WHEN s.payment_breakdown IS NOT NULL THEN 'Has breakdown'
    ELSE 'No breakdown'
  END as breakdown_status
FROM shifts s
WHERE s.id = 'SHIFT_ID';

-- Check if payment_breakdown matches actual totals
SELECT 
  id,
  payment_breakdown::text as raw_breakdown,
  (payment_breakdown->>'Tunai')::numeric as breakdown_tunai,
  (payment_breakdown->>'Transfer')::numeric as breakdown_transfer,
  (payment_breakdown->>'Kredit')::numeric as breakdown_kredit
FROM shifts
WHERE id = 'SHIFT_ID';
```

---

## 🐛 Potential Issues & Patterns

### Issue #1: Shift ID Assignment Problems

**Symptoms:**
- Order dibayar di Shift A, tapi shift_id di Shift B
- Ada payment yg tidak ter-assign ke shift manapun

**Check:**
```sql
-- Orders without shift assignment
SELECT 
  order_number,
  down_payment,
  pelunasan,
  dp_shift_id,
  pelunasan_shift_id
FROM orders
WHERE (down_payment > 0 AND dp_shift_id IS NULL)
   OR (pelunasan > 0 AND pelunasan_shift_id IS NULL)
LIMIT 20;

-- Transactions with NULL shift_id
SELECT 
  COUNT(*) as null_shift_count,
  SUM(sub_total) as total_amount
FROM cashier_transactions
WHERE shift_id IS NULL;
```

### Issue #2: Discount & Tax Rounding Errors

**Symptoms:**
- Gap amount adalah multiple dari Rp 100, 500, 1000
- Mungkin dari rounding pada diskon/tax

**Check:**
```sql
-- Check for rounding issues in cashier transactions
SELECT 
  sub_total,
  (sub_total % 100) as remainder_100,
  (sub_total % 500) as remainder_500,
  COUNT(*) as count
FROM cashier_transactions
WHERE shift_id = 'SHIFT_ID'
GROUP BY sub_total % 100, sub_total % 500
HAVING COUNT(*) > 1;

-- Total difference analysis
SELECT 
  COUNT(*) as tx_count,
  SUM(sub_total) as total,
  SUM(discount) as total_discount,
  SUM(ppn) as total_ppn,
  SUM(sub_total + ppn - discount) as calculated_total
FROM cashier_transactions
WHERE shift_id = 'SHIFT_ID';
```

### Issue #3: Payment Method Breakdown Discrepancy

**Symptoms:**
- payment_breakdown total != sum of actual transactions
- Mungkin ada transaksi payment method yang tidak tercatat

**Check:**
```sql
-- Compare payment breakdown vs actual by method
SELECT 
  payment_method,
  SUM(sub_total) as actual_total,
  COUNT(*) as count
FROM cashier_transactions
WHERE shift_id = 'SHIFT_ID'
GROUP BY payment_method
ORDER BY payment_method;

-- vs what's in payment_breakdown
SELECT 
  jsonb_each(payment_breakdown) as method_breakdown
FROM shifts
WHERE id = 'SHIFT_ID';
```

### Issue #4: Double Counting or Missing Transactions

**Symptoms:**
- Gap exactly = amount dari one order
- Atau gap = sum dari multiple orders

**Check:**
```sql
-- Look for duplicate transactions
SELECT 
  customer_name,
  sub_total,
  created_at,
  COUNT(*) as count
FROM cashier_transactions
WHERE shift_id = 'SHIFT_ID'
GROUP BY customer_name, sub_total, created_at
HAVING COUNT(*) > 1;

-- Check for overlapping time periods
SELECT 
  COUNT(*) as total,
  COUNT(DISTINCT shift_id) as shift_count,
  MIN(created_at) as earliest,
  MAX(created_at) as latest
FROM cashier_transactions
WHERE created_at BETWEEN (
  SELECT start_time FROM shifts WHERE id = 'SHIFT_ID'
) AND (
  SELECT end_time FROM shifts WHERE id = 'SHIFT_ID'
);
```

---

## 📊 Analysis Template

**Create report untuk specific shift:**

```
SHIFT ANALYSIS REPORT
====================

Shift ID: [SHIFT_ID]
Kasir: [USER_NAME]
Date: [SHIFT_DATE]
Time: [START_TIME] - [END_TIME]

FINANCIAL SUMMARY
-----------------
Starting Cash: Rp [starting_cash]
Expected Ending: Rp [expected_ending_cash]
Actual Ending: Rp [ending_cash]
GAP: Rp [gap] ([gap_type])
Gap %: [gap_percent]%

PAYMENT SOURCES
---------------
Cashier Transactions:
  Count: [count]
  Total: Rp [amount]
  Methods: [breakdown by method]

Order Down Payments:
  Count: [count]
  Total: Rp [amount]

Order Pelunasan:
  Count: [count]
  Total: Rp [amount]

TOTAL CALCULATED: Rp [total]

ANALYSIS
--------
1. Payment sources match expected? [YES/NO]
2. Any NULL values in key fields? [YES/NO]
3. Any zero transactions? [YES/NO]
4. Rounding errors detected? [YES/NO]
5. Any orphaned payments (no shift_id)? [YES/NO]

FINDINGS
--------
[List potential issues found]

RECOMMENDATIONS
---------------
[Suggest fix based on findings]
```

---

## 🔧 Potential Fixes (Based on Root Cause)

### Fix A: If Issue is Shift ID Assignment
```typescript
// Ensure shift_id is SET when payment is received
// Not when order is created

// For Down Payment:
const dpDate = new Date();
const activeShiftResult = await getActiveShift(dpDate);
const dpShiftId = activeShiftResult?.id;

// For Pelunasan:
const pelunasanDate = new Date();
const activeShiftResult2 = await getActiveShift(pelunasanDate);
const pelunasanShiftId = activeShiftResult2?.id;

// Update order with correct shift IDs
await updateOrder(orderId, {
  dp_shift_id: dpShiftId,
  pelunasan_shift_id: pelunasanShiftId
});
```

### Fix B: If Issue is Discount/Tax Calculation
```typescript
// Use proper decimal arithmetic, not floating point
import Decimal from 'decimal.js';

const subtotal = new Decimal(total);
const discountAmount = subtotal.times(discountPercent).dividedBy(100);
const ppnAmount = subtotal.minus(discountAmount).times(0.11);
const finalTotal = subtotal.minus(discountAmount).plus(ppnAmount);

// Save as: finalTotal.toNumber()
```

### Fix C: If Issue is Payment Breakdown Mismatch
```typescript
// Recalculate payment_breakdown at close shift time
// Don't trust the value from when transactions happened

const paymentBreakdown = {};

// Query actual transactions
const txByMethod = await db.query(`
  SELECT payment_method, SUM(sub_total) as total
  FROM cashier_transactions
  WHERE shift_id = $1
  GROUP BY payment_method
`, [shiftId]);

txByMethod.forEach(row => {
  paymentBreakdown[row.payment_method] = row.total;
});

// Save this calculated breakdown
await updateShift(shiftId, { payment_breakdown: paymentBreakdown });
```

### Fix D: If Issue is Double Counting
```typescript
// Add unique constraint on shift_id + transaction_id combo
// Or add deduplication logic in close shift modal

// Check for duplicates before counting
const uniqueTx = await db.query(`
  SELECT DISTINCT ON (id) *
  FROM cashier_transactions
  WHERE shift_id = $1
  ORDER BY id, created_at DESC
`, [shiftId]);
```

---

## ✅ Verification Checklist

After implementing fix:

- [ ] Run queries for multiple shifts
- [ ] Verify gap is 0 or < 1% of total
- [ ] Test edge cases:
  - [ ] Orders with both DP and pelunasan in same shift
  - [ ] Orders spanning multiple shifts
  - [ ] Orders with discounts and taxes
  - [ ] Same day multiple shifts
- [ ] Check audit trail
- [ ] Monitor for week
- [ ] Get user feedback

---

## 📈 Monitoring Going Forward

```typescript
// Add metrics tracking
const closeShiftMetrics = {
  shiftId: shift.id,
  timestamp: new Date(),
  totalExpected: expectedCash,
  totalActual: actualCash,
  gap: actualCash - expectedCash,
  gapPercent: (gap / expectedCash) * 100,
  cashierTransactionCount: txCount,
  orderCount: orderCount,
  status: gap === 0 ? 'OK' : 'INVESTIGATE'
};

// Log to analytics
logToAnalytics('shift_closed', closeShiftMetrics);

// Alert if gap > threshold
if (Math.abs(gapPercent) > 5) {
  alertManager.notify('ShiftGapAlert', {
    shiftId: shift.id,
    gap: gap,
    gapPercent: gapPercent
  });
}
```

---

**Document Created:** March 11, 2026  
**Investigation Status:** Ready for Execution  
**Next Step:** Run Step 1 queries on production database
