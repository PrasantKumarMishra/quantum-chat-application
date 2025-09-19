import type { ObjectId } from "mongodb"

export interface User {
  _id?: ObjectId
  firstName: string
  lastName: string
  email: string
  password: string // hashed
  avatar?: string
  bio?: string
  isOnline: boolean
  lastSeen: Date
  publicKey?: string // for post-quantum crypto simulation
  privateKey?: string // encrypted, for post-quantum crypto simulation
  createdAt: Date
  updatedAt: Date
}

export interface UserProfile {
  _id: ObjectId
  username: string
  email: string
  avatar?: string
  bio?: string
  isOnline: boolean
  lastSeen: Date
  publicKey?: string
}
