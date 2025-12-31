import { NextApiRequest, NextApiResponse } from "next";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
   
    if (decoded.role !== "ADMIN" && decoded.role !== "CHAHIER") {
      return res.status(403).json({ message: "Access denied. Only Admin and Cashier can access system configuration." });
    }

    if (req.method === "GET") {
      const config = await prisma.systemConfig.findFirst();
      return res.json(config);
    }

    if (req.method === "POST") {
      if (decoded.role !== "ADMIN") {
        return res.status(403).json({ message: "Only Admin can create system configuration" });
      }

      const { vatRate, lowStockThreshold, pushNotification, emailAlerts } = req.body;

      const existingConfig = await prisma.systemConfig.findFirst();
      if (existingConfig) {
        return res.status(400).json({ 
          message: "System configuration already exists. Use PUT to update." 
        });
      }

      const config = await prisma.systemConfig.create({
        data: { 
          vatRate: vatRate || 15,
          lowStockThreshold: lowStockThreshold || 20,
          pushNotification: pushNotification !== undefined ? pushNotification : true,
          emailAlerts: emailAlerts !== undefined ? emailAlerts : false,
        },
      });
      return res.status(201).json(config);
    }

    if (req.method === "PUT") {
      if (decoded.role !== "ADMIN") {
        return res.status(403).json({ message: "Only Admin can update system configuration" });
      }

      const { id, ...updates } = req.body;
      let configId = id;
      if (!configId) {
        const existingConfig = await prisma.systemConfig.findFirst();
        if (!existingConfig) {
          return res.status(404).json({ message: "No system configuration found to update" });
        }
        configId = existingConfig.id;
      }

      const updated = await prisma.systemConfig.update({
        where: { id: configId },
        data: updates,
      });
      return res.json(updated);
    }

    return res.status(405).json({ message: "Method not allowed" });
  } catch (error) {
    console.error("System Config Error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}