"use client"

import { ProtectedLayout } from "@/components/layout/protected-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/components/auth-provider"
import {
  DollarSign,
  Package,
  ShoppingCart,
  TrendingUp,
  AlertTriangle,
  Users,
  BarChart3,
  Smartphone,
  Tablet,
  Monitor,
  RefreshCw,
} from "lucide-react"
import { useEffect, useState } from "react"
import Link from "next/link"

interface DashboardData {
  todaySales: number
  todayProfit: number
  totalProducts: number
  lowStockItems: number
  totalCustomers?: number
  monthlyGrowth?: number
}

interface LowStockItem {
  medicineName: string
  threshold: number
  remaining: number
}

interface RecentSale {
  invoice: string
  cashierName: string
  total: number
  timeAgo: string
}

interface DeviceSession {
  device: string
  loginTime: string
  active: boolean
}

export default function DashboardPage() {
  const { user, accessToken } = useAuth()
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)
  const [lowStockItems, setLowStockItems] = useState<LowStockItem[]>([])
  const [recentSales, setRecentSales] = useState<RecentSale[]>([])
  const [deviceSessions, setDeviceSessions] = useState<DeviceSession[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchDashboardData = async () => {
    if (!accessToken) return

    try {
      setRefreshing(true)
      
      const summaryResponse = await fetch('/api/admin/reports/today-summary', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      })

      if (summaryResponse.ok) {
        const summaryData = await summaryResponse.json()
        setDashboardData({
          todaySales: summaryData.totalSales || 0,
          todayProfit: summaryData.totalProfit || 0,
          totalProducts: summaryData.totalProducts || 0,
          lowStockItems: summaryData.lowStockAlert || 0,
          totalCustomers: 156, 
          monthlyGrowth: 12.5
        })
      }

const recentSalesResponse = await fetch('/api/admin/reports/recent-sales', {
  headers: {
    'Authorization': `Bearer ${accessToken}`
  }
})

if (recentSalesResponse.ok) {
  const salesData = await recentSalesResponse.json()
  setRecentSales(salesData.slice(0, 3))
}

if (user?.role === 'ADMIN') {
  const lowStockResponse = await fetch('/api/admin/reports/low-stock', {
    headers: {
      'Authorization': `Bearer ${accessToken}`
    }
  })

  if (lowStockResponse.ok) {
    const lowStockData = await lowStockResponse.json()
    setLowStockItems(lowStockData.slice(0, 3))
  }

  const sessionsResponse = await fetch('/api/admin/reports/active-sessions', {
    headers: {
      'Authorization': `Bearer ${accessToken}`
    }
  })

  if (sessionsResponse.ok) {
    const sessionsData = await sessionsResponse.json()
    setDeviceSessions(sessionsData.slice(0, 3))
  }
}

    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
  }, [accessToken, user?.role])

  const handleRefresh = () => {
    fetchDashboardData()
  }

  if (loading) {
    return (
      <ProtectedLayout>
        <div className="flex items-center justify-center min-h-screen">
          <RefreshCw className="h-8 w-8 animate-spin" />
        </div>
      </ProtectedLayout>
    )
  }

  const getDeviceIcon = (deviceType: string) => {
    const device = deviceType.toLowerCase()
    if (device.includes('mobile') || device.includes('phone')) {
      return <Smartphone className="h-5 w-5 text-green-600" />
    } else if (device.includes('tablet')) {
      return <Tablet className="h-5 w-5 text-green-600" />
    } else {
      return <Monitor className="h-5 w-5 text-purple-600" />
    }
  }

  return (
    <ProtectedLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600">Welcome back, {user?.fullName}</p>
          </div>
          <Button onClick={handleRefresh} disabled={refreshing} variant="outline">
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Link href="/today-sales">
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Today's Sales</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ETB {dashboardData?.todaySales?.toLocaleString() || '0'}
                </div>
                <p className="text-xs text-muted-foreground">Click to view detailed report</p>
              </CardContent>
            </Card>
          </Link>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Profit</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ETB {dashboardData?.todayProfit?.toLocaleString() || '0'}
              </div>
              <p className="text-xs text-muted-foreground">+8% from yesterday</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Products</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboardData?.totalProducts || '0'}</div>
              <p className="text-xs text-muted-foreground">Active inventory items</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Low Stock Alert</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {dashboardData?.lowStockItems || '0'}
              </div>
              <p className="text-xs text-muted-foreground">Items need restocking</p>
            </CardContent>
          </Card>
        </div>

        {/* Admin-only sections */}
        {user?.role === "ADMIN" && (
          <>
            {/* Active Device Sessions */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Smartphone className="mr-2 h-5 w-5" />
                  Active Device Sessions
                </CardTitle>
                <CardDescription>Manage your active login sessions across devices</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {deviceSessions.length > 0 ? (
                    deviceSessions.map((session, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          {getDeviceIcon(session.device)}
                          <div>
                            <p className="text-sm font-medium capitalize">
                              {session.device || 'Desktop Device'}
                            </p>
                            <p className="text-xs text-gray-500">
                              Login: {new Date(session.loginTime).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <Badge variant={session.active ? "default" : "secondary"}>
                          {session.active ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-gray-500 py-4">No active sessions</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Sales */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Sales</CardTitle>
                  <CardDescription>Latest transactions from today</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recentSales.length > 0 ? (
                      recentSales.map((sale) => (
                        <div key={sale.invoice} className="flex items-center justify-between">
                          <div>
                            <p className="font-medium"> INV-{sale.invoice.slice(-4)}</p>
                            <p className="text-sm text-gray-600">Cashier: {sale.cashierName}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-medium">ETB {sale.total}</p>
                            <p className="text-sm text-gray-600">{sale.timeAgo}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-gray-500 py-4">No recent sales</p>
                    )}
                  </div>
                  <Button variant="outline" className="w-full mt-4">
                    <ShoppingCart className="mr-2 h-4 w-4" />
                    View All Sales
                  </Button>
                </CardContent>
              </Card>

              {/* Low Stock Items */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <AlertTriangle className="mr-2 h-5 w-5 text-red-500" />
                    Low Stock Alert
                  </CardTitle>
                  <CardDescription>Items that need immediate attention</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {lowStockItems.length > 0 ? (
                      lowStockItems.map((item, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{item.medicineName}</p>
                            <p className="text-sm text-gray-600">Threshold: {item.threshold}</p>
                          </div>
                          <Badge variant="destructive">{item.remaining} left</Badge>
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-gray-500 py-4">No low stock items</p>
                    )}
                  </div>
                  <Link href="/inventory">
                  <Button variant="outline" className="w-full mt-4">
                    <Package className="mr-2 h-4 w-4" />
                    Manage Inventory
                  </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {/* Cashier-only simplified view */}
        {user?.role === "CHAHIER" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Sales for Cashier */}
           <Card>
                <CardHeader>
                  <CardTitle>Recent Sales</CardTitle>
                  <CardDescription>Latest transactions from today</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recentSales.length > 0 ? (
                      recentSales.map((sale) => (
                        <div key={sale.invoice} className="flex items-center justify-between">
                          <div>
                            <p className="font-medium"> INV-{sale.invoice.slice(-4)}</p>
                            <p className="text-sm text-gray-600">Cashier: {sale.cashierName}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-medium">ETB {sale.total}</p>
                            <p className="text-sm text-gray-600">{sale.timeAgo}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-gray-500 py-4">No recent sales</p>
                    )}
                  </div>
                  <Button variant="outline" className="w-full mt-4">
                    <ShoppingCart className="mr-2 h-4 w-4" />
                    View All Sales
                  </Button>
                </CardContent>
              </Card>

            {/* Quick Actions for Cashier */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Frequently used features</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-4">
                  <Link href="/pos">
            <Button className="h-20 flex-col w-full">
              <ShoppingCart className="h-6 w-6 mb-2" />
              New Sale
            </Button>
          </Link>
                   <Link href="/inventory">
            <Button variant="outline" className="h-20 flex-col w-full">
              <Package className="h-6 w-6 mb-2" />
              Check Inventory 
            </Button>
          </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

      {user?.role === "ADMIN" && (
  <div className="space-y-6">
    {/* Quick Actions for Admin Only */}
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
        <CardDescription>Frequently used features</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* New Sale */}
          <Link href="/pos">
            <Button className="h-20 flex-col w-full">
              <ShoppingCart className="h-6 w-6 mb-2" />
              New Sale
            </Button>
          </Link>

          {/* Add Product */}
          <Link href="/inventory">
            <Button variant="outline" className="h-20 flex-col w-full">
              <Package className="h-6 w-6 mb-2" />
              Add Product
            </Button>
          </Link>

          {/* Today's Sales Report */}
          <Link href="/today-sales">
            <Button variant="outline" className="h-20 flex-col w-full">
              <TrendingUp className="h-6 w-6 mb-2" />
              Today's Sales
            </Button>
          </Link>

          {/* View Reports */}
          <Link href="/reports">
            <Button variant="outline" className="h-20 flex-col w-full">
              <BarChart3 className="h-6 w-6 mb-2" />
              View Reports
            </Button>
          </Link>

          {/* Manage Users */}
          <Link href="/users">
            <Button variant="outline" className="h-20 flex-col w-full">
              <Users className="h-6 w-6 mb-2" />
              Manage Users
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  </div>
)}
 
      </div>
    </ProtectedLayout>
  )
}