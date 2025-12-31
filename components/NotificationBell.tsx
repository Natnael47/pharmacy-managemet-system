"use client"

import { useState, useEffect } from 'react'
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAuth } from './auth-provider'
import { BellIcon, AlertTriangle, AlertCircle, Info, Package } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useRouter } from 'next/navigation'

interface NotificationCounts {
  total: number
  expired: number
  expiringSoon: number
  lowStock: number
  outOfStock: number
}

interface NotificationDetails {
  expired: {
    count: number
    items: Array<{
      id: string
      medicineName: string
      expiryDate: string
      stockQuantity: number
      batchNumber: string
    }>
  }
  expiringSoon: {
    count: number
    items: Array<{
      id: string
      medicineName: string
      expiryDate: string
      stockQuantity: number
      batchNumber: string
    }>
  }
  lowStock: {
    count: number
    items: Array<{
      id: string
      medicineName: string
      stockQuantity: number
      lowStockAlert: number | null
      salePrice: number
    }>
  }
  outOfStock: {
    count: number
    items: Array<{
      id: string
      medicineName: string
      stockQuantity: number
      supplier: string | null
    }>
  }
}

export default function NotificationBell() {
  const { user, accessToken } = useAuth()
  const router = useRouter()
  const [counts, setCounts] = useState<NotificationCounts>({
    total: 0,
    expired: 0,
    expiringSoon: 0,
    lowStock: 0,
    outOfStock: 0
  })
  const [details, setDetails] = useState<NotificationDetails | null>(null)
  const [loading, setLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (user && accessToken) {
      fetchNotificationCounts()
      
      const interval = setInterval(fetchNotificationCounts, 30000)
      return () => clearInterval(interval)
    } else {
      setCounts({
        total: 0,
        expired: 0,
        expiringSoon: 0,
        lowStock: 0,
        outOfStock: 0
      })
      setDetails(null)
    }
  }, [user, accessToken])

  const fetchNotificationCounts = async () => {
    if (!accessToken || !user) {
      console.log('No access token or user, skipping notification fetch')
      return
    }
    
    try {
      const response = await fetch('/api/notifications/count', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        console.log('Notification counts:', data)
        setCounts(data)
      } else if (response.status === 401) {
        console.log('Unauthorized access to notifications')
        setCounts({
          total: 0,
          expired: 0,
          expiringSoon: 0,
          lowStock: 0,
          outOfStock: 0
        })
      }
    } catch (error) {
      console.error('Error fetching notification counts:', error)
    }
  }

  const fetchNotificationDetails = async () => {
    if (!accessToken || !user) {
      console.log('No access token or user, skipping notification details')
      return
    }
    
    setLoading(true)
    try {
      const response = await fetch('/api/notifications/details', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setDetails(data)
      } else if (response.status === 401) {
        console.log('Unauthorized access to notification details')
        setDetails(null)
      }
    } catch (error) {
      console.error('Error fetching notification details:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenChange = (open: boolean) => {
    if (!user || !accessToken) {
      console.log('User not authenticated, cannot open notifications')
      return
    }
    
    setIsOpen(open)
    if (open && !details) {
      fetchNotificationDetails()
    }
  }

  const handleViewInventory = () => {
    setIsOpen(false)
    setTimeout(() => {
      router.push('/inventory')
    }, 100)
  }

  const markAllAsRead = async () => {
    if (!user || !accessToken) {
      console.log('User not authenticated, cannot mark notifications as read')
      return
    }
  
    
    setDismissed(true)
    setCounts({
      total: 0,
      expired: 0,
      expiringSoon: 0,
      lowStock: 0,
      outOfStock: 0
    })
    setDetails(null)

    setIsOpen(false)

    setTimeout(() => {
      setDismissed(false)
      if (user && accessToken) {
        fetchNotificationCounts()
      }
    }, 2000)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const getDaysUntilExpiry = (expiryDate: string) => {
    const today = new Date()
    const expiry = new Date(expiryDate)
    const diffTime = expiry.getTime() - today.getTime()
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  }
  if (!user || !accessToken) {
    return null
  }

  const displayCounts = dismissed ? {
    total: 0,
    expired: 0,
    expiringSoon: 0,
    lowStock: 0,
    outOfStock: 0
  } : counts

  return (
    <div className="relative">
      <DropdownMenu open={isOpen} onOpenChange={handleOpenChange}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="relative h-10 w-10">
            <BellIcon className="h-5 w-5" />
            {displayCounts.total > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center">
                <Badge 
                  variant="destructive" 
                  className="h-5 w-5 min-w-5 rounded-full p-0 flex items-center justify-center text-xs font-medium"
                >
                  {displayCounts.total > 99 ? "99+" : displayCounts.total}
                </Badge>
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-96 max-h-96 overflow-y-auto">
          <DropdownMenuLabel className="flex justify-between items-center">
            <span>Notifications</span>
            {displayCounts.total > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="text-xs h-auto p-1"
              >
                
              </Button>
            )}
          </DropdownMenuLabel>
          
          <DropdownMenuSeparator />

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600"></div>
            </div>
          ) : displayCounts.total === 0 ? (
            <div className="text-center py-6 text-gray-500">
              <BellIcon className="h-8 w-8 mx-auto mb-2 text-gray-400" />
              <p>No notifications</p>
              <p className="text-sm mt-1">Everything looks good!</p>
            </div>
          ) : (
            <div className="space-y-2 p-1">
              {/* Expired Items */}
              {details?.expired && details.expired.count > 0 && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-semibold text-red-800">Expired Items</span>
                      </div>
                      <div className="space-y-2">
                        {details.expired.items.slice(0, 3).map((item) => (
                          <div key={item.id} className="text-sm">
                            <div className="font-medium text-red-700">{item.medicineName}</div>
                            <div className="text-red-600 text-xs">
                              Batch: {item.batchNumber} • Expired: {formatDate(item.expiryDate)}
                            </div>
                          </div>
                        ))}
                        {details.expired.count > 3 && (
                          <div className="text-xs text-red-600 font-medium">
                            +{details.expired.count - 3} more expired items
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Expiring Soon */}
              {details?.expiringSoon && details.expiringSoon.count > 0 && (
                <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-orange-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-semibold text-orange-800">Expiring Soon</span>
                      </div>
                      <div className="space-y-2">
                        {details.expiringSoon.items.slice(0, 3).map((item) => (
                          <div key={item.id} className="text-sm">
                            <div className="font-medium text-orange-700">{item.medicineName}</div>
                            <div className="text-orange-600 text-xs">
                              Batch: {item.batchNumber} • 
                              Expires in {getDaysUntilExpiry(item.expiryDate)} days
                            </div>
                          </div>
                        ))}
                        {details.expiringSoon.count > 3 && (
                          <div className="text-xs text-orange-600 font-medium">
                            +{details.expiringSoon.count - 3} more expiring soon
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Low Stock */}
              {details?.lowStock && details.lowStock.count > 0 && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <Info className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-semibold text-yellow-800">Low Stock</span>
                      </div>
                      <div className="space-y-2">
                        {details.lowStock.items.slice(0, 3).map((item) => (
                          <div key={item.id} className="text-sm">
                            <div className="font-medium text-yellow-700">{item.medicineName}</div>
                            <div className="text-yellow-600 text-xs">
                              Stock: {item.stockQuantity} • 
                              Alert at: {item.lowStockAlert || 'N/A'}
                            </div>
                          </div>
                        ))}
                        {details.lowStock.count > 3 && (
                          <div className="text-xs text-yellow-600 font-medium">
                            +{details.lowStock.count - 3} more low stock items
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Out of Stock */}
              {details?.outOfStock && details.outOfStock.count > 0 && (
                <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <Package className="h-5 w-5 text-purple-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-semibold text-purple-800">Out of Stock</span>
                      </div>
                      <div className="space-y-2">
                        {details.outOfStock.items.slice(0, 3).map((item) => (
                          <div key={item.id} className="text-sm">
                            <div className="font-medium text-purple-700">{item.medicineName}</div>
                            <div className="text-purple-600 text-xs">
                              Supplier: {item.supplier || 'Not specified'}
                            </div>
                          </div>
                        ))}
                        {details.outOfStock.count > 3 && (
                          <div className="text-xs text-purple-600 font-medium">
                            +{details.outOfStock.count - 3} more out of stock
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {displayCounts.total > 0 && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={handleViewInventory}
                className="text-center justify-center cursor-pointer text-green-600 font-medium"
              >
                View Inventory Details
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}