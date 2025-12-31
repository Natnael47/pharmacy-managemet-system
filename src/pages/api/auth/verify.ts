import { NextApiRequest, NextApiResponse } from "next"
import jwt from "jsonwebtoken"
import { getToken } from "next-auth/jwt"
import prisma from "../../../../lib/prisma"


export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    const token = req.headers.authorization?.split(" ")[1] || 
                 req.cookies.session_token

    if (!token) {
      return res.status(401).json({ error: "Not authenticated" })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as {
      userId: string
      email: string
      role: string
      fullname: string
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        fullName: true,
      }
    })

    if (!user) {
      return res.status(404).json({ error: "User not found" })
    }

    return res.status(200).json({ 
      user: {
        ...user,
        name: `${user.fullName} ${user.username}`.trim(),
        initials: `${user.username?.charAt(0) || ''}${user.email?.charAt(0) || ''}` || 
               user.username.slice(-2)
      }
    })
  } catch (error) {
    return res.status(401).json({ error: "Invalid token" })
  }
}