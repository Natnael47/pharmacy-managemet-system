# Inventory Batch Management Fix

## Problem Description

When adding a new batch of medicine with the same name but different batch number and expiry date, the system was incorrectly updating the existing (possibly expired) batch instead of creating a new inventory entry.

### Example Scenario:
- **AB Medicine**: 50 pieces expired (Batch #001, expired date)
- **AB Medicine**: 100 pieces new (Batch #002, future expiry date)
- **Expected**: Two separate inventory entries showing 100 pieces available in POS
- **Previous Behavior**: System would update the expired batch, mixing batches incorrectly

## Solution Implemented

### 1. Fixed Inventory Creation Logic (`src/pages/api/inventory/create.ts`)

**Previous Code:**
- Only checked by `medicineName` when looking for existing inventory
- This caused new batches to update old batches

**Fixed Code:**
- Now checks by the complete unique constraint: `medicineName + batchNumber + expiryDate`
- Each batch is treated as a separate inventory entry
- Only updates stock if it's the exact same batch (same batch number AND expiry date)
- Creates new entry for different batches (different batch number or expiry date)

**Key Changes:**
```typescript
// Now checks all three fields together
const existingInventory = await prisma.inventory.findFirst({
  where: {
    medicineName: inventoryData.medicineName,
    batchNumber: inventoryData.batchNumber,
    expiryDate: expiryDateInput, // Normalized to start of day
  }
});
```

### 2. Enhanced POS Inventory Filter (`src/pages/api/inventory/pos.ts`)

**Added Filters:**
- `status: "IN_STOCK"` - Only items marked as in stock
- `stockQuantity: { gt: 0 }` - Only items with available stock
- `expiryDate: { gte: today }` - Only non-expired items (expiry date is today or later)
- `isOutOfSale: false` - Only items not marked as out of sale

**Result:**
- Expired batches are completely excluded from POS
- New batches show independently
- Stock counts are accurate per batch

### 3. Date Normalization

- All expiry dates are normalized to start of day (00:00:00) for accurate comparison
- Ensures consistent date handling across the system

## Profit Calculation

The profit calculation was already correct and works as expected:

**Formula:**
```
For each sale item:
  itemProfit = (salePrice * quantity) - (purchasePrice * quantity)
  
Total Profit = Sum of all itemProfits
```

This ensures:
- Each medicine item's profit is calculated using its own purchase price
- Different batches can have different purchase prices
- Total profit is the sum of individual item profits

**Location:** `src/pages/api/admin/reports/today-summary.ts` (and other report endpoints)

## Database Schema

The system uses a unique constraint on the Inventory table:
```prisma
@@unique([medicineName, batchNumber, expiryDate])
```

This ensures:
- Same medicine name + different batch number = separate entries ✓
- Same medicine name + same batch number + different expiry date = separate entries ✓
- Same medicine name + same batch number + same expiry date = same entry (stock updated) ✓

## Testing Recommendations

1. **Add Expired Batch:**
   - Add AB Medicine, Batch #001, Expiry: 2024-01-01 (past date), Quantity: 50
   - Verify it appears in inventory but NOT in POS

2. **Add New Batch of Same Medicine:**
   - Add AB Medicine, Batch #002, Expiry: 2025-12-31, Quantity: 100
   - Verify it creates a NEW inventory entry (not updating Batch #001)
   - Verify POS shows only Batch #002 with 100 pieces (not 150)

3. **Verify Profit Calculation:**
   - Create a sale using the new batch
   - Check that profit is calculated using the purchase price of Batch #002
   - Verify expired Batch #001 doesn't affect calculations

## Benefits

✅ **Batch Separation**: Each batch (batch number + expiry date) is stored separately  
✅ **Expired Exclusion**: Expired batches don't appear in POS or affect stock counts  
✅ **Accurate Stock**: Stock counts reflect only valid, non-expired batches  
✅ **Correct Profit**: Profit calculated per-item using each batch's purchase price  
✅ **Data Integrity**: Unique constraint prevents duplicate batch entries  

## Related Files Modified

1. `src/pages/api/inventory/create.ts` - Fixed batch creation logic
2. `src/pages/api/inventory/pos.ts` - Enhanced expired item filtering
3. `src/pages/api/admin/reports/today-summary.ts` - Profit calculation (already correct)

