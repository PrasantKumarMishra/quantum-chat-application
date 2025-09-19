import type React from "react"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Chat - QuantumChat",
  description: "Secure messaging with post-quantum cryptography",
}

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
