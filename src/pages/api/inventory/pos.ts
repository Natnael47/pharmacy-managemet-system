import prisma from "@/lib/prisma";
import { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") return res.status(405).json({ message: "Method not allowed" });

  try {
    // Set today to start of day for accurate expiry date comparison
    // Expired items are those where expiryDate < today (normalized)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Fetch only valid, non-expired inventory items
    // Each batch (medicineName + batchNumber + expiryDate) is treated separately
    // Expired batches are completely excluded, so new batches of the same medicine name show independently
    const inventories = await prisma.inventory.findMany({
      where: {
        isOutOfSale: false,
        status: "IN_STOCK", // Only include items that are in stock
        stockQuantity: { gt: 0 }, // Only items with stock available
        expiryDate: {
          gte: today // Only items that haven't expired (expiry date is today or later)
        }
      },
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json(inventories);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal server error" });
  }
}