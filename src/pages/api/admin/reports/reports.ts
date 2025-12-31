import { NextApiRequest, NextApiResponse } from "next";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

type ReportType = "SALES" | "PURCHASE" | "INVENTORY" | "PROFIT_LOSS";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Unauthorized: No token provided" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
    if (decoded.role !== "ADMIN") {
      return res.status(403).json({ message: "Forbidden: Only Admins can generate reports" });
    }

    const { fromDate, toDate, reportType } = req.body as { fromDate: string; toDate: string; reportType: ReportType };
    if (!fromDate || !toDate || !reportType) {
      return res.status(400).json({ message: "fromDate, toDate, and reportType are required" });
    }

    const start = new Date(fromDate);
    const end = new Date(toDate);

    switch (reportType) {
      case "SALES": {
        const sales = await prisma.saleItem.findMany({
          where: { createdAt: { gte: start, lte: end } },
        });

        const salesByDate: Record<string, { sales: number; transactions: number }> = {};
        sales.forEach((item) => {
          const date = item.createdAt.toISOString().split("T")[0];
          if (!salesByDate[date]) salesByDate[date] = { sales: 0, transactions: 0 };
          salesByDate[date].sales += item.subTotal;
          salesByDate[date].transactions += 1;
        });

        const report = Object.keys(salesByDate)
          .sort()
          .map((date) => ({ date, ...salesByDate[date] }));

        return res.status(200).json({ report });
      }

      case "PURCHASE": {
        const purchases = await prisma.purchase.findMany({
          where: { purchaseDate: { gte: start, lte: end } },
        });

        const purchasesByDate: Record<string, number> = {};
        purchases.forEach((purchase) => {
          const date = purchase.purchaseDate.toISOString().split("T")[0];
          purchasesByDate[date] = (purchasesByDate[date] || 0) + purchase.totalPrice;
        });

        const report = Object.keys(purchasesByDate)
          .sort()
          .map((date) => ({ date, purchases: purchasesByDate[date] }));

        return res.status(200).json({ report });
      }

      case "INVENTORY": {
        const inventory = await prisma.inventory.findMany();
        const report = inventory.map((item) => ({
          medicineName: item.medicineName,
          stockQuantity: item.stockQuantity,
          lowStockAlert: item.lowStockAlert,
          status: item.status,
        }));
        return res.status(200).json({ report });
      }

      case "PROFIT_LOSS": {
        const sales = await prisma.saleItem.findMany({
          where: { createdAt: { gte: start, lte: end } },
        });

        const purchases = await prisma.purchase.findMany({
          where: { purchaseDate: { gte: start, lte: end } },
        });

        const salesByDate: Record<string, { sales: number; transactions: number }> = {};
        sales.forEach((item) => {
          const date = item.createdAt.toISOString().split("T")[0];
          if (!salesByDate[date]) salesByDate[date] = { sales: 0, transactions: 0 };
          salesByDate[date].sales += item.subTotal;
          salesByDate[date].transactions += 1;
        });

        const purchasesByDate: Record<string, number> = {};
        purchases.forEach((purchase) => {
          const date = purchase.purchaseDate.toISOString().split("T")[0];
          purchasesByDate[date] = (purchasesByDate[date] || 0) + purchase.totalPrice;
        });

        const allDates = Array.from(new Set([...Object.keys(salesByDate), ...Object.keys(purchasesByDate)])).sort();
        const report = allDates.map((date) => {
          const sale = salesByDate[date] || { sales: 0, transactions: 0 };
          const purchaseTotal = purchasesByDate[date] || 0;
          const profit = sale.sales - purchaseTotal;
          const profitMargin = sale.sales ? ((profit / sale.sales) * 100).toFixed(2) + "%" : "0%";

          return {
            date,
            sales: sale.sales,
            purchases: purchaseTotal,
            profit,
            transactions: sale.transactions,
            profitMargin,
          };
        });

        return res.status(200).json({ report });
      }

      default:
        return res.status(400).json({ message: "Invalid reportType" });
    }
  } catch (error) {
    console.error("Error generating report:", error);
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ message: "Unauthorized: Invalid token" });
    }
    res.status(500).json({ message: "Internal server error", error: error instanceof Error ? error.message : null });
  }
}
