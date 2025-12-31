import prisma from "@/lib/prisma";
import { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") return res.status(405).json({ message: "Method not allowed" });

  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: { 
        id: true, 
        fullName: true, 
        username: true,
        email: true, 
        role: true, 
        status: true, 
        createdAt: true,
        loginHistory: {
          where: { active: true },
          orderBy: { loggedInAt: "desc" },
          take: 1
        }
      }
    });

    return res.status(200).json(users);
  } catch (error) {
    console.error("Error fetching users:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}