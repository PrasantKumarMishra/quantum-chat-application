import { NextResponse } from "next/server"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { getDatabase } from "@/lib/mongodb"
import { ObjectId } from "mongodb"
import { testQuantumResistance, PQ_ALGORITHMS, type AlgorithmType } from "@/lib/crypto/post-quantum"

async function handler(req: AuthenticatedRequest) {
  try {
    const db = await getDatabase()
    const messagesCollection = db.collection("messages")
    const keyExchangeCollection = db.collection("keyExchanges")

    // Get user's message encryption analytics
    const userMessages = await messagesCollection
      .find({ senderId: new ObjectId(req.user.userId) })
      .sort({ timestamp: -1 })
      .limit(100)
      .toArray()

    // Get user's key exchanges
    const keyExchanges = await keyExchangeCollection
      .find({ participants: new ObjectId(req.user.userId) })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray()

    // Calculate analytics
    const totalMessages = userMessages.length
    const encryptedMessages = userMessages.filter((msg) => msg.isEncrypted).length
    const encryptionRate = totalMessages > 0 ? (encryptedMessages / totalMessages) * 100 : 0

    // Algorithm usage statistics
    const algorithmUsage = userMessages.reduce(
      (acc, msg) => {
        const alg = msg.encryptionAlgorithm || "Unknown"
        acc[alg] = (acc[alg] || 0) + 1
        return acc
      },
      {} as Record<string, number>,
    )

    // Test quantum resistance for all algorithms
    const quantumResistanceTests = Object.keys(PQ_ALGORITHMS).map((alg) => ({
      algorithm: PQ_ALGORITHMS[alg as AlgorithmType].name,
      ...testQuantumResistance(alg as AlgorithmType),
    }))

    // Recent activity
    const recentActivity = {
      messagesLast24h: userMessages.filter(
        (msg) => new Date(msg.timestamp) > new Date(Date.now() - 24 * 60 * 60 * 1000),
      ).length,
      keyExchangesLast7d: keyExchanges.filter(
        (ex) => new Date(ex.createdAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      ).length,
    }

    return NextResponse.json({
      analytics: {
        totalMessages,
        encryptedMessages,
        encryptionRate: Math.round(encryptionRate),
        algorithmUsage,
        quantumResistanceTests,
        recentActivity,
        keyExchanges: keyExchanges.length,
        averageExchangeTime:
          keyExchanges.length > 0
            ? keyExchanges.reduce((sum, ex) => sum + (ex.exchangeTime || 0), 0) / keyExchanges.length
            : 0,
      },
    })
  } catch (error) {
    console.error("Crypto analytics error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export const GET = withAuth(handler)
