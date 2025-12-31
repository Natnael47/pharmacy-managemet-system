import { NextApiRequest, NextApiResponse } from "next";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") return res.status(405).json({ message: "Method not allowed" });

  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
    if (decoded.role !== "ADMIN" && decoded.role !== "CHAHIER") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    console.log("Fetching daily stats for:", today);

    const salesToday = await prisma.sale.aggregate({
      where: {
        createdAt: {
          gte: today,
          lt: tomorrow
        }
      },
      _sum: { 
        totalPrice: true,
      },
      _count: {
        id: true
      }
    });

    const saleItemsToday = await prisma.saleItem.findMany({
      where: {
        createdAt: {
          gte: today,
          lt: tomorrow
        }
      },
      include: {
        inventory: {
          select: {
            purchasePrice: true,
            salePrice: true,
            medicineName: true
          }
        },
        sale: {
          select: {
            cashier: {
              select: {
                fullName: true
              }
            }
          }
        }
      }
    });

    let totalProfit = 0;
    let totalSalesFromItems = 0;
    let totalSalePrice = 0; // Total of sale prices (unitPrice * quantity)
    
    saleItemsToday.forEach(item => {
      const saleAmount = item.subTotal;
      const unitPrice = item.unitPrice; // This is the sale price per unit
      const purchasePrice = item.inventory?.purchasePrice || 0;
      const quantity = item.quantity;
      
      const totalCost = purchasePrice * quantity;
      const totalSalePriceForItem = unitPrice * quantity;
      
      const itemProfit = saleAmount - totalCost;
      
      totalProfit += itemProfit;
      totalSalesFromItems += saleAmount;
      totalSalePrice += totalSalePriceForItem;
    });
    const totalProducts = await prisma.inventory.count({
      where: {
        status: "IN_STOCK"
      }
    });

    const systemConfig = await prisma.systemConfig.findFirst({
      select: {
        lowStockThreshold: true
      }
    });

    const defaultLowStockThreshold = systemConfig?.lowStockThreshold || 10;

    const lowStockResult = await prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*) as count
      FROM "inventories" i
      WHERE 
        (i."lowStockAlert" IS NOT NULL AND i."stockQuantity" < i."lowStockAlert")
        OR 
        (i."lowStockAlert" IS NULL AND i."stockQuantity" < ${defaultLowStockThreshold})
    `;

    const lowStockCount = Number(lowStockResult[0]?.count) || 0;

    const totalTransactions = salesToday._count.id || 0;
    const averageTransactionValue = totalTransactions > 0 ? (salesToday._sum.totalPrice || 0) / totalTransactions : 0;
    const profitMargin = totalSalesFromItems > 0 ? (totalProfit / totalSalesFromItems) * 100 : 0;

    const result = {
      totalSales: salesToday._sum.totalPrice || 0,
      totalSalePrice: Number(totalSalePrice.toFixed(2)), // Total sale price (sum of unitPrice * quantity)
      totalProfit: Number(totalProfit.toFixed(2)),
      totalProducts,
      lowStockAlert: lowStockCount,
      totalTransactions,
      averageTransactionValue: Number(averageTransactionValue.toFixed(2)),
      profitMargin: Number(profitMargin.toFixed(1)) + "%",
      itemsSold: saleItemsToday.length,
      date: today.toISOString().split('T')[0],
      detailedItems: saleItemsToday.map(item => ({
        medicineName: item.inventory?.medicineName || 'Unknown',
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        salePrice: item.unitPrice, // Sale price per unit
        subTotal: item.subTotal,
        purchasePrice: item.inventory?.purchasePrice || 0,
        profit: Number((item.subTotal - (item.inventory?.purchasePrice || 0) * item.quantity).toFixed(2)),
        cashierName: item.sale?.cashier?.fullName || 'Unknown'
      }))
    };

    console.log("Daily stats result:", result);
    
    res.status(200).json(result);
  } catch (error) {
    console.error("Error in daily stats API:", error);
    res.status(500).json({ message: "Internal server error" });
  }
}