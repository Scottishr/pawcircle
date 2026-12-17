import { useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

function BoneSvg({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 28 16" width={size} height={Math.round((size * 16) / 28)} fill="none" aria-hidden="true">
      <path
        d="M5.5 1.5a3.5 3.5 0 0 0-3.5 3.5c0 1.2.6 2.2 1.5 2.8-.9.6-1.5 1.6-1.5 2.8a3.5 3.5 0 0 0 6.5 1.8h11a3.5 3.5 0 1 0 5-4.6 3.5 3.5 0 1 0-5-4.6h-11A3.5 3.5 0 0 0 5.5 1.5z"
        fill="currentColor"
      />
    </svg>
  );
}

function YarnSvg({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#F59E0B" />
      <path d="M4.5 9.5c4.5-1.6 10.5-1.6 15 0" stroke="#FFFBEB" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M5 14.5c4.5 1.6 10.5 1.6 14 0" stroke="#FFFBEB" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M9 3.5c-1.5 5-1.5 12 0 17" stroke="#FEF3C7" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M15 3.5c1.5 5 1.5 12 0 17" stroke="#FEF3C7" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M19.5 17.5c1.6.9 2.4 2.2 2.4 3.4" stroke="#E54D2E" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function FeatherSvg({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true">
      <path d="M19.5 4.5C15 4.5 9.5 8 7.5 14.5l2 2C16 14.5 19.5 9 19.5 4.5z" fill="#0F766E" />
      <path d="M19.5 4.5L5 19" stroke="#CCFBF1" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M13 8.5l2.5 2.5M10 11.5l2.5 2.5" stroke="#5EEAD4" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function PawSparkSvg() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <circle cx="12" cy="14.5" r="4.5" fill="#E54D2E" />
      <circle cx="7" cy="9" r="2" fill="#F59E0B" />
      <circle cx="12" cy="7" r="2" fill="#F59E0B" />
      <circle cx="17" cy="9" r="2" fill="#F59E0B" />
    </svg>
  );
}

/** Sculptural Dog-Bone CTA Button — wags & tracks mouse playfully on hover */
export function BoneButton({
  to,
  onClick,
  children,
  className = "",
}: {
  to?: string;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
}) {
  const [tilt, setTilt] = useState({ x: 0, y: 0, rot: 0 });
  const [pop, setPop] = useState(0);

  const onMove = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ x: nx * 7, y: ny * 4, rot: nx * 6 });
  };
  const onLeave = () => setTilt({ x: 0, y: 0, rot: 0 });
  const onPress = () => {
    setPop((p) => p + 1);
    onClick?.();
  };

  const inner = (
    <>
      <span className="bone-knobs left" aria-hidden="true" />
      <span className="bone-core">
        <span className="bone-ic"><BoneSvg size={18} /></span>
        <span>{children}</span>
      </span>
      <span className="bone-knobs right" aria-hidden="true" />
      {pop > 0 && <span key={pop} className="toy-burst" aria-hidden="true"><PawSparkSvg /></span>}
    </>
  );

  const style = {
    transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0) rotate(${tilt.rot}deg)`,
  };

  if (to) {
    return (
      <Link to={to} className={"btn-bone " + className} style={style} onMouseMove={onMove} onMouseLeave={onLeave} onClick={onPress}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" className={"btn-bone " + className} style={style} onMouseMove={onMove} onMouseLeave={onLeave} onClick={onPress}>
      {inner}
    </button>
  );
}

/** Playable Cat-Toy Yarn-Ball Button — yarn ball rolls & bats away from cursor */
export function CatToyButton({
  to,
  onClick,
  children,
  className = "",
}: {
  to?: string;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
}) {
  const [yarn, setYarn] = useState({ x: 0, y: 0, spin: 0 });
  const spinRef = useRef(0);

  const onMove = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    spinRef.current += nx * 18;
    setYarn({ x: -nx * 10, y: -ny * 6, spin: spinRef.current });
  };
  const onLeave = () => setYarn((y) => ({ x: 0, y: 0, spin: y.spin }));

  const inner = (
    <>
      <span
        className="yarn-ball"
        aria-hidden="true"
        style={{ transform: `translate3d(${yarn.x}px, ${yarn.y}px, 0) rotate(${yarn.spin}deg)` }}
      >
        <YarnSvg size={19} />
      </span>
      <span>{children}</span>
    </>
  );

  if (to) {
    return (
      <Link to={to} className={"btn-yarn " + className} onMouseMove={onMove} onMouseLeave={onLeave} onClick={onClick}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" className={"btn-yarn " + className} onMouseMove={onMove} onMouseLeave={onLeave} onClick={onClick}>
      {inner}
    </button>
  );
}

/** Interactive Pet-Toy Playground Bar — 100% custom vector SVGs, zero emojis */
export function PetPlayBar() {
  const [ballX, setBallX] = useState(0);
  const [ballSpin, setBallSpin] = useState(0);
  const [boneWag, setBoneWag] = useState(0);
  const [feather, setFeather] = useState({ x: 0, rot: 0 });
  const [mood, setMood] = useState("Hover or swipe the toys to play");
  const [bats, setBats] = useState(0);

  const batYarn = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const nextX = Math.max(-24, Math.min(24, -nx * 48));
    setBallX(nextX);
    setBallSpin((s) => s + (nx >= 0 ? -42 : 42));
    setBats((b) => b + 1);
    setMood("Purr — yarn ball rolling");
  };

  const wagBone = () => {
    setBoneWag((w) => (w === 1 ? -1 : 1));
    setBats((b) => b + 1);
    setMood("Tail wag — ready for a treat");
  };

  const swayFeather = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    setFeather({ x: nx * 16, rot: nx * 28 });
    setMood("Pounce — feather wand swooshed");
  };

  return (
    <div className="play-bar" aria-label="Interactive pet toy playground">
      <div className="play-label">
        <span className="play-dot" />
        <span>{mood}</span>
        {bats > 0 && <b className="play-count">{bats} plays</b>}
      </div>
      <div className="play-toys">
        <div className="toy-pad toy-coral" onMouseEnter={wagBone} onClick={wagBone}>
          <span className="toy-svg" style={{ color: "#E54D2E", transform: `rotate(${boneWag * 18}deg) scale(${boneWag ? 1.15 : 1})` }}>
            <BoneSvg size={22} />
          </span>
          <span className="toy-name">Squeaky bone</span>
        </div>

        <div className="toy-pad toy-amber" onMouseMove={batYarn} onMouseLeave={() => setBallX(0)}>
          <span className="toy-svg" style={{ transform: `translate3d(${ballX}px, 0, 0) rotate(${ballSpin}deg)` }}>
            <YarnSvg size={20} />
          </span>
          <span className="toy-name">Bat yarn</span>
        </div>

        <div className="toy-pad toy-teal" onMouseMove={swayFeather} onMouseLeave={() => setFeather({ x: 0, rot: 0 })}>
          <span className="toy-svg" style={{ transform: `translate3d(${feather.x}px, -2px, 0) rotate(${feather.rot}deg)` }}>
            <FeatherSvg size={20} />
          </span>
          <span className="toy-name">Feather wand</span>
        </div>
      </div>
    </div>
  );
}
