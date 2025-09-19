import { NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import type { User } from "@/lib/models/User"
import crypto from "crypto"

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()
    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    const db = await getDatabase()
    const usersCollection = db.collection<User>("users")

    // Find user
    const user = await usersCollection.findOne({ email })
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString("hex")
    const resetTokenExpiry = new Date(Date.now() + 1000 * 60 * 15) // 15 minutes

    // Save token in DB
    await usersCollection.updateOne(
      { _id: user._id },
      {
        $set: {
          resetToken,
          resetTokenExpiry,
        },
      }
    )

    // Normally, send email here (SendGrid, Nodemailer, etc.)
    // For now, return reset link in response (only for testing)
    const resetLink = `${process.env.NEXT_PUBLIC_APP_URL}/reset-password?token=${resetToken}`

    return NextResponse.json({
      success: true,
      message: "Password reset link generated",
      resetLink, // ⚠️ For testing, remove in production
    })
  } catch (err) {
    console.error("Forgot password error:", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
