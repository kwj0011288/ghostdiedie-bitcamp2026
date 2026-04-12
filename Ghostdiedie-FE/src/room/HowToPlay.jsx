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
    <div className="flex flex-col rounded-[24px] border border-white/12 bg-black/55 overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
      <div className="relative aspect-video bg-black">
        <video
          src={src}
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
        />
      </div>
      <div className="px-5 py-4">
        <p className="text-[11px] font-black tracking-[0.3em] uppercase text-white/40 mb-1.5">{label}</p>
        <p className="text-base text-white/80 leading-snug">{desc}</p>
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
      <div className="fixed inset-0 bg-black/70 pointer-events-none" />

      {/* Sticky header */}
      <div className="sticky top-0 z-20 backdrop-blur-md bg-black/40 border-b border-white/8">
        <div className="flex items-center gap-4 px-8 py-4 max-w-[1400px] mx-auto w-full">
          <Button variant="ghost" onClick={onBack}>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </Button>
          <div className="flex-1 text-center">
            <p className="text-[10px] font-bold tracking-[0.4em] text-white/35 uppercase">Controls</p>
            <h1 className="text-2xl font-black tracking-wide text-white mt-0.5">HOW TO PLAY</h1>
          </div>
          <div className="w-20" />
        </div>
      </div>

      {/* Scrollable grid */}
      <div className="relative z-10 px-8 py-8">
        <div className="mx-auto max-w-[1200px] grid grid-cols-1 lg:grid-cols-2 gap-8">
          {MOVES.map(move => (
            <MoveCard key={move.label} {...move} />
          ))}
        </div>
      </div>
    </div>
  )
}
