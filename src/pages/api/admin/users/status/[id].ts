import prisma from "@/lib/prisma";
import { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;

  if (req.method !== "PATCH") return res.status(405).json({ message: "Method not allowed" });

  try {
    const { status } = req.body;
    
    if (typeof status !== "boolean") {
      return res.status(400).json({ message: "Invalid status" });
    }
    const existingUser = await prisma.user.findUnique({
      where: { id: String(id) }
    });

    if (!existingUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const updatedUser = await prisma.user.update({
      where: { id: String(id) },
      data: { 
        status,
        updatedAt: new Date()
      },
      select: {
        id: true,
        fullName: true,
        username: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      }
    });

    return res.status(200).json({ 
      message: `User ${status ? "activated" : "deactivated"} successfully`, 
      user: updatedUser 
    });
  } catch (error) {
    console.error("Error updating user status:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}