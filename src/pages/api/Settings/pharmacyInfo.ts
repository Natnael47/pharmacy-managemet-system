import { NextApiRequest, NextApiResponse } from "next";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
    
    if (decoded.role !== "ADMIN" && decoded.role !== "CHAHIER") {
      return res.status(403).json({ message: "Access denied. Only Admin and Cashier can access pharmacy info." });
    }

    if (req.method === "GET") {
      const info = await prisma.pharmacyInfo.findFirst();
      return res.json(info);
    }

    if (req.method === "POST") {
      if (decoded.role !== "ADMIN") {
        return res.status(403).json({ message: "Only Admin can create pharmacy information" });
      }

      const { pharmacyName, address, phoneNumber, email, licenseNumber } = req.body;
      
      const existingInfo = await prisma.pharmacyInfo.findFirst();
      if (existingInfo) {
        return res.status(400).json({ 
          message: "Pharmacy information already exists. Use PUT to update." 
        });
      }
      if (!pharmacyName || !address || !phoneNumber || !email || !licenseNumber) {
        return res.status(400).json({ message: "All fields are required" });
      }

      const newInfo = await prisma.pharmacyInfo.create({
        data: { pharmacyName, address, phoneNumber, email, licenseNumber },
      });
      return res.status(201).json(newInfo);
    }

    if (req.method === "PUT") {
      if (decoded.role !== "ADMIN") {
        return res.status(403).json({ message: "Only Admin can update pharmacy information" });
      }

      const { id, ...updates } = req.body;

      let pharmacyId = id;
      if (!pharmacyId) {
        const existingInfo = await prisma.pharmacyInfo.findFirst();
        if (!existingInfo) {
          return res.status(404).json({ message: "No pharmacy information found to update" });
        }
        pharmacyId = existingInfo.id;
      }

      const updated = await prisma.pharmacyInfo.update({
        where: { id: pharmacyId },
        data: updates,
      });
      return res.json(updated);
    }

    return res.status(405).json({ message: "Method not allowed" });
  } catch (error) {
    console.error("Pharmacy Info Error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}