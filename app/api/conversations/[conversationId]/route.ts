import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { ObjectId } from "mongodb"
import type { Conversation } from "@/lib/models/Conversation"

// Get specific conversation
async function getHandler(req: AuthenticatedRequest, { params }: { params: { conversationId: string } }) {
  try {
    const { conversationId } = params

    if (!ObjectId.isValid(conversationId)) {
      return NextResponse.json({ error: "Invalid conversation ID" }, { status: 400 })
    }

    const db = await getDatabase()
    const conversationsCollection = db.collection<Conversation>("conversations")

    const conversation = await conversationsCollection.findOne({
      _id: new ObjectId(conversationId),
      participants: new ObjectId(req.user.userId),
    })

    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 })
    }

    return NextResponse.json({ conversation })
  } catch (error) {
    console.error("Get conversation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// Update conversation
async function putHandler(req: AuthenticatedRequest, { params }: { params: { conversationId: string } }) {
  try {
    const { conversationId } = params
    const { name, avatar, incognitoSettings } = await req.json()

    if (!ObjectId.isValid(conversationId)) {
      return NextResponse.json({ error: "Invalid conversation ID" }, { status: 400 })
    }

    const db = await getDatabase()
    const conversationsCollection = db.collection<Conversation>("conversations")

    const updateData: Partial<Conversation> = {
      updatedAt: new Date(),
    }

    if (name !== undefined) updateData.name = name
    if (avatar !== undefined) updateData.avatar = avatar
    if (incognitoSettings !== undefined) updateData.incognitoSettings = incognitoSettings

    const result = await conversationsCollection.updateOne(
      {
        _id: new ObjectId(conversationId),
        participants: new ObjectId(req.user.userId),
      },
      { $set: updateData },
    )

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Update conversation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// Delete conversation
async function deleteHandler(req: AuthenticatedRequest, { params }: { params: { conversationId: string } }) {
  try {
    const { conversationId } = params

    if (!ObjectId.isValid(conversationId)) {
      return NextResponse.json({ error: "Invalid conversation ID" }, { status: 400 })
    }

    const db = await getDatabase()
    const conversationsCollection = db.collection<Conversation>("conversations")
    const messagesCollection = db.collection("messages")

    // Verify user is participant
    const conversation = await conversationsCollection.findOne({
      _id: new ObjectId(conversationId),
      participants: new ObjectId(req.user.userId),
    })

    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 })
    }

    // Delete all messages in the conversation
    await messagesCollection.deleteMany({
      conversationId: new ObjectId(conversationId),
    })

    // Delete the conversation
    await conversationsCollection.deleteOne({
      _id: new ObjectId(conversationId),
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete conversation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export const GET = withAuth(getHandler)
export const PUT = withAuth(putHandler)
export const DELETE = withAuth(deleteHandler)
