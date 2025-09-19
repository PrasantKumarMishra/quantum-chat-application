import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { ObjectId } from "mongodb"
import type { Conversation, ConversationWithDetails } from "@/lib/models/Conversation"
import type { User } from "@/lib/models/User"

// Get all conversations for the current user
async function getHandler(req: AuthenticatedRequest) {
  try {
    const db = await getDatabase()
    const conversationsCollection = db.collection<Conversation>("conversations")
    const usersCollection = db.collection<User>("users")
    const messagesCollection = db.collection("messages")

    // Get conversations where user is a participant
    const conversations = await conversationsCollection
      .find({
        participants: new ObjectId(req.user.userId),
      })
      .sort({ updatedAt: -1 })
      .toArray()

    // Populate participant details and unread counts
    const conversationsWithDetails: ConversationWithDetails[] = await Promise.all(
      conversations.map(async (conversation) => {
        // Get participant details (excluding current user for direct chats)
        const participantIds = conversation.participants.filter((id) => id.toString() !== req.user.userId)

        const participantDetails = await usersCollection
          .find({ _id: { $in: participantIds } }, { projection: { password: 0, privateKey: 0, email: 0 } })
          .toArray()

        // Get unread message count
        const unreadCount = await messagesCollection.countDocuments({
          conversationId: conversation._id,
          senderId: { $ne: new ObjectId(req.user.userId) },
          // In a real app, you'd track read receipts
        })

        return {
          ...conversation,
          participantDetails: participantDetails.map((user) => ({
            _id: user._id!,
            username: user.username,
            avatar: user.avatar,
            isOnline: user.isOnline,
          })),
          unreadCount,
        }
      }),
    )

    return NextResponse.json({ conversations: conversationsWithDetails })
  } catch (error) {
    console.error("Get conversations error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// Create a new conversation
async function postHandler(req: AuthenticatedRequest) {
  try {
    const { participantIds, type, name, avatar } = await req.json()

    if (!participantIds || !Array.isArray(participantIds) || participantIds.length === 0) {
      return NextResponse.json({ error: "Participant IDs are required" }, { status: 400 })
    }

    if (type === "group" && !name) {
      return NextResponse.json({ error: "Group name is required" }, { status: 400 })
    }

    const db = await getDatabase()
    const conversationsCollection = db.collection<Conversation>("conversations")
    const usersCollection = db.collection<User>("users")

    // Validate all participants exist
    const participantObjectIds = participantIds.map((id: string) => new ObjectId(id))
    const participants = await usersCollection.find({ _id: { $in: participantObjectIds } }).toArray()

    if (participants.length !== participantIds.length) {
      return NextResponse.json({ error: "Some participants not found" }, { status: 404 })
    }

    // Add current user to participants
    const allParticipants = [new ObjectId(req.user.userId), ...participantObjectIds]

    // For direct messages, check if conversation already exists
    if (type === "direct" && allParticipants.length === 2) {
      const existingConversation = await conversationsCollection.findOne({
        type: "direct",
        participants: { $all: allParticipants, $size: 2 },
      })

      if (existingConversation) {
        return NextResponse.json({ conversation: existingConversation })
      }
    }

    // Create new conversation
    const newConversation: Conversation = {
      participants: allParticipants,
      type: type || "direct",
      name,
      avatar,
      incognitoSettings: {},
      encryptionSettings: {
        algorithm: "CRYSTALS-Kyber-768",
        isQuantumSafe: true,
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const result = await conversationsCollection.insertOne(newConversation)

    return NextResponse.json({
      conversation: {
        ...newConversation,
        _id: result.insertedId,
      },
    })
  } catch (error) {
    console.error("Create conversation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export const GET = withAuth(getHandler)
export const POST = withAuth(postHandler)
