import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { ObjectId } from "mongodb"
import type { User } from "@/lib/models/User"

async function handler(req: AuthenticatedRequest) {
  try {
    const db = await getDatabase()
    const usersCollection = db.collection<User>("users")

    // Update user offline status
    await usersCollection.updateOne(
      { _id: new ObjectId(req.user.userId) },
      {
        $set: {
          isOnline: false,
          lastSeen: new Date(),
          updatedAt: new Date(),
        },
      },
    )

    return NextResponse.json({ success: true, message: "Logged out successfully" })
  } catch (error) {
    console.error("Logout error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export const POST = withAuth(handler)
