"use client"

import type React from "react"

import { useCallback, useState } from "react"
import { useDropzone } from "react-dropzone"
import { Progress } from "@/components/ui/progress"
import { useFileUpload } from "@/hooks/use-file-upload"
import { isImageFile, getImagePreviewUrl } from "@/lib/utils/file-upload"
import type { FileUploadOptions, UploadResult } from "@/lib/utils/file-upload"

interface FileUploadZoneProps extends FileUploadOptions {
  token: string
  onUploadComplete: (result: UploadResult) => void
  className?: string
  children?: React.ReactNode
}

export function FileUploadZone({ token, onUploadComplete, className, children, ...options }: FileUploadZoneProps) {
  const [preview, setPreview] = useState<string | null>(null)

  const { upload, isUploading, uploadProgress, error, clearError } = useFileUpload(token, {
    ...options,
    onSuccess: (result) => {
      setPreview(null)
      onUploadComplete(result)
    },
  })

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0]
      if (!file) return

      clearError()

      // Show preview for images
      if (isImageFile(file.type)) {
        try {
          const previewUrl = await getImagePreviewUrl(file)
          setPreview(previewUrl)
        } catch (error) {
          console.error("Error generating preview:", error)
        }
      }

      await upload(file)
    },
    [upload, clearError],
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    disabled: isUploading,
  })

  return (
    <div className={className}>
      <div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
          ${isDragActive ? "border-blue-500 bg-blue-50 dark:bg-blue-950" : "border-gray-300 dark:border-gray-600"}
          ${isUploading ? "opacity-50 cursor-not-allowed" : "hover:border-gray-400 dark:hover:border-gray-500"}
        `}
      >
        <input {...getInputProps()} />

        {preview ? (
          <div className="space-y-4">
            <img src={preview || "/placeholder.svg"} alt="Preview" className="max-w-full max-h-48 mx-auto rounded" />
            {isUploading && (
              <div className="space-y-2">
                <Progress value={uploadProgress} className="w-full" />
                <p className="text-sm text-gray-600 dark:text-gray-400">Uploading... {uploadProgress}%</p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {children || (
              <>
                <div className="text-4xl">📎</div>
                <div>
                  <p className="text-lg font-medium">
                    {isDragActive ? "Drop the file here" : "Drag & drop a file here, or click to select"}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Max size: {Math.round((options.maxSize || 10 * 1024 * 1024) / 1024 / 1024)}MB
                  </p>
                </div>
              </>
            )}

            {isUploading && (
              <div className="space-y-2">
                <Progress value={uploadProgress} className="w-full" />
                <p className="text-sm text-gray-600 dark:text-gray-400">Uploading... {uploadProgress}%</p>
              </div>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="mt-2 p-2 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}
    </div>
  )
}
