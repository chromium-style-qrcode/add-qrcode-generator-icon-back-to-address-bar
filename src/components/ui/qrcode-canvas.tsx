import { useRef, useEffect, forwardRef } from 'react'

import { ErrorType, renderQRCodeToCanvas } from '@/src/hooks/use-qrcode'
import { DEFAULT_CONFIG } from '@/src/constant/default'

interface QRCodeCanvasProps extends Partial<{
  isLoading: boolean
  error: string | null
  errorType: string | null
}> {
  qrSize: number
  originalSize: number
  qrData: Uint8Array | null
  backgroundColor?: string
  styleVersion?: number
}

const withAlpha = (color: string, alpha: number) => {
  const hex = color.replace(/^#/, '')
  if (!/^[0-9a-f]{6}$/i.test(hex)) return `rgba(255, 255, 255, ${alpha})`
  const value = parseInt(hex, 16)
  const r = (value >> 16) & 255
  const g = (value >> 8) & 255
  const b = value & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export const QRCodeCanvas = forwardRef<HTMLCanvasElement, QRCodeCanvasProps>(
  (
    {
      error,
      qrData,
      qrSize,
      errorType,
      isLoading,
      originalSize,
      backgroundColor = DEFAULT_CONFIG.backgroundColor,
      styleVersion
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
      const canvas = canvasRef.current
      if (!canvas) return

      if (qrData && qrSize > 0) {
        renderQRCodeToCanvas(canvas, qrData, qrSize, originalSize)
        return
      }
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const size = 240

      canvas.height = canvas.width = size
      canvas.style.height = canvas.style.width = `${size}px`
      ctx.fillStyle = backgroundColor
      ctx.fillRect(0, 0, size, size)
    }, [qrData, qrSize, originalSize, backgroundColor, styleVersion])

    return (
      <>
        <canvas
          className='qr-canvas'
          ref={(node) => {
            canvasRef.current = node
            if (typeof ref === 'function') {
              ref(node)
            } else if (ref) {
              ref.current = node
            }
          }}
        />
        {/* Error overlay matching Chromium style */}
        {error && errorType !== ErrorType.InputTooLong && (
          <div
            className='absolute inset-0 flex items-center justify-center p-2.5'
            style={{ backgroundColor: withAlpha(backgroundColor, 0.9) }}
          >
            <p className='text-center text-xs leading-4 text-[#d93025]'>
              {error}
            </p>
          </div>
        )}
        {/* Loading overlay */}
        {isLoading && (
          <div
            className='absolute inset-0 flex items-center justify-center'
            style={{ backgroundColor: withAlpha(backgroundColor, 0.75) }}
          >
            <div className='h-8 w-8 animate-spin rounded-full border-b-2 border-[#1a73e8]'></div>
          </div>
        )}
      </>
    )
  }
)

QRCodeCanvas.displayName = 'QRCodeCanvas'
