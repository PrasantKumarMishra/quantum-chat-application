import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { ObjectId } from "mongodb"
import type { User } from "@/lib/models/User"

// Update user online status
async function handler(req: AuthenticatedRequest) {
  try {
    const { isOnline } = await req.json()

    const db = await getDatabase()
    const usersCollection = db.collection<User>("users")

    await usersCollection.updateOne(
      { _id: new ObjectId(req.user.userId) },
      {
        $set: {
          isOnline: Boolean(isOnline),
          lastSeen: new Date(),
          updatedAt: new Date(),
        },
      },
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Update status error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export const POST = withAuth(handler)
