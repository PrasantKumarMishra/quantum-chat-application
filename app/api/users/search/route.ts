import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { ObjectId } from "mongodb"
import type { User } from "@/lib/models/User"

async function handler(req: AuthenticatedRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const query = searchParams.get("q")
    const limit = Number.parseInt(searchParams.get("limit") || "10")

    if (!query || query.trim().length < 2) {
      return NextResponse.json({ error: "Search query must be at least 2 characters" }, { status: 400 })
    }

    const db = await getDatabase()
    const usersCollection = db.collection<User>("users")

    // Search users by username or email (excluding current user)
    const users = await usersCollection
      .find(
        {
          _id: { $ne: new ObjectId(req.user.userId) },
          $or: [{ username: { $regex: query, $options: "i" } }, { email: { $regex: query, $options: "i" } }],
        },
        {
          projection: {
            password: 0,
            privateKey: 0,
            email: 0, // Don't expose email in search results
          },
        },
      )
      .limit(limit)
      .toArray()

    return NextResponse.json({ users })
  } catch (error) {
    console.error("Search users error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export const GET = withAuth(handler)
