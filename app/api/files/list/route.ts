import { list } from "@vercel/blob"
import { NextResponse, type NextRequest } from "next/server"
import { verifyToken, extractTokenFromHeader } from "@/lib/auth/jwt"

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    const token = extractTokenFromHeader(authHeader)

    if (!token) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    const payload = verifyToken(token)
    if (!payload) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get("type") // 'avatar', 'message', 'document'
    const limit = Number.parseInt(searchParams.get("limit") || "50")

    const { blobs } = await list({
      limit,
      prefix: type ? `${type}/${payload.userId}/` : `${payload.userId}/`,
    })

    const files = blobs.map((blob) => ({
      ...blob,
      filename: blob.pathname.split("/").pop() || "unknown",
      type: blob.pathname.split("/")[0] || "unknown",
      uploadedAt: blob.uploadedAt,
    }))

    return NextResponse.json({ files })
  } catch (error) {
    console.error("Error listing files:", error)
    return NextResponse.json({ error: "Failed to list files" }, { status: 500 })
  }
}
