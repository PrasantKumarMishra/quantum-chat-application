import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { ObjectId } from "mongodb"
import type { User } from "@/lib/models/User"

// Get current user profile
async function getHandler(req: AuthenticatedRequest) {
  try {
    const db = await getDatabase()
    const usersCollection = db.collection<User>("users")

    const user = await usersCollection.findOne(
      { _id: new ObjectId(req.user.userId) },
      { projection: { password: 0, privateKey: 0 } },
    )

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json({ user })
  } catch (error) {
    console.error("Get profile error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// Update user profile
async function putHandler(req: AuthenticatedRequest) {
  try {
    const { username, bio, avatar } = await req.json()
    const db = await getDatabase()
    const usersCollection = db.collection<User>("users")

    // Check if username is already taken (if changing username)
    if (username) {
      const existingUser = await usersCollection.findOne({
        username,
        _id: { $ne: new ObjectId(req.user.userId) },
      })

      if (existingUser) {
        return NextResponse.json({ error: "Username already taken" }, { status: 409 })
      }
    }

    const updateData: Partial<User> = {
      updatedAt: new Date(),
    }

    if (username) updateData.username = username
    if (bio !== undefined) updateData.bio = bio
    if (avatar !== undefined) updateData.avatar = avatar

    const result = await usersCollection.updateOne({ _id: new ObjectId(req.user.userId) }, { $set: updateData })

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Get updated user
    const updatedUser = await usersCollection.findOne(
      { _id: new ObjectId(req.user.userId) },
      { projection: { password: 0, privateKey: 0 } },
    )

    return NextResponse.json({ user: updatedUser })
  } catch (error) {
    console.error("Update profile error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export const GET = withAuth(getHandler)
export const PUT = withAuth(putHandler)
