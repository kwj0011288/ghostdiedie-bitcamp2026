import { useEffect, useRef, useState } from 'react'
import { createRoom, confirmRoom, getRoomStatus } from '../api/client'
import Button from '../components/Button'
import FaceUpload from '../components/FaceUpload'
import backgroundImg from '../assets/background/background.webp'
import logoImg from '../assets/background/logo.webp'

function Dots() {
  return (
    <div className="flex gap-1.5 items-center">
      <span className="w-1.5 h-1.5 rounded-full bg-white/50 animate-bounce [animation-delay:0ms]" />
      <span className="w-1.5 h-1.5 rounded-full bg-white/50 animate-bounce [animation-delay:150ms]" />
      <span className="w-1.5 h-1.5 rounded-full bg-white/50 animate-bounce [animation-delay:300ms]" />
    </div>
  )
}

function formatTime(sec) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export default function CreateRoom({ userId, playerFaceUrl, onOpponentFaceUrl, onGameStart, onBack }) {
  const [roomCode, setRoomCode] = useState(null)
  const [phase, setPhase] = useState('creating')
  const [guest, setGuest] = useState(null)
  const [remaining, setRemaining] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  const pollRef = useRef(null)
  const phaseRef = useRef(phase)
  const countdownBlocked = phase === 'connecting' || phase === 'error' || phase === 'expired'

  // Keep phaseRef in sync so polling callback reads latest phase
  useEffect(() => { phaseRef.current = phase }, [phase])

  // 1. Create room on mount
  useEffect(() => {
    let alive = true

    async function init() {
      try {
        const data = await createRoom(userId)
        if (!alive) return
        setRoomCode(data.code)
        setRemaining(data.expires_in)
        setPhase('waiting')
      } catch (err) {
        if (alive) { setPhase('error'); setErrorMsg(err.message) }
      }
    }

    init()
    return () => { alive = false }
  }, [userId])

  // 2. Local countdown timer (ticks every second)
  useEffect(() => {
    if (remaining == null || remaining <= 0) return
    if (countdownBlocked) return

    const t = setInterval(() => {
      setRemaining(prev => {
        if (prev <= 1) {
          clearInterval(t)
          clearInterval(pollRef.current)
          setPhase('expired')
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(t)
  }, [countdownBlocked, remaining])

  // 3. Poll room/status
  useEffect(() => {
    if (!roomCode || phase === 'creating' || phase === 'connecting' || phase === 'error' || phase === 'expired') return

    let alive = true
    pollRef.current = setInterval(async () => {
      try {
        const status = await getRoomStatus(roomCode)
        if (!alive) return

        setRemaining(status.expires_in)

        const p = phaseRef.current
        if (status.guest && p === 'waiting') {
          setGuest(status.guest)
          onOpponentFaceUrl(status.guest.profile_image_url || null)
          setPhase('guest_joined')
        }

        if (status.both_confirmed && p === 'waiting_confirm') {
          clearInterval(pollRef.current)
          onGameStart(roomCode)
        }
      } catch (err) {
        if (!alive) return
        // 410 = expired
        if (err.message.includes('expired') || err.message.includes('410')) {
          clearInterval(pollRef.current)
          setRemaining(0)
          setPhase('expired')
        }
      }
    }, 2000)

    return () => { alive = false; clearInterval(pollRef.current) }
  }, [onGameStart, onOpponentFaceUrl, roomCode, phase])

  async function handleConfirm() {
    setPhase('confirming')
    try {
      const data = await confirmRoom(roomCode, userId)
      if (data.both_confirmed) {
        onGameStart(roomCode)
      } else {
        setPhase('waiting_confirm')
      }
    } catch (err) {
      setPhase('error')
      setErrorMsg(err.message)
    }
  }

  function handleBack() {
    clearInterval(pollRef.current)
    onBack()
  }

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden select-none"
      style={{
        backgroundImage: `url(${backgroundImg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="absolute inset-0 bg-black/50" />

      <div className="relative z-10 flex items-center gap-12 px-8 max-w-[1040px] w-full">
        <div className="shrink-0 flex-1 flex justify-center">
          <img
            src={logoImg}
            alt="Ghost Die Die"
            className="w-[clamp(260px,34vw,500px)] drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)]"
          />
        </div>

        <div className="flex-1 flex justify-center">
          <div className="relative flex flex-col items-center bg-black/75 backdrop-blur-xl border border-white/12 rounded-lg px-10 py-10 shadow-[0_8px_60px_rgba(0,0,0,0.7)] w-[360px]">
            {/* corner brackets */}
            <span className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-white/30" />
            <span className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-white/30" />
            <span className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-white/30" />
            <span className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-white/30" />

            <div className="w-full mb-5">
              <FaceUpload
                faceUrl={playerFaceUrl}
                readOnly
                helperText="Your registered face will be mapped onto your fighter."
              />
            </div>

            {phase === 'creating' && (
              <div className="flex flex-col items-center gap-3 py-4">
                <Dots />
                <p className="text-[10px] font-black tracking-[0.25em] uppercase text-white/40">Initializing room...</p>
              </div>
            )}

            {phase === 'error' && (
              <div className="flex flex-col items-center gap-4 py-6">
                <p className="text-xs text-red-400 text-center tracking-wide">{errorMsg}</p>
                <Button onClick={handleBack} className="w-full justify-center">Return to Lobby</Button>
              </div>
            )}

            {phase === 'expired' && (
              <div className="flex flex-col items-center gap-4 py-6">
                <p className="text-xs text-red-400 tracking-[0.2em] uppercase text-center">Room Expired</p>
                <Button onClick={handleBack} className="w-full justify-center">Return to Lobby</Button>
              </div>
            )}

            {!['creating', 'error', 'expired'].includes(phase) && roomCode && (
              <div className="flex flex-col items-center w-full">
                <p className="text-[10px] font-black tracking-[0.3em] text-white/35 uppercase mb-3">
                  Room Code
                </p>

                {/* Code box */}
                <div className="relative w-full border border-white/20 bg-black py-5 flex items-center justify-center mb-2">
                  <span className="font-black text-2xl tracking-[0.3em] text-white">
                    {roomCode}
                  </span>
                  <span className="absolute top-2 left-2 w-3 h-3 border-t border-l border-white/30" />
                  <span className="absolute top-2 right-2 w-3 h-3 border-t border-r border-white/30" />
                  <span className="absolute bottom-2 left-2 w-3 h-3 border-b border-l border-white/30" />
                  <span className="absolute bottom-2 right-2 w-3 h-3 border-b border-r border-white/30" />
                </div>

                <div className="flex items-center justify-between w-full mb-6">
                  <p className="text-[10px] text-white/35 tracking-[0.1em] uppercase">
                    Share with your opponent
                  </p>
                  {remaining != null && (
                    <span className={`text-[10px] font-black font-mono tracking-widest ${remaining < 60 ? 'text-red-400' : 'text-white/35'}`}>
                      {formatTime(remaining)}
                    </span>
                  )}
                </div>

                {phase === 'waiting' && (
                  <div className="flex items-center gap-2 text-white/35 mb-8">
                    <Dots />
                    <span className="text-[10px] font-black tracking-[0.2em] uppercase">Waiting for opponent</span>
                  </div>
                )}

                {phase === 'guest_joined' && guest && (
                  <div className="flex flex-col items-center gap-4 w-full mb-2">
                    <div className="flex flex-col items-center gap-2">
                      <p className="text-[10px] font-black tracking-[0.3em] text-white/35 uppercase">Opponent Detected</p>
                      <div className="flex items-center gap-3 mt-1">
                        {guest.profile_image_url && (
                          <img src={guest.profile_image_url} alt="" className="w-10 h-10 object-cover border border-white/20" />
                        )}
                        <span className="text-xl font-black tracking-wider text-white uppercase">{guest.name}</span>
                      </div>
                      <span className="text-[10px] font-black tracking-[0.2em] text-green-400 uppercase">Ready to fight</span>
                    </div>
                    <Button onClick={handleConfirm} className="w-full justify-center">
                      Confirm
                    </Button>
                  </div>
                )}

                {phase === 'confirming' && (
                  <div className="flex items-center gap-2 text-white/35 mb-8">
                    <Dots />
                    <span className="text-[10px] font-black tracking-[0.2em] uppercase">Confirming...</span>
                  </div>
                )}

                {phase === 'waiting_confirm' && (
                  <div className="flex items-center gap-2 text-white/35 mb-8">
                    <Dots />
                    <span className="text-[10px] font-black tracking-[0.2em] uppercase">Waiting for opponent</span>
                  </div>
                )}

                {phase === 'connecting' && (
                  <div className="flex items-center gap-2 text-green-400 mb-8">
                    <Dots />
                    <span className="text-[10px] font-black tracking-[0.2em] uppercase">Entering arena...</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
