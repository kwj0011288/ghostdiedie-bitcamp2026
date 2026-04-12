import { useState } from 'react'
import { registerUser } from '../api/client'
import Button from '../components/Button'
import FaceUpload from '../components/FaceUpload'
import backgroundImg from '../assets/background/background.webp'
import logoImg from '../assets/background/logo.webp'

export default function LobbyPage({
  playerName, setPlayerName,
  playerFaceUrl, playerFaceId, onFaceUploaded,
  onUserRegistered, onCreateGame, onJoinGame, onBack,
}) {
  const [registering, setRegistering] = useState(false)
  const [error, setError] = useState('')

  const ready = playerName.trim().length > 0 && !!playerFaceId

  async function handleAction(navigateFn) {
    if (!ready) return
    setRegistering(true)
    setError('')
    try {
      const data = await registerUser(playerName.trim(), playerFaceId)
      onUserRegistered(data.user_id)
      navigateFn()
    } catch (err) {
      setError(err.message)
    } finally {
      setRegistering(false)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden select-none"
      style={{
        backgroundImage: `url(${backgroundImg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="absolute inset-0 bg-black/50" />

      <Button
        onClick={onBack}
        variant="ghost"
        className="absolute top-6 left-6 z-20"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </Button>

      <div className="relative z-10 flex items-center gap-12 px-8 max-w-[1040px] w-full">
        <div className="animate-slide-to-left shrink-0 flex-1 flex justify-center">
          <img
            src={logoImg}
            alt="Ghost Die Die"
            className="w-[clamp(260px,34vw,500px)] drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)]"
          />
        </div>

        <div className="animate-fade-in-right flex-1 flex justify-center">
          <div className="flex flex-col items-center bg-black/75 backdrop-blur-xl border border-white/12 rounded-lg px-10 py-10 shadow-[0_8px_60px_rgba(0,0,0,0.7)] w-[360px] relative">
            {/* corner brackets */}
            <span className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-white/30" />
            <span className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-white/30" />
            <span className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-white/30" />
            <span className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-white/30" />

            <div className="w-full mb-5">
              <FaceUpload faceUrl={playerFaceUrl} onFaceUploaded={onFaceUploaded} />
            </div>

            <div className="w-full mb-6">
              <label className="block text-[10px] font-black tracking-[0.3em] text-white/35 uppercase mb-2">
                Fighter Name
              </label>
              <input
                type="text"
                value={playerName}
                onChange={e => setPlayerName(e.target.value)}
                placeholder="ENTER NAME"
                maxLength={20}
                className="w-full h-12 rounded-lg bg-black/60 border border-white/20 px-4 text-white text-base font-black tracking-widest uppercase placeholder-white/20 focus:outline-none focus:border-white/50 focus:bg-black/80 transition-[border-color,background-color] duration-150"
              />
            </div>

            <div className="flex flex-col gap-3 w-full">
              <Button onClick={() => handleAction(onCreateGame)} disabled={!ready || registering} className="w-full justify-center">
                {registering ? 'Loading...' : 'Create Game'}
              </Button>
              <Button onClick={() => handleAction(onJoinGame)} disabled={!ready || registering} className="w-full justify-center">
                {registering ? 'Loading...' : 'Join Game'}
              </Button>
            </div>

            {error && (
              <p className="mt-4 text-sm text-red-400">{error}</p>
            )}

            {!ready && (
              <p className="mt-5 text-[11px] text-white/35 tracking-[0.15em] uppercase text-center">
                {!playerFaceId ? 'Register your face first.' : 'Enter your fighter name.'}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
