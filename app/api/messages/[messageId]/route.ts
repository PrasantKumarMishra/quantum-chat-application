import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { ObjectId } from "mongodb"
import type { Message } from "@/lib/models/Message"

// Update message (edit)
async function putHandler(req: AuthenticatedRequest, { params }: { params: { messageId: string } }) {
  try {
    const { messageId } = params
    const { content } = await req.json()

    if (!ObjectId.isValid(messageId)) {
      return NextResponse.json({ error: "Invalid message ID" }, { status: 400 })
    }

    if (!content || content.trim().length === 0) {
      return NextResponse.json({ error: "Message content is required" }, { status: 400 })
    }

    const db = await getDatabase()
    const messagesCollection = db.collection<Message>("messages")

    // Update message (only if user is the sender)
    const result = await messagesCollection.updateOne(
      {
        _id: new ObjectId(messageId),
        senderId: new ObjectId(req.user.userId),
      },
      {
        $set: {
          content,
          editedAt: new Date(),
        },
      },
    )

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Message not found or unauthorized" }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Update message error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// Delete message
async function deleteHandler(req: AuthenticatedRequest, { params }: { params: { messageId: string } }) {
  try {
    const { messageId } = params

    if (!ObjectId.isValid(messageId)) {
      return NextResponse.json({ error: "Invalid message ID" }, { status: 400 })
    }

    const db = await getDatabase()
    const messagesCollection = db.collection<Message>("messages")

    // Soft delete message (only if user is the sender)
    const result = await messagesCollection.updateOne(
      {
        _id: new ObjectId(messageId),
        senderId: new ObjectId(req.user.userId),
      },
      {
        $set: {
          deletedAt: new Date(),
          content: "This message was deleted",
        },
      },
    )

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Message not found or unauthorized" }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete message error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export const PUT = withAuth(putHandler)
export const DELETE = withAuth(deleteHandler)
