import { NextApiRequest, NextApiResponse } from "next";
import jwt from "jsonwebtoken";
import { createInventorySchema } from "@/lib/validations/inventory";
import prisma from "@/lib/prisma";
import z from "zod";

const createInventoryWithBatchSchema = createInventorySchema.extend({
  batchNumber: z.string().min(1, "Batch number is required"),
  expiryDate: z.string().min(1, "Expiry date is required"),
  purchaseItemId: z.string().optional(),
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });

  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
    if (decoded.role !== "ADMIN" && decoded.role !== "CHAHIER") {
      return res.status(403).json({ message: "Access denied" });
    }

    const validatedData = createInventoryWithBatchSchema.parse(req.body);

    const { purchaseItemId, ...inventoryData } = validatedData;

    // Check for existing inventory using the unique constraint: medicineName + batchNumber + expiryDate
    // This ensures each batch is treated separately - same medicine name but different batch/expiry = separate inventory entry
    // Normalize expiry date to start of day for accurate comparison
    const expiryDateInput = new Date(inventoryData.expiryDate);
    expiryDateInput.setHours(0, 0, 0, 0);
    
    const existingInventory = await prisma.inventory.findFirst({
      where: {
        medicineName: inventoryData.medicineName,
        batchNumber: inventoryData.batchNumber,
        expiryDate: expiryDateInput,
      }
    });

    let inventory;
    
    if (existingInventory) {
      // Only update if it's the exact same batch (same batch number AND expiry date)
      inventory = await prisma.inventory.update({
        where: { id: existingInventory.id },
        data: {
          stockQuantity: {
            increment: inventoryData.stockQuantity
          },
          updatedAt: new Date(),
        }
      });
    } else {
      // Create a new inventory entry for this batch (different batch number or expiry date)
      // Normalize expiry date to start of day when storing
      const expiryDateForStorage = new Date(inventoryData.expiryDate);
      expiryDateForStorage.setHours(0, 0, 0, 0);
      
      inventory = await prisma.inventory.create({
        data: {
          ...inventoryData,
          expiryDate: expiryDateForStorage,
        },
      });
    }

    if (purchaseItemId) {
      await prisma.purchaseItem.update({
        where: { id: purchaseItemId },
        data: {
          isAddedToInventory: true,
          quantityAddedToInventory: {
            increment: inventoryData.stockQuantity
          }
        }
      });
    }

    return res.status(201).json({ 
      message: existingInventory ? "Inventory stock updated successfully" : "New inventory item added", 
      inventory 
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal server error", error });
  }
}