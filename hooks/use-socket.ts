"use client"

import type React from "react"

import { useEffect, useRef, useState } from "react"
import { socketManager, type SocketEvents } from "@/lib/socket/client"
import type { Socket } from "socket.io-client"

export function useSocket(token?: string) {
  const [isConnected, setIsConnected] = useState(false)
  const [socket, setSocket] = useState<Socket | null>(null)

  useEffect(() => {
    if (!token) return

    const socketInstance = socketManager.connect(token)
    setSocket(socketInstance)

    const handleConnect = () => setIsConnected(true)
    const handleDisconnect = () => setIsConnected(false)

    socketInstance.on("connect", handleConnect)
    socketInstance.on("disconnect", handleDisconnect)

    // Set initial connection state
    setIsConnected(socketInstance.connected)

    return () => {
      socketInstance.off("connect", handleConnect)
      socketInstance.off("disconnect", handleDisconnect)
    }
  }, [token])

  return {
    socket,
    isConnected,
    socketManager,
  }
}

export function useSocketEvent<K extends keyof SocketEvents>(
  event: K,
  callback: SocketEvents[K],
  deps: React.DependencyList = [],
) {
  const callbackRef = useRef(callback)
  callbackRef.current = callback

  useEffect(() => {
    const socket = socketManager.getSocket()
    if (!socket) return

    const handler = (...args: any[]) => {
      callbackRef.current(...args)
    }

    socket.on(event, handler)

    return () => {
      socket.off(event, handler)
    }
  }, [event, ...deps])
}
