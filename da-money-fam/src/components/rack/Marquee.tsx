import { MARQUEE_HEIGHT } from '@/components/rack/layout'

export const MARQUEE_PHRASES = [
  'NEW DROPS',
  'DMF',
  'DA MONEY FAM',
  'LUXURY HIP-HOP',
  'SEE AVAILABILITY',
  'THE RACK',
]

export default function Marquee() {
  const text = MARQUEE_PHRASES.join('  •  ') + '  •  '
  return (
    <div
      className="pointer-events-none fixed bottom-0 left-0 right-0 z-50 flex items-center overflow-hidden bg-gold"
      style={{ height: MARQUEE_HEIGHT }}
      aria-hidden="true"
    >
      <div className="rack-marquee-track flex w-max items-center whitespace-nowrap leading-none">
        <span className="px-4 text-[16px] font-bold uppercase tracking-[0.22em] text-black md:text-[18px]">
          {text}
        </span>
        <span className="px-4 text-[16px] font-bold uppercase tracking-[0.22em] text-black md:text-[18px]">
          {text}
        </span>
      </div>
    </div>
  )
}
