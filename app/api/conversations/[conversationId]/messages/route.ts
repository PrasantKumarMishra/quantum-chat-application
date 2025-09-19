import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { ObjectId } from "mongodb"
import type { Message, MessageWithSender } from "@/lib/models/Message"
import type { User } from "@/lib/models/User"

// Get messages for a conversation
async function getHandler(req: AuthenticatedRequest, { params }: { params: { conversationId: string } }) {
  try {
    const { conversationId } = params
    const { searchParams } = new URL(req.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const before = searchParams.get("before") // For pagination

    if (!ObjectId.isValid(conversationId)) {
      return NextResponse.json({ error: "Invalid conversation ID" }, { status: 400 })
    }

    const db = await getDatabase()
    const conversationsCollection = db.collection("conversations")
    const messagesCollection = db.collection<Message>("messages")
    const usersCollection = db.collection<User>("users")

    // Verify user is participant in conversation
    const conversation = await conversationsCollection.findOne({
      _id: new ObjectId(conversationId),
      participants: new ObjectId(req.user.userId),
    })

    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 })
    }

    // Build query
    const query: any = {
      conversationId: new ObjectId(conversationId),
    }

    // Add pagination
    if (before) {
      query.timestamp = { $lt: new Date(before) }
    }

    // Get messages with pagination
    const messages = await messagesCollection.find(query).sort({ timestamp: -1 }).limit(limit).toArray()

    // Get unique sender IDs
    const senderIds = [...new Set(messages.map((msg) => msg.senderId.toString()))]

    // Get sender details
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

    // Reverse to get chronological order
    messagesWithSenders.reverse()

    return NextResponse.json({
      messages: messagesWithSenders,
      hasMore: messages.length === limit,
      nextCursor: messages.length > 0 ? messages[messages.length - 1].timestamp.toISOString() : null,
    })
  } catch (error) {
    console.error("Get messages error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// Send a message (alternative to Socket.io)
async function postHandler(req: AuthenticatedRequest, { params }: { params: { conversationId: string } }) {
  try {
    const { conversationId } = params
    const { content, type, fileUrl, fileName, fileSize, isIncognito } = await req.json()

    if (!ObjectId.isValid(conversationId)) {
      return NextResponse.json({ error: "Invalid conversation ID" }, { status: 400 })
    }

    if (!content && !fileUrl) {
      return NextResponse.json({ error: "Message content or file is required" }, { status: 400 })
    }

    const db = await getDatabase()
    const conversationsCollection = db.collection("conversations")
    const messagesCollection = db.collection<Message>("messages")

    // Verify user is participant
    const conversation = await conversationsCollection.findOne({
      _id: new ObjectId(conversationId),
      participants: new ObjectId(req.user.userId),
    })

    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 })
    }

    // Create message
    const message: Message = {
      conversationId: new ObjectId(conversationId),
      senderId: new ObjectId(req.user.userId),
      content: content || "",
      type: type || "text",
      fileUrl,
      fileName,
      fileSize,
      isEncrypted: true,
      encryptionAlgorithm: "CRYSTALS-Kyber-768",
      isIncognito: Boolean(isIncognito),
      timestamp: new Date(),
    }

    const result = await messagesCollection.insertOne(message)

    // Update conversation's last message
    await conversationsCollection.updateOne(
      { _id: new ObjectId(conversationId) },
      {
        $set: {
          lastMessage: {
            content: content || fileName || "File",
            senderId: new ObjectId(req.user.userId),
            timestamp: new Date(),
          },
          updatedAt: new Date(),
        },
      },
    )

    return NextResponse.json({
      message: {
        ...message,
        _id: result.insertedId,
      },
    })
  } catch (error) {
    console.error("Send message error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export const GET = withAuth(getHandler)
export const POST = withAuth(postHandler)
