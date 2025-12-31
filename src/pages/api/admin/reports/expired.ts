import { NextApiRequest, NextApiResponse } from "next";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    console.log("Starting expiry alerts API...");
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      console.log("No token provided");
      return res.status(401).json({ message: "Unauthorized" });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
      console.log("Token decoded successfully, role:", decoded.role);
    } catch (jwtError) {
      console.error("JWT verification failed:", jwtError);
      return res.status(401).json({ message: "Invalid token" });
    }

    if (decoded.role !== "ADMIN" && decoded.role !== "CHAHIER") {
      console.log("Access denied for role:", decoded.role);
      return res.status(403).json({ message: "Forbidden" });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const soonThreshold = new Date();
    soonThreshold.setDate(soonThreshold.getDate() + 30);
    soonThreshold.setHours(23, 59, 59, 999);

    console.log("Date ranges - Today:", today.toISOString(), "Soon threshold:", soonThreshold.toISOString());

    const allInventory = await prisma.inventory.findMany({
      select: {
        medicineName: true,
        batchNumber: true,
        expiryDate: true,
        stockQuantity: true,
      },
      take: 50, 
    });

    console.log("All inventory items:", allInventory.map(item => ({
      medicineName: item.medicineName,
      batchNumber: item.batchNumber,
      expiryDate: item.expiryDate?.toISOString(),
      stockQuantity: item.stockQuantity
    })));

    const expiredMedicines = await prisma.inventory.findMany({
      where: {
        AND: [
          { expiryDate: { not: undefined } }, 
          { expiryDate: { lt: today } } 
        ],
        isOutOfSale: false
      },
      select: {
        medicineName: true,
        batchNumber: true,
        expiryDate: true,
        stockQuantity: true,
      },
      take: 20,
    });

    console.log("Expired medicines query result:", expiredMedicines.length);
    console.log("Expired medicines details:", expiredMedicines.map(item => ({
      medicineName: item.medicineName,
      expiryDate: item.expiryDate?.toISOString(),
      batchNumber: item.batchNumber
    })));
    const expiringSoonMedicines = await prisma.inventory.findMany({
      where: {
        AND: [
          { expiryDate: { not: undefined } },
          { expiryDate: { gte: today } }, 
          { expiryDate: { lte: soonThreshold } }
        ],
        isOutOfSale: false 
      },
      select: {
        medicineName: true,
        batchNumber: true,
        expiryDate: true,
        stockQuantity: true,
      },
      take: 20,
    });

    console.log("Expiring soon medicines query result:", expiringSoonMedicines.length);
    console.log("Expiring soon medicines details:", expiringSoonMedicines.map(item => ({
      medicineName: item.medicineName,
      expiryDate: item.expiryDate?.toISOString(),
      batchNumber: item.batchNumber,
      daysUntil: item.expiryDate ? Math.ceil((item.expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) : 0
    })));

    const result = {
      expired: expiredMedicines.map((item) => ({
        medicineName: item.medicineName,
        batchNumber: item.batchNumber || "N/A",
        expiryDate: item.expiryDate,
        stockQuantity: item.stockQuantity,
        status: "EXPIRED"
      })),
      expiringSoon: expiringSoonMedicines.map((item) => {
        const daysUntilExpiry = item.expiryDate 
          ? Math.ceil((item.expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
          : 0;
        
        return {
          medicineName: item.medicineName,
          batchNumber: item.batchNumber || "N/A",
          expiryDate: item.expiryDate,
          daysUntilExpiry,
          stockQuantity: item.stockQuantity,
          status: "EXPIRING_SOON"
        };
      }),
    };

    console.log("Final result - Expired:", result.expired.length, "Expiring soon:", result.expiringSoon.length);
    
    res.status(200).json(result);
  } catch (error) {
    console.error("Error in expiry-alerts API:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    console.error("Error details:", { errorMessage, errorStack });
    
    res.status(500).json({ 
      message: "Internal server error",
      error: errorMessage
    });
  }
}