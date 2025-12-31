import prisma from "@/lib/prisma";
import { NextApiRequest, NextApiResponse } from "next";
import bcrypt from "bcryptjs";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;

  if (req.method === "GET") {
    try {
      const user = await prisma.user.findUnique({
        where: { id: String(id) },
        select: {
          id: true,
          fullName: true,
          username: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          loginHistory: {
            orderBy: { loggedInAt: "desc" },
            take: 10
          }
        }
      });

      if (!user) return res.status(404).json({ message: "User not found" });

      return res.status(200).json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  if (req.method === "PUT") {
    try {
      const { fullName, username, email, role, password } = req.body;
      const existingUser = await prisma.user.findUnique({
        where: { id: String(id) }
      });

      if (!existingUser) {
        return res.status(404).json({ message: "User not found" });
      }
      const duplicateUser = await prisma.user.findFirst({
        where: {
          AND: [
            { id: { not: String(id) } },
            {
              OR: [
                { username },
                { email }
              ]
            }
          ]
        }
      });

      if (duplicateUser) {
        return res.status(400).json({ 
          message: duplicateUser.username === username 
            ? "Username already exists" 
            : "Email already exists" 
        });
      }

      const updateData: any = {
        fullName,
        username,
        email,
        role,
        updatedAt: new Date(),
      };
      if (password && password.trim() !== "") {
        const hashedPassword = await bcrypt.hash(password, 10);
        updateData.password = hashedPassword;
      }

      const updatedUser = await prisma.user.update({
        where: { id: String(id) },
        data: updateData,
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
        message: "User updated successfully", 
        user: updatedUser 
      });
    } catch (error) {
      console.error("Error updating user:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  if (req.method === "DELETE") {
    try {
      const deletedUser = await prisma.user.update({
        where: { id: String(id) },
        data: { status: false },
        select: {
          id: true,
          fullName: true,
          username: true,
          email: true,
        }
      });

      return res.status(200).json({ 
        message: "User deleted successfully", 
        user: deletedUser 
      });
    } catch (error) {
      console.error("Error deleting user:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  return res.status(405).json({ message: "Method not allowed" });
}