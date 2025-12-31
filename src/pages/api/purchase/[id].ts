import { NextApiRequest, NextApiResponse } from 'next';
import prisma from '../../../../lib/prisma';
import jwt from 'jsonwebtoken';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const { id } = req.query;
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
    if (decoded.role !== "ADMIN" && decoded.role !== "CHAHIER") {
      return res.status(403).json({ message: "Only Admin/Chahier can view purchase records" });
    }

    const purchase = await prisma.purchase.findUnique({
      where: { id: id as string },
      include: { items: true }
    });

    if (!purchase) return res.status(404).json({ message: "Purchase not found" });

    return res.status(200).json(purchase);
  } catch (error) {
    console.error("Error fetching purchase:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}
