"use client"
import { useState, useEffect } from "react"

export default function ResetPasswordPage() {
  const [token, setToken] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [message, setMessage] = useState("")

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    setToken(urlParams.get("token") || "")
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, newPassword }),
    })

    const data = await res.json()
    setMessage(data.message || data.error)
  }

  return (
    <div className="p-6">
      <h2 className="text-xl font-bold mb-4">Reset Password</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="password"
          placeholder="Enter new password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="border p-2 mb-2 block"
        />
        <button className="bg-green-500 text-white px-4 py-2">Reset Password</button>
      </form>
      {message && <p className="mt-3">{message}</p>}
    </div>
  )
}
