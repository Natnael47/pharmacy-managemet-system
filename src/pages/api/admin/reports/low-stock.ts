import { NextApiRequest, NextApiResponse } from "next";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") return res.status(405).json({ message: "Method not allowed" });

  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
    if (decoded.role !== "ADMIN") return res.status(403).json({ message: "Forbidden" });
    const systemConfig = await prisma.systemConfig.findFirst({
      select: {
        lowStockThreshold: true
      }
    });

    const defaultLowStockThreshold = systemConfig?.lowStockThreshold || 10;
    const lowStockItems = await prisma.inventory.findMany({
      where: {
        OR: [
          {
            lowStockAlert: { not: null },
            stockQuantity: { lt: prisma.inventory.fields.lowStockAlert }
          },
          {
            lowStockAlert: null,
            stockQuantity: { lt: defaultLowStockThreshold }
          }
        ]
      },
      select: {
        id: true,
        medicineName: true,
        stockQuantity: true,
        lowStockAlert: true,
        batchNumber: true,
        expiryDate: true,
        salePrice: true
      },
      take: 10,
    });
    const result = lowStockItems.map((item) => ({
      id: item.id,
      medicineName: item.medicineName,
      threshold: item.lowStockAlert || defaultLowStockThreshold, 
      remaining: item.stockQuantity,
      batchNumber: item.batchNumber,
      expiryDate: item.expiryDate,
      salePrice: item.salePrice
    }));

    res.status(200).json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
}