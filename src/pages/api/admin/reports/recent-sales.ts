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

    const sales = await prisma.sale.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { items: true, cashier: true },
    });

    const getTimeAgo = (date: Date): string => {
      const now = new Date();
      const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
      
      if (diffInSeconds < 60) {
        return `${diffInSeconds} second${diffInSeconds === 1 ? '' : 's'} ago`;
      }
      
      const diffInMinutes = Math.floor(diffInSeconds / 60);
      if (diffInMinutes < 60) {
        return `${diffInMinutes} minute${diffInMinutes === 1 ? '' : 's'} ago`;
      }
      
      const diffInHours = Math.floor(diffInMinutes / 60);
      if (diffInHours < 24) {
        return `${diffInHours} hour${diffInHours === 1 ? '' : 's'} ago`;
      }
      
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays} day${diffInDays === 1 ? '' : 's'} ago`;
    };

    const recentSales = sales.map((sale) => ({
      invoice: sale.id,
      cashierName: sale.cashier.fullName,
      total: sale.totalPrice,
      timeAgo: getTimeAgo(sale.createdAt),
    }));

    res.status(200).json(recentSales);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
}