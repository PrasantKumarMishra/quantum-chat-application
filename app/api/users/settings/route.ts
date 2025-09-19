import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { ObjectId } from "mongodb"

interface UserSettings {
  notifications: {
    messages: boolean
    mentions: boolean
    sounds: boolean
  }
  privacy: {
    showOnlineStatus: boolean
    showLastSeen: boolean
    allowDirectMessages: boolean
  }
  appearance: {
    theme: "light" | "dark" | "system"
    language: string
  }
  security: {
    twoFactorEnabled: boolean
    encryptionEnabled: boolean
  }
}

// Get user settings
async function getHandler(req: AuthenticatedRequest) {
  try {
    const db = await getDatabase()
    const settingsCollection = db.collection("userSettings")

    let settings = await settingsCollection.findOne({ userId: new ObjectId(req.user.userId) })

    // Return default settings if none exist
    if (!settings) {
      const defaultSettings: UserSettings = {
        notifications: {
          messages: true,
          mentions: true,
          sounds: true,
        },
        privacy: {
          showOnlineStatus: true,
          showLastSeen: true,
          allowDirectMessages: true,
        },
        appearance: {
          theme: "system",
          language: "en",
        },
        security: {
          twoFactorEnabled: false,
          encryptionEnabled: true,
        },
      }

      await settingsCollection.insertOne({
        userId: new ObjectId(req.user.userId),
        ...defaultSettings,
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      settings = defaultSettings
    }

    return NextResponse.json({ settings })
  } catch (error) {
    console.error("Get settings error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// Update user settings
async function putHandler(req: AuthenticatedRequest) {
  try {
    const settingsUpdate = await req.json()

    const db = await getDatabase()
    const settingsCollection = db.collection("userSettings")

    const result = await settingsCollection.updateOne(
      { userId: new ObjectId(req.user.userId) },
      {
        $set: {
          ...settingsUpdate,
          updatedAt: new Date(),
        },
      },
      { upsert: true },
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Update settings error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export const GET = withAuth(getHandler)
export const PUT = withAuth(putHandler)
