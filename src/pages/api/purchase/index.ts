import { NextApiRequest, NextApiResponse } from 'next';
import prisma from '../../../../lib/prisma';
import jwt from 'jsonwebtoken';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
    if (decoded.role !== "ADMIN" && decoded.role !== "CHAHIER") {
      return res.status(403).json({ message: "Only Admin/Chahier can view purchases" });
    }

    const purchases = await prisma.purchase.findMany({
      include: { items: true },
      orderBy: { purchaseDate: "desc" }
    });

    return res.status(200).json(purchases);
  } catch (error) {
    console.error("Error fetching purchases:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}
