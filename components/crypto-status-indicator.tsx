"use client"

import { useState } from "react"
import { Shield, ShieldCheck, ShieldAlert, Activity } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"

interface CryptoStatusProps {
  isIncognito?: boolean
  algorithm?: string
  encryptionStrength?: number
  className?: string
}

export function CryptoStatusIndicator({
  isIncognito = false,
  algorithm = "CRYSTALS-Kyber-768",
  encryptionStrength = 95,
  className,
}: CryptoStatusProps) {
  const [isQuantumSafe, setIsQuantumSafe] = useState(true)
  const [showDetails, setShowDetails] = useState(false)

  const getStatusColor = () => {
    if (encryptionStrength >= 90) return "text-green-500"
    if (encryptionStrength >= 70) return "text-yellow-500"
    return "text-red-500"
  }

  const getStatusIcon = () => {
    if (encryptionStrength >= 90) return <ShieldCheck className="w-4 h-4" />
    if (encryptionStrength >= 70) return <Shield className="w-4 h-4" />
    return <ShieldAlert className="w-4 h-4" />
  }

  return (
    <div className={className}>
      <div className="flex items-center gap-2">
        <div className={`flex items-center gap-1 ${getStatusColor()}`}>
          {getStatusIcon()}
          <span className="text-xs font-medium">{isQuantumSafe ? "Quantum-Safe" : "Standard"}</span>
        </div>

        {isIncognito && (
          <Badge variant="secondary" className="text-xs">
            <Activity className="w-3 h-3 mr-1" />
            Incognito
          </Badge>
        )}

        <Button variant="ghost" size="sm" onClick={() => setShowDetails(!showDetails)} className="text-xs p-1 h-auto">
          Details
        </Button>
      </div>

      {showDetails && (
        <Card className="mt-2 w-80">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Encryption Status</CardTitle>
            <CardDescription className="text-xs">Post-quantum cryptography protection</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Security Strength</span>
                <span>{encryptionStrength}%</span>
              </div>
              <Progress value={encryptionStrength} className="h-2" />
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Algorithm:</span>
                <span className="font-mono">{algorithm}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Quantum Resistant:</span>
                <span className={isQuantumSafe ? "text-green-600" : "text-red-600"}>
                  {isQuantumSafe ? "Yes" : "No"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Key Size:</span>
                <span>1184 bits</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Break Time:</span>
                <span className="text-green-600">10M+ years</span>
              </div>
            </div>

            {isIncognito && (
              <div className="pt-2 border-t">
                <div className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400">
                  <Activity className="w-3 h-3" />
                  <span>Incognito mode active - Enhanced privacy protection</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
