import type { ObjectId } from "mongodb"

export interface Conversation {
  _id?: ObjectId
  participants: ObjectId[]
  type: "direct" | "group"
  name?: string // for group chats
  avatar?: string // for group chats
  lastMessage?: {
    content: string
    senderId: ObjectId
    timestamp: Date
  }
  incognitoSettings: {
    [userId: string]: boolean // per-user incognito mode
  }
  encryptionSettings: {
    algorithm: string
    isQuantumSafe: boolean
  }
  createdAt: Date
  updatedAt: Date
}

export interface ConversationWithDetails extends Conversation {
  participantDetails: Array<{
    _id: ObjectId
    username: string
    avatar?: string
    isOnline: boolean
  }>
  unreadCount: number
}
