import { NextApiRequest, NextApiResponse } from 'next'
import jwt from 'jsonwebtoken'
import { NotificationService } from '../services/notificationService'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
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

    if (req.method === 'GET') {
      const notifications = await NotificationService.getUserNotifications(decoded.userId)
      res.status(200).json(notifications)
    } 
    else if (req.method === 'PUT') {
      const { action, recipientId } = req.body
      
      if (action === 'mark-all-read') {
        await NotificationService.markAllAsRead(decoded.userId)
        res.status(200).json({ message: 'All notifications marked as read' })
      } 
      else if (action === 'mark-read' && recipientId) {
        await NotificationService.markAsRead(recipientId)
        res.status(200).json({ message: 'Notification marked as read' })
      } 
      else {
        res.status(400).json({ error: 'Invalid action' })
      }
    } 
    else {
      res.status(405).json({ error: 'Method not allowed' })
    }
  } catch (error) {
    console.error('Error handling user notifications:', error)
    
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ error: 'Invalid token' })
    }
    
    res.status(500).json({ error: 'Internal server error' })
  }
}