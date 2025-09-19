import { Server as SocketIOServer } from "socket.io"
import type { Server as HTTPServer } from "http"
import { verifyToken } from "@/lib/auth/jwt"
import { getDatabase } from "@/lib/mongodb"
import { ObjectId } from "mongodb"
import type { User } from "@/lib/models/User"
import type { Message } from "@/lib/models/Message"
import type { Conversation } from "@/lib/models/Conversation"

export interface SocketUser {
  userId: string
  username: string
  email: string
  socketId: string
}

const connectedUsers = new Map<string, SocketUser>()

export function initializeSocket(server: HTTPServer) {
  const io = new SocketIOServer(server, {
    cors: {
      origin: process.env.NODE_ENV === "production" ? false : ["http://localhost:3000"],
      methods: ["GET", "POST"],
    },
  })

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token
      if (!token) {
        return next(new Error("Authentication error"))
      }

      const payload = verifyToken(token)
      if (!payload) {
        return next(new Error("Invalid token"))
      }

      socket.data.user = payload
      next()
    } catch (error) {
      next(new Error("Authentication error"))
    }
  })

  io.on("connection", async (socket) => {
    const user = socket.data.user
    console.log(`[v0] User ${user.username} connected with socket ${socket.id}`)

    // Add user to connected users
    connectedUsers.set(user.userId, {
      ...user,
      socketId: socket.id,
    })

    // Update user online status in database
    try {
      const db = await getDatabase()
      const usersCollection = db.collection<User>("users")
      await usersCollection.updateOne(
        { _id: new ObjectId(user.userId) },
        {
          $set: {
            isOnline: true,
            lastSeen: new Date(),
            updatedAt: new Date(),
          },
        },
      )

      // Notify other users that this user is online
      socket.broadcast.emit("user_online", {
        userId: user.userId,
        username: user.username,
      })
    } catch (error) {
      console.error("Error updating user status:", error)
    }

    // Join user to their conversation rooms
    try {
      const db = await getDatabase()
      const conversationsCollection = db.collection<Conversation>("conversations")
      const userConversations = await conversationsCollection
        .find({
          participants: new ObjectId(user.userId),
        })
        .toArray()

      userConversations.forEach((conversation) => {
        socket.join(conversation._id!.toString())
      })
    } catch (error) {
      console.error("Error joining conversation rooms:", error)
    }

    // Handle joining a conversation
    socket.on("join_conversation", (conversationId: string) => {
      socket.join(conversationId)
      console.log(`[v0] User ${user.username} joined conversation ${conversationId}`)
    })

    // Handle leaving a conversation
    socket.on("leave_conversation", (conversationId: string) => {
      socket.leave(conversationId)
      console.log(`[v0] User ${user.username} left conversation ${conversationId}`)
    })

    // Handle sending messages
    socket.on(
      "send_message",
      async (data: {
        conversationId: string
        content: string
        type: "text" | "image" | "file"
        fileUrl?: string
        fileName?: string
        fileSize?: number
        isIncognito: boolean
      }) => {
        try {
          const db = await getDatabase()
          const messagesCollection = db.collection<Message>("messages")
          const conversationsCollection = db.collection<Conversation>("conversations")

          // Verify user is part of the conversation
          const conversation = await conversationsCollection.findOne({
            _id: new ObjectId(data.conversationId),
            participants: new ObjectId(user.userId),
          })

          if (!conversation) {
            socket.emit("error", { message: "Conversation not found or access denied" })
            return
          }

          // Create message
          const message: Message = {
            conversationId: new ObjectId(data.conversationId),
            senderId: new ObjectId(user.userId),
            content: data.content,
            type: data.type,
            fileUrl: data.fileUrl,
            fileName: data.fileName,
            fileSize: data.fileSize,
            isEncrypted: true, // Always encrypt in our app
            encryptionAlgorithm: "CRYSTALS-Kyber-768",
            isIncognito: data.isIncognito,
            timestamp: new Date(),
          }

          const result = await messagesCollection.insertOne(message)

          // Update conversation's last message
          await conversationsCollection.updateOne(
            { _id: new ObjectId(data.conversationId) },
            {
              $set: {
                lastMessage: {
                  content: data.content,
                  senderId: new ObjectId(user.userId),
                  timestamp: new Date(),
                },
                updatedAt: new Date(),
              },
            },
          )

          // Get the complete message with sender info
          const messageWithSender = {
            ...message,
            _id: result.insertedId,
            sender: {
              _id: new ObjectId(user.userId),
              username: user.username,
              avatar: undefined, // Will be populated from user data
            },
          }

          // Emit message to all participants in the conversation
          io.to(data.conversationId).emit("new_message", messageWithSender)

          console.log(`[v0] Message sent in conversation ${data.conversationId}`)
        } catch (error) {
          console.error("Error sending message:", error)
          socket.emit("error", { message: "Failed to send message" })
        }
      },
    )

    // Handle typing indicators
    socket.on("typing_start", (data: { conversationId: string }) => {
      socket.to(data.conversationId).emit("user_typing", {
        userId: user.userId,
        username: user.username,
        conversationId: data.conversationId,
      })
    })

    socket.on("typing_stop", (data: { conversationId: string }) => {
      socket.to(data.conversationId).emit("user_stop_typing", {
        userId: user.userId,
        conversationId: data.conversationId,
      })
    })

    // Handle message read receipts
    socket.on("mark_messages_read", async (data: { conversationId: string }) => {
      try {
        const db = await getDatabase()
        const messagesCollection = db.collection("messageReads")

        // Mark messages as read for this user
        await messagesCollection.updateMany(
          {
            conversationId: new ObjectId(data.conversationId),
            userId: new ObjectId(user.userId),
          },
          {
            $set: {
              readAt: new Date(),
            },
          },
          { upsert: true },
        )

        // Notify other participants
        socket.to(data.conversationId).emit("messages_read", {
          userId: user.userId,
          conversationId: data.conversationId,
        })
      } catch (error) {
        console.error("Error marking messages as read:", error)
      }
    })

    // Handle disconnect
    socket.on("disconnect", async () => {
      console.log(`[v0] User ${user.username} disconnected`)

      // Remove from connected users
      connectedUsers.delete(user.userId)

      // Update user offline status
      try {
        const db = await getDatabase()
        const usersCollection = db.collection<User>("users")
        await usersCollection.updateOne(
          { _id: new ObjectId(user.userId) },
          {
            $set: {
              isOnline: false,
              lastSeen: new Date(),
              updatedAt: new Date(),
            },
          },
        )

        // Notify other users that this user is offline
        socket.broadcast.emit("user_offline", {
          userId: user.userId,
          username: user.username,
        })
      } catch (error) {
        console.error("Error updating user offline status:", error)
      }
    })
  })

  return io
}

export function getConnectedUsers(): Map<string, SocketUser> {
  return connectedUsers
}
