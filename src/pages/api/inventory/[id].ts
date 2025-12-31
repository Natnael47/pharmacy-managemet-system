import { NextApiRequest, NextApiResponse } from "next";
import jwt from "jsonwebtoken";
import { createInventorySchema } from "@/lib/validations/inventory";
import prisma from "@/lib/prisma";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;

  if (req.method === "GET") {
    try {
      const item = await prisma.inventory.findUnique({ where: { id: id as string } });
      if (!item) return res.status(404).json({ message: "Item not found" });
      return res.status(200).json(item);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  if (req.method === "PUT") {
    try {
      const token = req.headers.authorization?.split(" ")[1];
      if (!token) return res.status(401).json({ message: "Unauthorized" });

      const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
      if (decoded.role !== "ADMIN" && decoded.role !== "CHAHIER") {
        return res.status(403).json({ message: "Access denied" });
      }

      const validatedData = createInventorySchema.parse(req.body);

      const updateData: any = {
        ...validatedData,
      };
      if (validatedData.expiryDate) {
        updateData.expiryDate = new Date(validatedData.expiryDate);
      }

      const inventory = await prisma.inventory.update({
        where: { id: id as string },
        data: updateData,
      });

      return res.status(200).json({ message: "Inventory item updated", inventory });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Internal server error", error });
    }
  }

  if (req.method === "PATCH") {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string, userId: string };
    if (decoded.role !== "ADMIN" && decoded.role !== "CHAHIER") {
      return res.status(403).json({ message: "Access denied" });
    }

    const { action, reason, description } = req.body;

    if (action === "mark-out-of-sale") {
      if (!reason) {
        return res.status(400).json({ message: "Reason is required" });
      }

      const inventory = await prisma.inventory.update({
        where: { id: id as string },
        data: {
          isOutOfSale: true,
          status: "LOW_STOCK"
        },
      });

      await prisma.outOfSaleHistory.create({
        data: {
          inventoryId: id as string,
          reason,
          description,
          markedById: decoded.userId,
          isActive: true
        }
      });

      return res.status(200).json({ 
        message: "Medicine marked as out of sale", 
        inventory,
        reason
      });
    }

    if (action === "restore") {
      const inventory = await prisma.inventory.update({
        where: { id: id as string },
        data: {
          isOutOfSale: false,
          status: "IN_STOCK"
        },
      });

      await prisma.outOfSaleHistory.updateMany({
        where: { 
          inventoryId: id as string,
          isActive: true 
        },
        data: {
          isActive: false,
          restoredAt: new Date()
        }
      });

      return res.status(200).json({ 
        message: "Medicine restored to active inventory", 
        inventory 
      });
    }

    return res.status(400).json({ message: "Invalid action" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal server error" });
  }
}
  // if (req.method === "DELETE") {
  //   try {
  //     const token = req.headers.authorization?.split(" ")[1];
  //     if (!token) return res.status(401).json({ message: "Unauthorized" });

  //     const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
  //     if (decoded.role !== "ADMIN" && decoded.role !== "CHAHIER") {
  //       return res.status(403).json({ message: "Access denied" });
  //     }

  //     await prisma.inventory.delete({
  //       where: { id: id as string },
  //     });

  //     return res.status(200).json({ message: "Inventory item deleted" });
  //   } catch (error) {
  //     console.error(error);
  //     return res.status(500).json({ message: "Internal server error", error });
  //   }
  // }

  return res.status(405).json({ message: "Method not allowed" });
}