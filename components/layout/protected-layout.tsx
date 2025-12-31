"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { Sidebar } from "./sidebar"
import { Loader2 } from "lucide-react"
import { Smartphone, Tablet, Monitor } from "lucide-react"
import NotificationBell from "../NotificationBell"

interface TodayStats {
  totalSales: number
  totalProfit: number
  totalProducts: number
  lowStockAlert: number
}

export function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, accessToken } = useAuth()
  const router = useRouter()
  const [todayStats, setTodayStats] = useState<TodayStats | null>(null)
  const [loadingStats, setLoadingStats] = useState(false)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login")
    }
  }, [user, isLoading, router])
  useEffect(() => {
    if (user && accessToken) {
      fetchTodayStats()
    }
  }, [user, accessToken])

  const fetchTodayStats = async () => {
    if (!accessToken) return
    
    try {
      setLoadingStats(true)
      const response = await fetch("/api/admin/reports/today-summary", {
        headers: {
          "Authorization": `Bearer ${accessToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setTodayStats(data)
      }
    } catch (error) {
      console.error("Error fetching today's stats:", error)
    } finally {
      setLoadingStats(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      {/* Top Navigation Bar */}
      <div className="md:ml-64">
        <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <div className="flex flex-col">
              
              {todayStats && (
                <div className="flex items-center space-x-4 mt-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-gray-500">Today Sale:</span>
                    <span className="text-sm font-medium text-green-600">
                      ETB {todayStats.totalSales.toFixed(2)}
                    </span>
                  </div>
                 
                </div>
              )}
              {loadingStats && (
                <div className="flex items-center space-x-2 mt-1">
                  <Loader2 className="h-3 w-3 animate-spin text-gray-400" />
                </div>
              )}
            </div>
            
            {user?.currentDevice && (
              <div className="flex items-center text-sm text-gray-500">
                {user.currentDevice.type === "mobile" && <Smartphone className="h-4 w-4 mr-1" />}
                {user.currentDevice.type === "tablet" && <Tablet className="h-4 w-4 mr-1" />}
                {user.currentDevice.type === "desktop" && <Monitor className="h-4 w-4 mr-1" />}
                <span className="capitalize">{user.currentDevice.type}</span>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-4">
            {/* Notification Bell - Only show when user is authenticated */}
            {user && accessToken && <NotificationBell />}

            {/* User Info */}
            <div className="flex items-center space-x-2">
              <div className="bg-green-600 rounded-full h-8 w-8 flex items-center justify-center">
                <span className="text-sm font-medium text-white">{user?.fullName.charAt(0)}</span>
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{user?.fullName}</p>
                <p className="text-xs text-gray-500 capitalize">{user?.role.replace("_", " ")}</p>
              </div>
            </div>
          </div>
        </div>

        <main className="p-6">{children}</main>
      </div>
    </div>
  )
}