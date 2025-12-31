import { NextApiRequest, NextApiResponse } from "next";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") return res.status(405).json({ message: "Method not allowed" });

  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
    if (decoded.role !== "ADMIN") return res.status(403).json({ message: "Forbidden" });

    const sessions = await prisma.loginHistory.findMany({
      where: { active: true },
      orderBy: { loggedInAt: "desc" },
      take: 10,
    });

    const result = sessions.map((session) => ({
      device: session.device,
      loginTime: session.loggedInAt,
      active: session.active,
    }));

    res.status(200).json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
}
