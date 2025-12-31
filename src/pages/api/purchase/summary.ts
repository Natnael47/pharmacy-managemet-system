import prisma from "@/lib/prisma";
import { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {

    const totalPurchasesAgg = await prisma.purchase.aggregate({
      _sum: { totalPrice: true },
    });

    const totalPurchases = totalPurchasesAgg._sum.totalPrice || 0;

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthlyPurchasesAgg = await prisma.purchase.aggregate({
      _sum: { totalPrice: true },
      where: {
        purchaseDate: {
          gte: startOfMonth,
        },
      },
    });

    const monthlyPurchases = monthlyPurchasesAgg._sum.totalPrice || 0;
    const totalOrders = await prisma.purchase.count();

    res.status(200).json({
      totalPurchases: totalPurchases.toFixed(2), 
      monthlyPurchases: monthlyPurchases.toFixed(2), 
      totalOrders, 
    });
  } catch (error) {
    console.error("Error fetching purchase summary:", error);
    res.status(500).json({ message: "Internal server error" });
  }
}
