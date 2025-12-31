import { NextApiRequest, NextApiResponse } from "next";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Unauthorized: No token provided" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
    if (decoded.role !== "ADMIN") {
      return res.status(403).json({ message: "Forbidden: Only Admins can access this report" });
    }

    const saleItems = await prisma.saleItem.findMany({
      include: {
        inventory: {
          select: {
            purchasePrice: true
          }
        }
      }
    });

    let totalSales = 0;
    let totalProfit = 0;
    let totalTransactions = saleItems.length;

    saleItems.forEach(item => {
      const saleAmount = item.subTotal;
      const purchasePrice = item.inventory?.purchasePrice || 0;
      const quantity = item.quantity;
      const totalCost = purchasePrice * quantity;
      const itemProfit = saleAmount - totalCost;
      
      totalSales += saleAmount;
      totalProfit += itemProfit;
    });

    const purchaseData = await prisma.purchase.aggregate({
      _sum: { totalPrice: true },
    });

    const totalPurchases = purchaseData._sum.totalPrice || 0;
    const profitMargin = totalSales ? ((totalProfit / totalSales) * 100) : 0;

    res.status(200).json({
      totalSales: Number(totalSales.toFixed(2)),
      totalPurchases: Number(totalPurchases.toFixed(2)),
      totalProfit: Number(totalProfit.toFixed(2)),
      profitMargin: Number(profitMargin.toFixed(1)) + "%",
      totalTransactions,
      averageProfitPerTransaction: totalTransactions ? Number((totalProfit / totalTransactions).toFixed(2)) : 0,
    });

  } catch (error) {
    console.error("Error generating total summary report:", error);
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ message: "Unauthorized: Invalid token" });
    }
    res.status(500).json({ 
      message: "Internal server error", 
      error: error instanceof Error ? error.message : null 
    });
  }
}