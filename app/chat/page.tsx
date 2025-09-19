"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Shield,
  Send,
  Paperclip,
  MoreVertical,
  Search,
  Settings,
  Lock,
  CheckCircle2,
  Clock,
  Info,
  Moon,
  Sun,
  Users,
  ImageIcon,
  File,
  EyeOff,
  Eye,
  MessageCircle,
  User,
} from "lucide-react"
import { useTheme } from "next-themes"
import Link from "next/link"

interface Message {
  id: string
  content: string
  sender: string
  timestamp: Date
  isOwn: boolean
  encrypted: boolean
  status: "sending" | "sent" | "delivered" | "read"
  conversationId: string
  incognito?: boolean
}

interface Conversation {
  id: string
  name: string
  avatar?: string
  lastMessage: string
  timestamp: Date
  unread: number
  online: boolean
  encrypted: boolean
  incognitoMode?: boolean
}

export default function ChatPage() {
  const { theme, setTheme } = useTheme()
  const [selectedConversation, setSelectedConversation] = useState<string>("1")
  const [message, setMessage] = useState("")
  const [showSettings, setShowSettings] = useState(false)
  const [conversationIncognitoModes, setConversationIncognitoModes] = useState<Record<string, boolean>>({})
  const [showNewChatModal, setShowNewChatModal] = useState(false)
  const [showUserProfile, setShowUserProfile] = useState(false)
  const [selectedUser, setSelectedUser] = useState<any>(null)

  const [allMessages, setAllMessages] = useState<Message[]>([
    {
      id: "1",
      content: "Hey! How's the new post-quantum encryption working?",
      sender: "Alice Johnson",
      timestamp: new Date(Date.now() - 60 * 60 * 1000),
      isOwn: false,
      encrypted: true,
      status: "read",
      conversationId: "1",
    },
    {
      id: "2",
      content: "It's incredible! The lattice-based encryption is so much more secure than traditional methods.",
      sender: "You",
      timestamp: new Date(Date.now() - 55 * 60 * 1000),
      isOwn: true,
      encrypted: true,
      status: "read",
      conversationId: "1",
    },
    {
      id: "3",
      content: "I love how it protects against quantum computer attacks. Finally, future-proof security!",
      sender: "Alice Johnson",
      timestamp: new Date(Date.now() - 50 * 60 * 1000),
      isOwn: false,
      encrypted: true,
      status: "read",
      conversationId: "1",
    },
    {
      id: "4",
      content:
        "The quantum encryption is working perfectly! Even if quantum computers become mainstream, our conversations will remain private.",
      sender: "Alice Johnson",
      timestamp: new Date(Date.now() - 5 * 60 * 1000),
      isOwn: false,
      encrypted: true,
      status: "delivered",
      conversationId: "1",
    },
    {
      id: "5",
      content: "Can you send me the security report?",
      sender: "Bob Smith",
      timestamp: new Date(Date.now() - 30 * 60 * 1000),
      isOwn: false,
      encrypted: true,
      status: "read",
      conversationId: "2",
    },
    {
      id: "6",
      content: "Sure, I'll send it right away. The latest quantum-safe protocols are impressive.",
      sender: "You",
      timestamp: new Date(Date.now() - 25 * 60 * 1000),
      isOwn: true,
      encrypted: true,
      status: "read",
      conversationId: "2",
    },
    {
      id: "7",
      content: "New lattice-based algorithm deployed",
      sender: "Crypto Team",
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
      isOwn: false,
      encrypted: true,
      status: "read",
      conversationId: "3",
    },
    {
      id: "8",
      content: "Great work team! The implementation looks solid.",
      sender: "You",
      timestamp: new Date(Date.now() - 90 * 60 * 1000),
      isOwn: true,
      encrypted: true,
      status: "read",
      conversationId: "3",
    },
  ])

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const currentIncognitoMode = conversationIncognitoModes[selectedConversation] || false

  useEffect(() => {
    if (currentIncognitoMode) {
      const preventScreenshot = () => {
        document.body.style.filter = "blur(5px)"
        setTimeout(() => {
          document.body.style.filter = "none"
        }, 100)
      }

      document.addEventListener("keyup", (e) => {
        if (
          e.key === "PrintScreen" ||
          (e.ctrlKey && e.shiftKey && e.key === "S") ||
          (e.metaKey && e.shiftKey && e.key === "4")
        ) {
          preventScreenshot()
        }
      })

      document.body.style.userSelect = "none"
      document.body.style.webkitUserSelect = "none"

      const preventContextMenu = (e: MouseEvent) => e.preventDefault()
      document.addEventListener("contextmenu", preventContextMenu)

      return () => {
        document.body.style.userSelect = ""
        document.body.style.webkitUserSelect = ""
        document.removeEventListener("contextmenu", preventContextMenu)
      }
    }
  }, [currentIncognitoMode])

  const conversations: Conversation[] = [
    {
      id: "1",
      name: "Alice Johnson",
      avatar: "/diverse-woman-portrait.png",
      lastMessage: "The quantum encryption is working perfectly!",
      timestamp: new Date(Date.now() - 5 * 60 * 1000),
      unread: 2,
      online: true,
      encrypted: true,
    },
    {
      id: "2",
      name: "Bob Smith",
      avatar: "/thoughtful-man.png",
      lastMessage: "Can you send me the security report?",
      timestamp: new Date(Date.now() - 30 * 60 * 1000),
      unread: 0,
      online: false,
      encrypted: true,
    },
    {
      id: "3",
      name: "Crypto Team",
      avatar: "/diverse-professional-team.png",
      lastMessage: "New lattice-based algorithm deployed",
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
      unread: 5,
      online: true,
      encrypted: true,
    },
  ]

  const currentConversation = conversations.find((c) => c.id === selectedConversation)

  const chatMessages = allMessages.filter((msg) => msg.conversationId === selectedConversation)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [chatMessages])

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim()) return

    const newMessage: Message = {
      id: Date.now().toString(),
      content: message.trim(),
      sender: "You",
      timestamp: new Date(),
      isOwn: true,
      encrypted: true,
      status: "sending",
      conversationId: selectedConversation,
      incognito: currentIncognitoMode,
    }

    setAllMessages((prev) => [...prev, newMessage])
    setMessage("")

    setTimeout(() => {
      setAllMessages((prev) =>
        prev.map((msg) => (msg.id === newMessage.id ? { ...msg, status: "sent" as const } : msg)),
      )
    }, 500)

    setTimeout(() => {
      setAllMessages((prev) =>
        prev.map((msg) => (msg.id === newMessage.id ? { ...msg, status: "delivered" as const } : msg)),
      )
    }, 1000)
  }

  const toggleIncognitoMode = () => {
    setConversationIncognitoModes((prev) => ({
      ...prev,
      [selectedConversation]: !prev[selectedConversation],
    }))
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      console.log("Uploading files:", files)
    }
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
  }

  const formatConversationTime = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()

    if (diff < 60 * 1000) return "now"
    if (diff < 60 * 60 * 1000) return `${Math.floor(diff / (60 * 1000))}m`
    if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / (60 * 60 * 1000))}h`
    return date.toLocaleDateString()
  }

  const getStatusIcon = (status: Message["status"]) => {
    switch (status) {
      case "sending":
        return <Clock className="h-3 w-3 text-muted-foreground" />
      case "sent":
        return <CheckCircle2 className="h-3 w-3 text-muted-foreground" />
      case "delivered":
        return <CheckCircle2 className="h-3 w-3 text-blue-500" />
      case "read":
        return <CheckCircle2 className="h-3 w-3 text-green-500" />
    }
  }

  const showUserDetails = (user: any) => {
    setSelectedUser(user)
    setShowUserProfile(true)
  }

  const groupMessagesByTime = (messages: Message[]) => {
    const grouped: { messages: Message[]; timestamp: Date }[] = []

    messages.forEach((message) => {
      const lastGroup = grouped[grouped.length - 1]
      const messageMinute = new Date(message.timestamp).setSeconds(0, 0)

      if (lastGroup && new Date(lastGroup.timestamp).setSeconds(0, 0) === messageMinute) {
        lastGroup.messages.push(message)
      } else {
        grouped.push({ messages: [message], timestamp: message.timestamp })
      }
    })

    return grouped
  }

  return (
    <div className="h-screen bg-background flex">
      {/* Sidebar */}
      <div className="w-80 border-r border-border flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-4">
            <Link href="/" className="flex items-center space-x-2">
              <Shield className="h-6 w-6 text-blue-600" />
              <span className="font-bold text-lg">QuantumChat</span>
            </Link>
            <div className="flex items-center space-x-2">
              <Button variant="ghost" size="sm" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
              <Link href="/settings">
                <Button variant="ghost" size="sm">
                  <Settings className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

          {/* New Chat and Create Group buttons */}
          <div className="flex gap-2 mb-4">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 bg-transparent"
              onClick={() => setShowNewChatModal(true)}
            >
              <MessageCircle className="h-4 w-4 mr-2" />
              New Chat
            </Button>
            <Button variant="outline" size="sm" className="flex-1 bg-transparent">
              <Users className="h-4 w-4 mr-2" />
              New Group
            </Button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search conversations..."
              className="w-full pl-10 pr-4 py-2 border border-input rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto">
          {conversations.map((conversation) => (
            <div
              key={conversation.id}
              onClick={() => setSelectedConversation(conversation.id)}
              className={`p-4 border-b border-border cursor-pointer hover:bg-muted/50 transition-colors ${
                selectedConversation === conversation.id ? "bg-muted" : ""
              }`}
            >
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <Avatar
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation()
                      showUserDetails(conversation)
                    }}
                  >
                    <AvatarImage src={conversation.avatar || "/placeholder.svg"} />
                    <AvatarFallback>
                      {conversation.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  {conversation.online && (
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <h3 className="font-medium truncate">{conversation.name}</h3>
                      {conversation.encrypted && <Lock className="h-3 w-3 text-green-600" />}
                      {conversationIncognitoModes[conversation.id] && <EyeOff className="h-3 w-3 text-orange-600" />}
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-muted-foreground">
                        {formatConversationTime(conversation.timestamp)}
                      </span>
                      {conversation.unread > 0 && (
                        <Badge variant="default" className="text-xs px-1.5 py-0.5 min-w-[1.25rem] h-5">
                          {conversation.unread}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground truncate mt-1">{conversation.lastMessage}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* User Profile Section */}
        <div className="p-4 border-t border-border">
          <div className="flex items-center space-x-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src="/current-user-profile.png" />
              <AvatarFallback>
                <User className="h-5 w-5" />
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <Shield className="h-4 w-4 text-blue-600" />
                <span className="font-medium text-sm">John Doe</span>
              </div>
              <p className="text-xs text-muted-foreground">@johndoe</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {currentConversation ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <Avatar className="cursor-pointer" onClick={() => showUserDetails(currentConversation)}>
                      <AvatarImage src={currentConversation.avatar || "/placeholder.svg"} />
                      <AvatarFallback>
                        {currentConversation.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    {currentConversation.online && (
                      <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                    )}
                  </div>
                  <div>
                    <h2 className="font-semibold">{currentConversation.name}</h2>
                    <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                      <span>{currentConversation.online ? "Online" : "Last seen recently"}</span>
                      {currentConversation.encrypted && (
                        <>
                          <span>•</span>
                          <div className="flex items-center space-x-1">
                            <Lock className="h-3 w-3 text-green-600" />
                            <span className="text-green-600">Quantum-Safe</span>
                          </div>
                        </>
                      )}
                      {currentIncognitoMode && (
                        <>
                          <span>•</span>
                          <div className="flex items-center space-x-1">
                            <EyeOff className="h-3 w-3 text-orange-600" />
                            <span className="text-orange-600">Incognito</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Button
                    variant={currentIncognitoMode ? "default" : "ghost"}
                    size="sm"
                    onClick={toggleIncognitoMode}
                    title="Toggle Incognito Mode for this chat"
                  >
                    {currentIncognitoMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => showUserDetails(currentConversation)}>
                    <Info className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {groupMessagesByTime(chatMessages).map((group, groupIndex) => (
                <div key={groupIndex} className="space-y-2">
                  {group.messages.map((msg, msgIndex) => (
                    <div key={msg.id} className={`flex ${msg.isOwn ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-xs lg:max-w-md ${msg.isOwn ? "order-2" : "order-1"}`}>
                        {!msg.isOwn && msgIndex === 0 && (
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="text-xs font-medium text-muted-foreground">{msg.sender}</span>
                            {msg.encrypted && <Lock className="h-3 w-3 text-green-600" />}
                          </div>
                        )}
                        <div
                          className={`rounded-lg px-4 py-2 ${
                            msg.isOwn ? "bg-blue-600 text-white" : "bg-muted text-foreground"
                          }`}
                        >
                          <p className="text-sm">{msg.content}</p>
                        </div>
                        {msgIndex === group.messages.length - 1 && (
                          <div
                            className={`flex items-center space-x-1 mt-1 ${msg.isOwn ? "justify-end" : "justify-start"}`}
                          >
                            <span className="text-xs text-muted-foreground">{formatTime(msg.timestamp)}</span>
                            {msg.isOwn && getStatusIcon(msg.status)}
                            {msg.encrypted && <Shield className="h-3 w-3 text-green-600" />}
                            {msg.incognito && <EyeOff className="h-3 w-3 text-orange-600" />}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-border">
              <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
                <div className="flex space-x-1">
                  <Button type="button" variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()}>
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const input = document.createElement("input")
                      input.type = "file"
                      input.accept = "image/*"
                      input.onchange = (e) => handleFileUpload(e as any)
                      input.click()
                    }}
                  >
                    <ImageIcon className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const input = document.createElement("input")
                      input.type = "file"
                      input.onchange = (e) => handleFileUpload(e as any)
                      input.click()
                    }}
                  >
                    <File className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      currentIncognitoMode ? "Type an incognito message..." : "Type a quantum-encrypted message..."
                    }
                    className="w-full px-4 py-2 border border-input rounded-full bg-background focus:outline-none focus:ring-2 focus:ring-ring pr-12"
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    {currentIncognitoMode ? (
                      <EyeOff className="h-4 w-4 text-orange-600" />
                    ) : (
                      <Lock className="h-4 w-4 text-green-600" />
                    )}
                  </div>
                </div>
                <Button type="submit" size="sm" disabled={!message.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
              <div className="flex items-center justify-center mt-2">
                <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                  {currentIncognitoMode ? (
                    <>
                      <EyeOff className="h-3 w-3 text-orange-600" />
                      <span>Incognito mode active for this chat • Screenshot protection enabled</span>
                    </>
                  ) : (
                    <>
                      <Shield className="h-3 w-3 text-green-600" />
                      <span>Messages are protected with post-quantum lattice-based encryption</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Hidden file input */}
            <input ref={fileInputRef} type="file" multiple onChange={handleFileUpload} className="hidden" />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Shield className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Select a conversation</h3>
              <p className="text-muted-foreground">Choose a conversation to start quantum-safe messaging</p>
            </div>
          </div>
        )}
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="w-80 border-l border-border bg-background">
          <div className="p-4 border-b border-border">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Security Settings</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowSettings(false)}>
                ×
              </Button>
            </div>
          </div>

          <div className="p-4 space-y-6">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3 mb-3">
                  <Shield className="h-5 w-5 text-green-600" />
                  <h4 className="font-medium">Encryption Status</h4>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Algorithm:</span>
                    <span className="font-medium">Kyber-768</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Key Exchange:</span>
                    <span className="font-medium">CRYSTALS-Kyber</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Digital Signature:</span>
                    <span className="font-medium">CRYSTALS-Dilithium</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Security Level:</span>
                    <Badge variant="default" className="bg-green-600">
                      Quantum-Safe
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <h4 className="font-medium mb-3">Privacy Options</h4>
                <div className="space-y-3">
                  <label className="flex items-center space-x-2">
                    <input type="checkbox" defaultChecked className="rounded" />
                    <span className="text-sm">Perfect Forward Secrecy</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input type="checkbox" defaultChecked className="rounded" />
                    <span className="text-sm">Message Disappearing</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input type="checkbox" defaultChecked className="rounded" />
                    <span className="text-sm">Read Receipts</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={currentIncognitoMode}
                      onChange={toggleIncognitoMode}
                      className="rounded"
                    />
                    <span className="text-sm">Screenshot Protection (Incognito Mode)</span>
                  </label>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <h4 className="font-medium mb-3">Quantum Resistance</h4>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <p>Your messages are protected against:</p>
                  <ul className="space-y-1 ml-4">
                    <li>• Classical computer attacks</li>
                    <li>• Quantum computer attacks</li>
                    <li>• Future cryptanalysis methods</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* User Profile Modal */}
      {showUserProfile && selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-96">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold text-lg">User Profile</h3>
                <Button variant="ghost" size="sm" onClick={() => setShowUserProfile(false)}>
                  ×
                </Button>
              </div>

              <div className="text-center mb-6">
                <Avatar className="h-24 w-24 mx-auto mb-4">
                  <AvatarImage src={selectedUser.avatar || "/placeholder.svg"} />
                  <AvatarFallback className="text-2xl">
                    {selectedUser.name
                      .split(" ")
                      .map((n: string) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <h2 className="text-xl font-semibold mb-1">{selectedUser.name}</h2>
                <p className="text-muted-foreground mb-2">@{selectedUser.name.toLowerCase().replace(" ", "")}</p>
                <div className="flex items-center justify-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${selectedUser.online ? "bg-green-500" : "bg-gray-400"}`} />
                  <span className="text-sm text-muted-foreground">
                    {selectedUser.online ? "Online" : "Last seen recently"}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <div className="border-t pt-4">
                  <h4 className="font-medium mb-3">Security Information</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span>Encryption Status:</span>
                      <div className="flex items-center space-x-1">
                        <Lock className="h-3 w-3 text-green-600" />
                        <span className="text-green-600 font-medium">Quantum-Safe</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Verification:</span>
                      <Badge variant="default" className="bg-green-600">
                        Verified
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Key Exchange:</span>
                      <span className="font-medium">CRYSTALS-Kyber</span>
                    </div>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-medium mb-3">Contact Information</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span>Email:</span>
                      <span className="text-muted-foreground">
                        {selectedUser.name.toLowerCase().replace(" ", ".")}@example.com
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Phone:</span>
                      <span className="text-muted-foreground">+1 (555) 123-4567</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Joined:</span>
                      <span className="text-muted-foreground">March 2024</span>
                    </div>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-medium mb-3">Shared Media</h4>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="aspect-square bg-muted rounded-md flex items-center justify-center">
                      <ImageIcon className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <div className="aspect-square bg-muted rounded-md flex items-center justify-center">
                      <File className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <div className="aspect-square bg-muted rounded-md flex items-center justify-center">
                      <ImageIcon className="h-6 w-6 text-muted-foreground" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex space-x-2 mt-6">
                <Button variant="outline" className="flex-1 bg-transparent">
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Message
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* New Chat Modal */}
      {showNewChatModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-96">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Start New Chat</h3>
                <Button variant="outline" onClick={() => setShowNewChatModal(false)}>
                  Cancel
                </Button>
              </div>
              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Enter username or email..."
                  className="w-full px-3 py-2 border border-input rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setShowNewChatModal(false)}>
                    Cancel
                  </Button>
                  <Button onClick={() => setShowNewChatModal(false)}>Start Chat</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
