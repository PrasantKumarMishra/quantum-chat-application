import { NextResponse } from "next/server"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { getDatabase } from "@/lib/mongodb"
import { ObjectId } from "mongodb"
import { performKeyExchange, type AlgorithmType } from "@/lib/crypto/post-quantum"
import type { User } from "@/lib/models/User"

async function handler(req: AuthenticatedRequest) {
  try {
    const { otherUserId, algorithm = "KYBER_768" } = await req.json()

    if (!otherUserId || !ObjectId.isValid(otherUserId)) {
      return NextResponse.json({ error: "Valid user ID required" }, { status: 400 })
    }

    const db = await getDatabase()
    const usersCollection = db.collection<User>("users")

    // Get current user's keys
    const currentUser = await usersCollection.findOne({ _id: new ObjectId(req.user.userId) })
    if (!currentUser || !currentUser.publicKey || !currentUser.privateKey) {
      return NextResponse.json({ error: "User keys not found" }, { status: 404 })
    }

    // Get other user's public key
    const otherUser = await usersCollection.findOne(
      { _id: new ObjectId(otherUserId) },
      { projection: { publicKey: 1, username: 1 } },
    )
    if (!otherUser || !otherUser.publicKey) {
      return NextResponse.json({ error: "Other user's public key not found" }, { status: 404 })
    }

    // Perform key exchange
    const keyExchange = performKeyExchange(
      { publicKey: currentUser.publicKey, privateKey: currentUser.privateKey },
      otherUser.publicKey,
      algorithm as AlgorithmType,
    )

    // Store key exchange record
    const keyExchangeCollection = db.collection("keyExchanges")
    await keyExchangeCollection.insertOne({
      participants: [new ObjectId(req.user.userId), new ObjectId(otherUserId)],
      sharedSecretHash: Buffer.from(keyExchange.sharedSecret).toString("base64").substring(0, 32),
      algorithm: keyExchange.algorithm,
      exchangeTime: keyExchange.exchangeTime,
      createdAt: new Date(),
    })

    return NextResponse.json({
      success: true,
      keyExchange: {
        algorithm: keyExchange.algorithm,
        exchangeTime: keyExchange.exchangeTime,
        otherUser: {
          id: otherUser._id,
          username: otherUser.username,
        },
      },
    })
  } catch (error) {
    console.error("Key exchange error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export const POST = withAuth(handler)
