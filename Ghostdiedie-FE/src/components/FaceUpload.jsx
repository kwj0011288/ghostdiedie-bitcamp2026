import { useCallback, useEffect, useRef, useState } from 'react'
import { uploadFace } from '../api/client'

// Corner bracket overlay for the HUD targeting feel
function ScanBrackets({ color = 'rgba(255,255,255,0.7)' }) {
  const s = { position: 'absolute', width: 18, height: 18 }
  const line = { background: color }
  return (
    <>
      {/* top-left */}
      <span style={{ ...s, top: 8, left: 8 }}>
        <span style={{ ...line, position: 'absolute', top: 0, left: 0, width: 18, height: 2 }} />
        <span style={{ ...line, position: 'absolute', top: 0, left: 0, width: 2, height: 18 }} />
      </span>
      {/* top-right */}
      <span style={{ ...s, top: 8, right: 8 }}>
        <span style={{ ...line, position: 'absolute', top: 0, right: 0, width: 18, height: 2 }} />
        <span style={{ ...line, position: 'absolute', top: 0, right: 0, width: 2, height: 18 }} />
      </span>
      {/* bottom-left */}
      <span style={{ ...s, bottom: 8, left: 8 }}>
        <span style={{ ...line, position: 'absolute', bottom: 0, left: 0, width: 18, height: 2 }} />
        <span style={{ ...line, position: 'absolute', bottom: 0, left: 0, width: 2, height: 18 }} />
      </span>
      {/* bottom-right */}
      <span style={{ ...s, bottom: 8, right: 8 }}>
        <span style={{ ...line, position: 'absolute', bottom: 0, right: 0, width: 18, height: 2 }} />
        <span style={{ ...line, position: 'absolute', bottom: 0, right: 0, width: 2, height: 18 }} />
      </span>
    </>
  )
}

// Person silhouette icon
function FighterIcon() {
  return (
    <svg viewBox="0 0 40 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-10 h-14 opacity-30">
      <circle cx="20" cy="10" r="8" stroke="white" strokeWidth="2" />
      <path d="M8 24C8 20 12 18 20 18C28 18 32 20 32 24L30 42H10L8 24Z" stroke="white" strokeWidth="2" strokeLinejoin="round" />
      <path d="M10 42L8 58" stroke="white" strokeWidth="2" strokeLinecap="round" />
      <path d="M30 42L32 58" stroke="white" strokeWidth="2" strokeLinecap="round" />
      <path d="M8 26L2 32" stroke="white" strokeWidth="2" strokeLinecap="round" />
      <path d="M32 26L38 32" stroke="white" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export default function FaceUpload({ faceUrl, onFaceUploaded, readOnly = false, helperText }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    setCameraOpen(false)
  }, [])

  useEffect(() => stopCamera, [stopCamera])

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
      videoRef.current.play().catch(() => {})
    }
  }, [cameraOpen])

  async function openCamera() {
    if (readOnly) return
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
        audio: false,
      })
      streamRef.current = stream
      setCameraOpen(true)
    } catch {
      setError('Camera access is unavailable.')
    }
  }

  async function capture() {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    const size = Math.min(video.videoWidth, video.videoHeight)
    canvas.width = size
    canvas.height = size

    const ctx = canvas.getContext('2d')
    const sx = (video.videoWidth - size) / 2
    const sy = (video.videoHeight - size) / 2
    ctx.translate(size, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(video, sx, sy, size, size, 0, 0, size, size)

    stopCamera()
    setLoading(true)

    try {
      const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.9))
      const file = new File([blob], 'face.jpg', { type: 'image/jpeg' })
      const data = await uploadFace(file)
      onFaceUploaded(data.face_id, data.face_url)
    } catch {
      setError('Face detection failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full flex flex-col items-center gap-3">
      <canvas ref={canvasRef} className="hidden" />

      {/* Viewfinder — camera open */}
      {!readOnly && cameraOpen && (
        <div className="relative w-40 h-40 overflow-hidden rounded-none border border-white/25 bg-black">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover scale-x-[-1]"
          />
          {/* HUD scan lines */}
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.02) 3px, rgba(255,255,255,0.02) 4px)' }}
          />
          <ScanBrackets color="rgba(255,255,255,0.9)" />
          {/* Scanning label */}
          <p className="absolute top-2 left-1/2 -translate-x-1/2 text-[9px] font-black tracking-[0.25em] uppercase text-white/60">
            SCANNING
          </p>
          {/* Capture button */}
          <button
            type="button"
            onClick={capture}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-4 py-1.5 rounded-sm bg-white text-gray-900 text-[10px] font-black tracking-[0.2em] uppercase hover:bg-gray-100 active:scale-95 transition-all shadow-lg"
          >
            CAPTURE
          </button>
        </div>
      )}

      {/* Preview / trigger */}
      {(readOnly || !cameraOpen) && (
        <button
          type="button"
          onClick={readOnly ? undefined : openCamera}
          disabled={loading || readOnly}
          className={[
            'group relative w-40 h-40 overflow-hidden rounded-none border bg-black flex flex-col items-center justify-center shrink-0 transition-all duration-150',
            readOnly
              ? 'border-white/15 cursor-default'
              : faceUrl
                ? 'border-white/25 hover:border-white/50'
                : 'border-white/20 hover:border-white/50',
          ].join(' ')}
        >
          {/* Scan-line overlay */}
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.025) 3px, rgba(255,255,255,0.025) 4px)' }}
          />

          {faceUrl ? (
            <img src={faceUrl} alt="Fighter" className="w-full h-full object-cover scale-140" />
          ) : loading ? (
            <div className="flex flex-col items-center gap-2">
              <svg className="w-6 h-6 text-white/50 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              <p className="text-[9px] font-black tracking-[0.2em] text-white/40 uppercase">Processing</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1">
              <FighterIcon />
              <p className="text-[9px] font-black tracking-[0.2em] text-white/40 uppercase mt-1">Register Fighter</p>
            </div>
          )}

          <ScanBrackets color={faceUrl ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.25)'} />

          {/* Retake overlay */}
          {faceUrl && !loading && !readOnly && (
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182" />
              </svg>
              <p className="text-[9px] font-black tracking-[0.2em] text-white uppercase">Retake</p>
            </div>
          )}
        </button>
      )}

      <p className="text-xs text-gray-400 text-center">
        {helperText || (
          readOnly
            ? 'Profile photo locked in. Change it on the start screen.'
            : cameraOpen
              ? 'Face the camera and press CAPTURE.'
              : faceUrl
                ? 'Hover to retake your fighter photo.'
                : 'Register your face to enter the arena.'
        )}
      </p>

      {error && <p className="text-xs text-red-400 text-center">{error}</p>}
    </div>
  )
}
