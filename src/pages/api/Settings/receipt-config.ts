import { NextApiRequest, NextApiResponse } from "next";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
    
    if (decoded.role !== "ADMIN" && decoded.role !== "CHAHIER") {
      return res.status(403).json({ message: "Access denied. Only Admin and Cashier can access receipt configuration." });
    }

    if (req.method === "GET") {
      const config = await prisma.receiptConfig.findFirst();
      return res.json(config);
    }

    if (req.method === "POST") {
      if (decoded.role !== "ADMIN") {
        return res.status(403).json({ message: "Only Admin can create receipt configuration" });
      }

      const { header, footer } = req.body;

      const existingConfig = await prisma.receiptConfig.findFirst();
      if (existingConfig) {
        return res.status(400).json({ 
          message: "Receipt configuration already exists. Use PUT to update." 
        });
      }

      const config = await prisma.receiptConfig.create({
        data: { 
          header: header || "Thank you for choosing our pharmacy!",
          footer: footer || "For any queries, please contact us",
        },
      });
      return res.status(201).json(config);
    }

    if (req.method === "PUT") {
      if (decoded.role !== "ADMIN") {
        return res.status(403).json({ message: "Only Admin can update receipt configuration" });
      }

      const { id, ...updates } = req.body;

      let configId = id;
      if (!configId) {
        const existingConfig = await prisma.receiptConfig.findFirst();
        if (!existingConfig) {
          return res.status(404).json({ message: "No receipt configuration found to update" });
        }
        configId = existingConfig.id;
      }

      const updated = await prisma.receiptConfig.update({
        where: { id: configId },
        data: updates,
      });
      return res.json(updated);
    }

    return res.status(405).json({ message: "Method not allowed" });
  } catch (error) {
    console.error("Receipt Config Error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}