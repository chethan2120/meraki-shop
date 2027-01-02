import type { ReactNode } from "react";
import type { Art } from "@/lib/data/quiz";

/** Flat little drawings for the scent quiz, all on a 200 by 200 sheet. */

const turn = (n: number, piece: ReactNode) => Array.from({ length: n }, (_, i) => <g key={i} transform={`rotate(${(360 / n) * i} 100 100)`}>{piece}</g>);
const star = (x: number, y: number, r: number, fill = "#fff") => {
  const k = r * 0.28;
  return <path key={`${x}-${y}`} d={`M${x} ${y - r}L${x + k} ${y - k}L${x + r} ${y}L${x + k} ${y + k}L${x} ${y + r}L${x - k} ${y + k}L${x - r} ${y}L${x - k} ${y - k}Z`} fill={fill} />;
};

const DRAWN: Record<Art, ReactNode> = {
  sun: <>{turn(12, <path d="M100 8 109 42H91Z" fill="#ffb31a" stroke="#ffb31a" strokeWidth="6" strokeLinejoin="round" />)}<circle cx="100" cy="100" r="47" fill="#ffd978" stroke="#ffb31a" strokeWidth="6" /></>,
  moon: <><path d="M132 22A82 82 0 1 0 178 128 66 66 0 1 1 132 22Z" fill="#fff1c4" />{star(150, 62, 11)}{star(176, 92, 6)}{star(120, 96, 6)}</>,
  citrus: <><circle cx="100" cy="100" r="96" fill="#ff9d2e" /><circle cx="100" cy="100" r="86" fill="#fff6de" />{turn(10, <path d="M100 92C88 62 84 40 88 24Q100 17 112 24C116 40 112 62 100 92Z" fill="#ffd98a" />)}</>,
  flower: <>{turn(8, <><path d="M100 96C72 70 74 20 100 6 126 20 128 70 100 96Z" fill="#fff" /><path d="M100 82V36" stroke="#f6e3c0" strokeWidth="3" strokeLinecap="round" /></>)}<circle cx="100" cy="100" r="20" fill="#ff9d2e" /></>,
  balloon: (
    <>
      <path d="M100 8C52 8 22 42 22 82c0 34 34 58 54 74h48c20-16 54-40 54-74 0-40-30-74-78-74Z" fill="#ff8f7d" />
      <path d="M100 8c-26 0-40 36-40 74 0 34 14 58 24 74h32c10-16 24-40 24-74 0-38-14-74-40-74Z" fill="#fff3da" />
      <path d="M100 8c-10 0-16 36-16 74 0 34 6 58 10 74h12c4-16 10-40 10-74 0-38-6-74-16-74Z" fill="#ff8f7d" />
      <path d="M80 156 86 176M120 156 114 176" stroke="#8a5a34" strokeWidth="4" />
      <rect x="82" y="174" width="36" height="22" rx="4" fill="#b97a45" />
    </>
  ),
  heart: <><path d="M100 184C40 142 12 108 12 70 12 40 34 20 60 20c18 0 32 10 40 26 8-16 22-26 40-26 26 0 48 20 48 50 0 38-28 72-88 114Z" fill="#e8455f" /><path d="M40 74c0-16 10-26 24-28" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="10" strokeLinecap="round" /></>,
  cup: (
    <>
      <path d="M68 62c-12-14 12-22 0-38M100 62c-12-14 12-22 0-38M132 62c-12-14 12-22 0-38" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
      <path d="M150 98h14a24 24 0 0 1 0 48h-22" fill="none" stroke="#c2603f" strokeWidth="13" />
      <path d="M34 80h124v46a56 56 0 0 1-56 56H90a56 56 0 0 1-56-56Z" fill="#e0795a" />
      <ellipse cx="96" cy="80" rx="62" ry="13" fill="#6b3a24" />
      <path d="M96 166c-20-14-30-24-30-38a15 15 0 0 1 30-6 15 15 0 0 1 30 6c0 14-10 24-30 38Z" fill="#fff" fillOpacity=".9" />
    </>
  ),
  eye: (
    <>
      <path d="M6 104C34 62 66 44 100 44s66 18 94 60c-28 38-60 56-94 56S34 142 6 104Z" fill="#fff" />
      <circle cx="100" cy="102" r="42" fill="#7d5bd0" /><circle cx="100" cy="102" r="22" fill="#2a1b14" /><circle cx="114" cy="88" r="9" fill="#fff" />
      <path d="M38 46 28 28M68 30 63 11M100 25V5M132 30l5-19M162 46l10-18" stroke="#2a1b14" strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  disco: (
    <>
      <path d="M100 0v30" stroke="#2a1b14" strokeWidth="4" /><circle cx="100" cy="106" r="76" fill="#b78af0" />
      <path d="M100 30c-60 30-60 122 0 152M100 30c60 30 60 122 0 152M100 30v152M29 80h142M24 106h152M29 132h142M50 50h100M50 162h100" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="3.5" />
      <path d="M74 81h25v24H72ZM101 107h27l-2 24h-25ZM52 107h19l3 24H56Z" fill="#fff" fillOpacity=".85" />
      {star(168, 40, 20)}{star(26, 168, 15)}{star(30, 42, 10)}
    </>
  ),
  rose: (
    <>
      <path d="M100 120v76" stroke="#4f8a4b" strokeWidth="8" strokeLinecap="round" /><path d="M100 176c-34 4-48-12-50-32 28-2 46 8 50 32ZM100 164c30 0 44-14 46-32-26 0-42 10-46 32Z" fill="#6bb063" />
      <circle cx="100" cy="74" r="64" fill="#d83a52" />
      <path d="M40 60c22 50 96 54 120 2M52 34c12 46 74 56 100 12M76 20c-6 34 46 46 58 6" fill="none" stroke="#ffb3ba" strokeWidth="7" strokeLinecap="round" />
      <circle cx="101" cy="36" r="9" fill="#ffb3ba" />
    </>
  ),
  bubbles: (
    <>
      <path d="M26 20h96a18 18 0 0 1 18 18v50a18 18 0 0 1-18 18H66l-30 26v-26H26A18 18 0 0 1 8 88V38a18 18 0 0 1 18-18Z" fill="#fff" />
      <path d="M84 84h92a18 18 0 0 1 18 18v46a18 18 0 0 1-18 18h-8v24l-28-24H84a18 18 0 0 1-18-18v-46a18 18 0 0 1 18-18Z" fill="#d9633f" />
      <circle cx="102" cy="125" r="8" fill="#fff" /><circle cx="130" cy="125" r="8" fill="#fff" /><circle cx="158" cy="125" r="8" fill="#fff" />
      <path d="M34 48h72M34 66h40" stroke="#f0b64a" strokeWidth="8" strokeLinecap="round" />
    </>
  ),
  compass: (
    <>
      <circle cx="100" cy="100" r="94" fill="#c98b2f" /><circle cx="100" cy="100" r="78" fill="#fffaf0" />
      {turn(12, <path d="M100 30v9" stroke="#2a1b14" strokeWidth="4" strokeLinecap="round" />)}
      <g transform="rotate(38 100 100)"><path d="M100 42 116 100H84Z" fill="#e04b3c" /><path d="M100 158 84 100h32Z" fill="#3c5f9e" /></g><circle cx="100" cy="100" r="7" fill="#2a1b14" />
    </>
  ),
  window: (
    <>
      <rect x="32" y="6" width="136" height="188" rx="64" fill="#fff" /><rect x="50" y="24" width="100" height="152" rx="48" fill="#7cc4f2" />
      <circle cx="120" cy="66" r="17" fill="#ffd052" />
      <path d="M50 126c6-14 22-16 30-6 6-18 34-18 38 2 12-8 28-2 32 10v6a48 38 0 0 1-48 38h-4a48 38 0 0 1-48-38Z" fill="#fff" />
    </>
  ),
  bow: (
    <>
      <path d="M90 84C62 54 30 44 14 52c-8 26-8 70 0 96 16 8 48-2 76-32ZM110 84c28-30 60-40 76-32 8 26 8 70 0 96-16 8-48-2-76-32Z" fill="#5b43a8" />
      <path d="M88 92C66 84 48 82 32 86M88 108c-22 8-40 10-56 6M112 92c22-8 40-10 56-6M112 108c22 8 40 10 56 6" stroke="#8b74d4" strokeWidth="6" strokeLinecap="round" fill="none" />
      <rect x="82" y="76" width="36" height="48" rx="10" fill="#433087" />
    </>
  ),
  dumbbell: (
    <g transform="rotate(-28 100 100)">
      <rect x="40" y="90" width="120" height="20" rx="6" fill="#8b6a50" /><rect x="34" y="48" width="30" height="104" rx="10" fill="#2a1b14" /><rect x="136" y="48" width="30" height="104" rx="10" fill="#2a1b14" />
      <rect x="10" y="66" width="24" height="68" rx="9" fill="#d9533a" /><rect x="166" y="66" width="24" height="68" rx="9" fill="#d9533a" />
    </g>
  ),
  flame: (
    <>
      <path d="M104 6c10 36 60 58 60 112a64 64 0 0 1-128 4c0-30 18-44 24-66 12 6 18 16 20 28 16-18 26-44 24-78Z" fill="#e5502f" />
      <path d="M102 76c6 24 34 32 34 62a36 36 0 0 1-72 0c0-16 10-24 14-36 6 4 10 8 12 16 8-12 12-24 12-42Z" fill="#ffc44d" />
      <path d="M30 190 170 168M30 168l140 22" stroke="#8a5a34" strokeWidth="12" strokeLinecap="round" />
    </>
  ),
  watch: (
    <>
      <path d="M70 48 76 4h48l6 44M70 152l6 44h48l6-44" fill="#8a5a34" /><circle cx="100" cy="100" r="64" fill="#d19a3a" /><circle cx="100" cy="100" r="52" fill="#fffaf0" />
      {turn(12, <path d="M100 55v7" stroke="#2a1b14" strokeWidth="4" strokeLinecap="round" />)}
      <path d="M100 100V70M100 100l22 13" stroke="#2a1b14" strokeWidth="6" strokeLinecap="round" /><rect x="163" y="92" width="12" height="16" rx="3" fill="#d19a3a" />
    </>
  ),
};

/** The colour of the card each drawing lies on. */
export const CARD: Record<Art, string> = {
  sun: "#ffe9a6", moon: "#6a60bf", citrus: "#ffcf7d", flower: "#ffd35c", balloon: "#a5daf7", heart: "#ffb9c4", cup: "#f8cfa6", eye: "#cdbff7", disco: "#ffaccd",
  rose: "#ffd9a8", bubbles: "#ffdb8a", compass: "#a9dcf7", window: "#c6e8a2", bow: "#d5cafa", dumbbell: "#ffd37c", flame: "#ffcfa0", watch: "#b9e3dd",
};

export const ScentArt = ({ name, className }: { name: Art; className?: string }) => (
  <svg viewBox="0 0 200 200" aria-hidden className={className}>{DRAWN[name]}</svg>
);
