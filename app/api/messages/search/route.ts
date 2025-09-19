import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { ObjectId } from "mongodb"
import type { Message, MessageWithSender } from "@/lib/models/Message"
import type { User } from "@/lib/models/User"

async function handler(req: AuthenticatedRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const query = searchParams.get("q")
    const conversationId = searchParams.get("conversationId")
    const limit = Number.parseInt(searchParams.get("limit") || "20")

    if (!query || query.trim().length < 2) {
      return NextResponse.json({ error: "Search query must be at least 2 characters" }, { status: 400 })
    }

    const db = await getDatabase()
    const messagesCollection = db.collection<Message>("messages")
    const conversationsCollection = db.collection("conversations")
    const usersCollection = db.collection<User>("users")

    // Build search query
    const searchQuery: any = {
      content: { $regex: query, $options: "i" },
    }

    // If specific conversation, add filter
    if (conversationId && ObjectId.isValid(conversationId)) {
      // Verify user has access to this conversation
      const conversation = await conversationsCollection.findOne({
        _id: new ObjectId(conversationId),
        participants: new ObjectId(req.user.userId),
      })

      if (!conversation) {
        return NextResponse.json({ error: "Conversation not found" }, { status: 404 })
      }

      searchQuery.conversationId = new ObjectId(conversationId)
    } else {
      // Search across all conversations user has access to
      const userConversations = await conversationsCollection
        .find({ participants: new ObjectId(req.user.userId) }, { projection: { _id: 1 } })
        .toArray()

      const conversationIds = userConversations.map((conv) => conv._id)
      searchQuery.conversationId = { $in: conversationIds }
    }

    // Search messages
    const messages = await messagesCollection.find(searchQuery).sort({ timestamp: -1 }).limit(limit).toArray()

    // Get sender details
    const senderIds = [...new Set(messages.map((msg) => msg.senderId.toString()))]
    const senders = await usersCollection
      .find(
        { _id: { $in: senderIds.map((id) => new ObjectId(id)) } },
        { projection: { password: 0, privateKey: 0, email: 0 } },
      )
      .toArray()

    const sendersMap = new Map(senders.map((sender) => [sender._id!.toString(), sender]))

    // Combine messages with sender info
    const messagesWithSenders: MessageWithSender[] = messages.map((message) => ({
      ...message,
      sender: {
        _id: message.senderId,
        username: sendersMap.get(message.senderId.toString())?.username || "Unknown",
        avatar: sendersMap.get(message.senderId.toString())?.avatar,
      },
    }))

    return NextResponse.json({
      messages: messagesWithSenders,
      total: messages.length,
    })
  } catch (error) {
    console.error("Search messages error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export const GET = withAuth(handler)
