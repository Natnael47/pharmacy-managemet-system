"use client"

import { useAuth } from "@/components/auth-provider"

export function useAuthFetch() {
  const { accessToken } = useAuth()

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const headers = {
      "Content-Type": "application/json",
      ...options.headers,
      ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
    }

    const response = await fetch(url, {
      ...options,
      headers,
    })

    if (response.status === 401) {
      console.warn("Unauthorized access, token might be expired")
    }

    return response
  }

  return { authFetch }
}