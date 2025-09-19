"use client"

export interface FileUploadOptions {
  type: "avatar" | "message" | "document"
  maxSize?: number
  allowedTypes?: string[]
}

export interface UploadResult {
  url: string
  filename: string
  size: number
  type: string
  uploadType: string
  uploadedBy: string
  uploadedAt: string
}

export class FileUploadError extends Error {
  constructor(
    message: string,
    public code?: string,
  ) {
    super(message)
    this.name = "FileUploadError"
  }
}

export async function uploadFile(file: File, options: FileUploadOptions, token: string): Promise<UploadResult> {
  // Validate file size
  const maxSize = options.maxSize || 10 * 1024 * 1024 // 10MB default
  if (file.size > maxSize) {
    throw new FileUploadError(`File size too large. Maximum size is ${Math.round(maxSize / 1024 / 1024)}MB`)
  }

  // Validate file type
  const defaultAllowedTypes = {
    avatar: ["image/jpeg", "image/png", "image/webp", "image/gif"],
    message: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "application/pdf",
      "text/plain",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    document: [
      "application/pdf",
      "text/plain",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ],
  }

  const allowedTypes = options.allowedTypes || defaultAllowedTypes[options.type]
  if (!allowedTypes.includes(file.type)) {
    throw new FileUploadError(`File type ${file.type} is not allowed`)
  }

  // Create form data
  const formData = new FormData()
  formData.append("file", file)
  formData.append("type", options.type)

  try {
    const response = await fetch("/api/files/upload", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    })

    if (!response.ok) {
      const error = await response.json()
      throw new FileUploadError(error.error || "Upload failed", response.status.toString())
    }

    return await response.json()
  } catch (error) {
    if (error instanceof FileUploadError) {
      throw error
    }
    throw new FileUploadError("Network error during upload")
  }
}

export async function deleteFile(url: string, token: string): Promise<void> {
  try {
    const response = await fetch("/api/files/delete", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ url }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new FileUploadError(error.error || "Delete failed")
    }
  } catch (error) {
    if (error instanceof FileUploadError) {
      throw error
    }
    throw new FileUploadError("Network error during delete")
  }
}

export function getFileIcon(fileType: string): string {
  if (fileType.startsWith("image/")) return "🖼️"
  if (fileType === "application/pdf") return "📄"
  if (fileType.includes("word")) return "📝"
  if (fileType.includes("excel") || fileType.includes("sheet")) return "📊"
  if (fileType === "text/plain") return "📄"
  return "📎"
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes"

  const k = 1024
  const sizes = ["Bytes", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return `${Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}

export function isImageFile(fileType: string): boolean {
  return fileType.startsWith("image/")
}

export function getImagePreviewUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => resolve(e.target?.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
