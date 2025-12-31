import { z } from "zod";

export const createInventorySchema = z.object({
  medicineName: z.string().min(1, "Medicine name is required"),
  stockQuantity: z.number().min(0, "Stock must be 0 or more"),
  lowStockAlert: z.number().min(0).optional(),
  batchNumber: z.string().optional(),
  expiryDate: z.string().optional(), 
  purchasePrice: z.number().min(0),
  salePrice: z.number().min(0),
  supplier: z.string().optional(),
  status: z.enum(["LOW_STOCK", "IN_STOCK"]).optional(),
    purchaseItemId: z.string().optional(), 
});

export type CreateInventoryInput = z.infer<typeof createInventorySchema>;