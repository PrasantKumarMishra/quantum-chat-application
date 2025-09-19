"use client"

import { io, type Socket } from "socket.io-client"
import type { MessageWithSender } from "@/lib/models/Message"

export interface SocketEvents {
  // Connection events
  connect: () => void
  disconnect: () => void
  user_online: (data: { userId: string; username: string }) => void
  user_offline: (data: { userId: string; username: string }) => void

  // Message events
  new_message: (message: MessageWithSender) => void
  message_sent: (data: { tempId: string; message: MessageWithSender }) => void
  message_error: (data: { tempId: string; error: string }) => void

  // Typing events
  user_typing: (data: { userId: string; username: string; conversationId: string }) => void
  user_stop_typing: (data: { userId: string; conversationId: string }) => void

  // Read receipts
  messages_read: (data: { userId: string; conversationId: string }) => void

  // Error events
  error: (data: { message: string }) => void
}

class SocketManager {
  private socket: Socket | null = null
  private token: string | null = null

  connect(token: string): Socket {
    if (this.socket?.connected) {
      return this.socket
    }

    this.token = token
    this.socket = io(process.env.NODE_ENV === "production" ? "" : "http://localhost:3000", {
      auth: {
        token,
      },
      autoConnect: true,
    })

    this.socket.on("connect", () => {
      console.log("[v0] Connected to socket server")
    })

    this.socket.on("disconnect", () => {
      console.log("[v0] Disconnected from socket server")
    })

    this.socket.on("error", (error) => {
      console.error("[v0] Socket error:", error)
    })

    return this.socket
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
  }

  getSocket(): Socket | null {
    return this.socket
  }

  // Message methods
  sendMessage(data: {
    conversationId: string
    content: string
    type: "text" | "image" | "file"
    fileUrl?: string
    fileName?: string
    fileSize?: number
    isIncognito: boolean
    tempId?: string
  }): void {
    if (!this.socket) {
      throw new Error("Socket not connected")
    }

    this.socket.emit("send_message", data)
  }

  // Conversation methods
  joinConversation(conversationId: string): void {
    if (!this.socket) return
    this.socket.emit("join_conversation", conversationId)
  }

  leaveConversation(conversationId: string): void {
    if (!this.socket) return
    this.socket.emit("leave_conversation", conversationId)
  }

  // Typing indicators
  startTyping(conversationId: string): void {
    if (!this.socket) return
    this.socket.emit("typing_start", { conversationId })
  }

  stopTyping(conversationId: string): void {
    if (!this.socket) return
    this.socket.emit("typing_stop", { conversationId })
  }

  // Read receipts
  markMessagesRead(conversationId: string): void {
    if (!this.socket) return
    this.socket.emit("mark_messages_read", { conversationId })
  }

  // Event listeners
  on<K extends keyof SocketEvents>(event: K, callback: SocketEvents[K]): void {
    if (!this.socket) return
    this.socket.on(event, callback)
  }

  off<K extends keyof SocketEvents>(event: K, callback?: SocketEvents[K]): void {
    if (!this.socket) return
    this.socket.off(event, callback)
  }
}

// Singleton instance
export const socketManager = new SocketManager()
