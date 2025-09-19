import type { ObjectId } from "mongodb"

export interface Message {
  _id?: ObjectId
  conversationId: ObjectId
  senderId: ObjectId
  content: string
  type: "text" | "image" | "file"
  fileUrl?: string
  fileName?: string
  fileSize?: number
  isEncrypted: boolean
  encryptionAlgorithm?: string // for post-quantum crypto simulation
  isIncognito: boolean
  timestamp: Date
  editedAt?: Date
  deletedAt?: Date
}

export interface MessageWithSender extends Message {
  sender: {
    _id: ObjectId
    username: string
    avatar?: string
  }
}
