"use client"

import { useState, useCallback } from "react"
import {
  uploadFile,
  deleteFile,
  type FileUploadOptions,
  type UploadResult,
  FileUploadError,
} from "@/lib/utils/file-upload"

interface UseFileUploadOptions extends FileUploadOptions {
  onSuccess?: (result: UploadResult) => void
  onError?: (error: FileUploadError) => void
}

export function useFileUpload(token: string, options: UseFileUploadOptions) {
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const upload = useCallback(
    async (file: File): Promise<UploadResult | null> => {
      if (!token) {
        const error = new FileUploadError("Authentication token required")
        setError(error.message)
        options.onError?.(error)
        return null
      }

      setIsUploading(true)
      setError(null)
      setUploadProgress(0)

      try {
        // Simulate progress for better UX
        const progressInterval = setInterval(() => {
          setUploadProgress((prev) => Math.min(prev + 10, 90))
        }, 100)

        const result = await uploadFile(file, options, token)

        clearInterval(progressInterval)
        setUploadProgress(100)

        setTimeout(() => {
          setUploadProgress(0)
          setIsUploading(false)
        }, 500)

        options.onSuccess?.(result)
        return result
      } catch (error) {
        setIsUploading(false)
        setUploadProgress(0)

        const uploadError = error instanceof FileUploadError ? error : new FileUploadError("Upload failed")
        setError(uploadError.message)
        options.onError?.(uploadError)
        return null
      }
    },
    [token, options],
  )

  const remove = useCallback(
    async (url: string): Promise<boolean> => {
      if (!token) {
        setError("Authentication token required")
        return false
      }

      try {
        await deleteFile(url, token)
        return true
      } catch (error) {
        const deleteError = error instanceof FileUploadError ? error : new FileUploadError("Delete failed")
        setError(deleteError.message)
        return false
      }
    },
    [token],
  )

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    upload,
    remove,
    isUploading,
    uploadProgress,
    error,
    clearError,
  }
}
