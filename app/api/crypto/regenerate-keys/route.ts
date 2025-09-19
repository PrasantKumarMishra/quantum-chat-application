import { NextResponse } from "next/server"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { getDatabase } from "@/lib/mongodb"
import { ObjectId } from "mongodb"
import { generateKeyPair, type AlgorithmType } from "@/lib/crypto/post-quantum"
import type { User } from "@/lib/models/User"

async function handler(req: AuthenticatedRequest) {
  try {
    const { algorithm = "KYBER_768" } = await req.json()

    const db = await getDatabase()
    const usersCollection = db.collection<User>("users")

    // Generate new key pair
    const newKeys = generateKeyPair(algorithm as AlgorithmType)

    // Update user's keys
    const result = await usersCollection.updateOne(
      { _id: new ObjectId(req.user.userId) },
      {
        $set: {
          publicKey: newKeys.publicKey,
          privateKey: newKeys.privateKey, // In production, encrypt this
          updatedAt: new Date(),
        },
        $push: {
          keyHistory: {
            algorithm: newKeys.algorithm,
            generatedAt: new Date(),
            publicKey: newKeys.publicKey,
          } as any,
        },
      },
    )

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      keys: {
        publicKey: newKeys.publicKey,
        algorithm: newKeys.algorithm,
      },
    })
  } catch (error) {
    console.error("Key regeneration error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export const POST = withAuth(handler)
