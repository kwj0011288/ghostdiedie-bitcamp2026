import Button from '../components/Button'
import backgroundImg from '../assets/background/background.webp'

import calibrateVid from '../assets/howtoplay/calabrate.webm'
import headVid from '../assets/howtoplay/head.webm'
import jumpVid from '../assets/howtoplay/jump.webm'
import kickVid from '../assets/howtoplay/kick.webm'
import moveLeftVid from '../assets/howtoplay/move_left.webm'
import moveRightVid from '../assets/howtoplay/move_right.webm'
import punchVid from '../assets/howtoplay/puch.webm'

const MOVES = [
 
  { src: moveLeftVid,  label: 'Move Left',   desc: 'Shift your body left to sidestep or dodge the opponent.' },
  { src: moveRightVid, label: 'Move Right',  desc: 'Shift your body right to reposition or advance.' },
  { src: jumpVid,      label: 'Jump',        desc: 'Jump up to leap over attacks and reposition.' },
  { src: punchVid,     label: 'Punch',       desc: 'Extend your arm forward to throw a punch.' },
  { src: kickVid,      label: 'Kick',        desc: 'Raise your leg to deliver a powerful kick.' },
  { src: headVid,      label: 'Head Attack', desc: 'Lean your head forward to trigger a head strike.' },
  { src: calibrateVid, label: 'Calibrate',   desc: 'Stand in frame and hold still to calibrate your position before the match.' },
]

function MoveCard({ src, label, desc }) {
  return (
    <div className="relative flex flex-col border border-white/12 bg-black/75 overflow-hidden shadow-[0_8px_40px_rgba(0,0,0,0.6)]">
      {/* corner brackets */}
      <span className="absolute top-2 left-2 z-10 w-3 h-3 border-t border-l border-white/30 pointer-events-none" />
      <span className="absolute top-2 right-2 z-10 w-3 h-3 border-t border-r border-white/30 pointer-events-none" />
      <span className="absolute bottom-2 left-2 z-10 w-3 h-3 border-b border-l border-white/30 pointer-events-none" />
      <span className="absolute bottom-2 right-2 z-10 w-3 h-3 border-b border-r border-white/30 pointer-events-none" />

      <div className="relative aspect-video bg-black">
        <video
          src={src}
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
        />
        {/* scanline overlay */}
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.02) 3px, rgba(255,255,255,0.02) 4px)' }}
        />
        {/* label badge on video */}
        <div className="absolute top-5 left-5">
          <p className="text-[9px] font-black tracking-[0.3em] uppercase text-white/50">{label}</p>
        </div>
      </div>
      <div className="px-5 py-4">
        <p className="text-sm text-white/70 leading-snug">{desc}</p>
      </div>
    </div>
  )
}

export default function HowToPlay({ onBack }) {
  return (
    <div
      className="min-h-screen flex flex-col relative select-none"
      style={{
        backgroundImage: `url(${backgroundImg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="fixed inset-0 bg-black/75 pointer-events-none" />

      {/* Sticky header */}
      <div className="sticky top-0 z-20 backdrop-blur-md bg-black/60 border-b border-white/10">
        <div className="flex items-center gap-4 px-8 py-4 max-w-[1400px] mx-auto w-full">
          <Button variant="ghost" onClick={onBack}>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </Button>
          <div className="flex-1 text-center">
            <p className="text-[10px] font-black tracking-[0.4em] text-white/35 uppercase">Controls</p>
            <h1 className="text-xl font-black tracking-[0.2em] text-white mt-0.5 uppercase">How to Play</h1>
          </div>
          <div className="w-20" />
        </div>
      </div>

      {/* Scrollable grid */}
      <div className="relative z-10 px-8 py-8">
        <div className="mx-auto max-w-[1200px] grid grid-cols-1 lg:grid-cols-2 gap-6">
          {MOVES.map(move => (
            <MoveCard key={move.label} {...move} />
          ))}
        </div>
      </div>
    </div>
  )
}
