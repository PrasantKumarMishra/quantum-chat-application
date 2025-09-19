import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { hashPassword, validatePassword } from "@/lib/auth/password"
import { generateToken } from "@/lib/auth/jwt"
import { generateKeyPair } from "@/lib/crypto/post-quantum"
import type { User } from "@/lib/models/User"

export async function POST(request: NextRequest) {
  try {
    const { firstName, lastName, email, password } = await request.json()

    // Validate input
    if (!firstName || !lastName || !email || !password) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Validate password strength
    const passwordValidation = validatePassword(password)
    if (!passwordValidation.isValid) {
      return NextResponse.json(
        {
          error: "Password validation failed",
          details: passwordValidation.errors,
        },
        { status: 400 },
      )
    }

    const db = await getDatabase()
    const usersCollection = db.collection<User>("users")

    // Create a username from first + last name (or email prefix)
    const username = `${firstName.toLowerCase()}.${lastName.toLowerCase()}`

    // Check if user already exists
    const existingUser = await usersCollection.findOne({
      $or: [{ email }, { username }],
    })

    if (existingUser) {
      return NextResponse.json(
        {
          error: existingUser.email === email ? "Email already exists" : "Username already exists",
        },
        { status: 409 },
      )
    }

    // Generate post-quantum key pair
    const keyPair = generateKeyPair()

    // Hash password and create user
    const hashedPassword = await hashPassword(password)
    const newUser: User = {
      firstName,
      lastName,
      email,
      password: hashedPassword,
      isOnline: false,
      lastSeen: new Date(),
      publicKey: keyPair.publicKey,
      privateKey: keyPair.privateKey, // ⚠️ Encrypt this in production
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const result = await usersCollection.insertOne(newUser)

    // Generate JWT token
    const token = generateToken({
      userId: result.insertedId.toString(),
      firstName,
      lastName,
      email,
    })

    return NextResponse.json({
      success: true,
      token,
      user: {
        id: result.insertedId,
        username,
        firstName,
        lastName,
        email,
        publicKey: keyPair.publicKey,
      },
    })
  } catch (error) {
    console.error("Signup error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}