import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import type { User } from "@/lib/models/User"

async function handler(req: AuthenticatedRequest) {
  try {
    const db = await getDatabase()
    const usersCollection = db.collection<User>("users")

    // Get online users (last seen within 5 minutes)
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)

    const onlineUsers = await usersCollection
      .find(
        {
          $or: [{ isOnline: true }, { lastSeen: { $gte: fiveMinutesAgo } }],
        },
        {
          projection: {
            password: 0,
            privateKey: 0,
            email: 0,
          },
        },
      )
      .toArray()

    return NextResponse.json({ users: onlineUsers })
  } catch (error) {
    console.error("Get online users error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export const GET = withAuth(handler)
