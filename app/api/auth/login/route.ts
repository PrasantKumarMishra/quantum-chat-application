import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyPassword } from "@/lib/auth/password"
import { generateToken } from "@/lib/auth/jwt"
import type { User } from "@/lib/models/User"

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
    }

    const db = await getDatabase()
    const usersCollection = db.collection<User>("users")

    // Find user by email
    const user = await usersCollection.findOne({ email })
    if (!user) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, user.password)
    if (!isValidPassword) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    // Update user online status
    await usersCollection.updateOne(
      { _id: user._id },
      {
        $set: {
          isOnline: true,
          lastSeen: new Date(),
          updatedAt: new Date(),
        },
      }
    )

    // Generate JWT token (make sure TokenPayload type in jwt.ts allows firstname & lastname)
    const token = generateToken({
      userId: user._id!.toString(),
      email: user.email,
      firstName: user.firstName,  // ✅ include first name
      lastName: user.lastName,    // ✅ include last name
    })

    return NextResponse.json({
      success: true,
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        avatar: user.avatar,
        publicKey: user.publicKey,
      },
    })
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
