import { NextApiRequest, NextApiResponse } from 'next'
import jwt from 'jsonwebtoken'
import { NotificationService } from '../services/notificationService'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const token = req.headers.authorization?.split(' ')[1]
    if (!token) {
      return res.status(401).json({ error: 'No token provided' })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { 
      userId: string; 
      role: string;
      username: string;
    }

    const details = await NotificationService.getDetailedNotifications()
    
    res.status(200).json(details)
  } catch (error) {
    console.error('Error fetching notification details:', error)
    
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ error: 'Invalid token' })
    }
    
    res.status(500).json({ error: 'Internal server error' })
  }
}