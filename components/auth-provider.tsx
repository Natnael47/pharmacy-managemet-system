"use client"

import React, { createContext, useContext, useEffect, useState } from "react"
import { useRouter } from "next/navigation"

interface User {
  id: string
  username: string
  role: "ADMIN" | "CHAHIER"
  fullName: string
  email: string
  currentDevice?: any
  activeSessions?: any[]
}

interface AuthContextType {
  user: User | null
  accessToken: string | null
  login: (username: string, password: string) => Promise<boolean>
  logout: () => Promise<void>
  isLoading: boolean
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    checkAuthStatus()
  }, [])

  const checkAuthStatus = () => {
    try {
      const storedUser = localStorage.getItem("pharmacy_user")
      const storedToken = localStorage.getItem("pharmacy_token")
      
      console.log("Auth check - Stored user:", storedUser ? "exists" : "none")
      console.log("Auth check - Stored token:", storedToken ? "exists" : "none")

      if (storedUser && storedUser !== "undefined" && storedToken) {
        try {
          const userData = JSON.parse(storedUser)
          setUser(userData)
          setAccessToken(storedToken)
          console.log("Auth check - User authenticated:", userData.username)
        } catch (error) {
          console.error("Error parsing stored user data:", error)
          clearAuthData()
        }
      } else {
        console.log("Auth check - No valid auth data found")
        clearAuthData()
      }
    } catch (error) {
      console.error("Auth check error:", error)
      clearAuthData()
    } finally {
      setIsLoading(false)
    }
  }

  const clearAuthData = () => {
    localStorage.removeItem("pharmacy_user")
    localStorage.removeItem("pharmacy_token")
    setUser(null)
    setAccessToken(null)
  }

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      })

      if (!res.ok) return false

      const data = await res.json()
      setUser(data.data)
      setAccessToken(data.accessToken)
      localStorage.setItem("pharmacy_user", JSON.stringify(data.data))
      localStorage.setItem("pharmacy_token", data.accessToken)

      console.log("Login successful, token stored")
      router.push("/dashboard")
      return true
    } catch (error) {
      console.error("Login error:", error)
      return false
    }
  }

  const logout = async () => {
    try {
      if (accessToken) {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { "Authorization": `Bearer ${accessToken}` },
        })
      }
    } catch (error) {
      console.error("Logout error:", error)
    } finally {
      clearAuthData()
      router.push("/login")
    }
  }

  const value: AuthContextType = {
    user,
    accessToken,
    login,
    logout,
    isLoading,
    isAuthenticated: !!user && !!accessToken,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within AuthProvider")
  return context
}