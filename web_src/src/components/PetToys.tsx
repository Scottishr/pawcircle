import { useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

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
        <svg className="bone-ic" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M18.6 7.4a2.6 2.6 0 0 0-3.5 1.1l-.4.7H9.3l-.4-.7a2.6 2.6 0 1 0-3.7 3.5 2.6 2.6 0 1 0 3.7 3.5l.4-.7h5.4l.4.7a2.6 2.6 0 1 0 3.7-3.5 2.6 2.6 0 0 0-.2-4.6z" />
        </svg>
        <span>{children}</span>
      </span>
      <span className="bone-knobs right" aria-hidden="true" />
      {pop > 0 && <span key={pop} className="toy-burst" aria-hidden="true">🐾</span>}
    </>
  );

  const style = {
    transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0) rotate(${tilt.rot}deg)`,
  };

  if (to) {
    return (
      <Link
        to={to}
        className={"btn-bone " + className}
        style={style}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        onClick={onPress}
      >
        {inner}
      </Link>
    );
  }
  return (
    <button
      type="button"
      className={"btn-bone " + className}
      style={style}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onClick={onPress}
    >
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
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
          <circle cx="12" cy="12" r="9.5" fill="#F59E0B" />
          <path d="M4.5 9.5c4.5-1.5 10.5-1.5 15 0M5 14.5c4.5 1.5 10.5 1.5 14 0M9 3.5c-1.5 5-1.5 12 0 17M15 3.5c1.5 5 1.5 12 0 17" stroke="#FFFBEB" strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
        </svg>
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

/** Interactive Mini Pet-Toy Playground Bar — swipe/bat toys with your mouse! */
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
    const nextX = Math.max(-28, Math.min(28, -nx * 54));
    setBallX(nextX);
    setBallSpin((s) => s + (nx >= 0 ? -42 : 42));
    setBats((b) => b + 1);
    setMood("🧶 Purr! The yarn ball rolled!");
  };

  const wagBone = () => {
    setBoneWag((w) => (w === 1 ? -1 : 1));
    setBats((b) => b + 1);
    setMood("🦴 Tail wag! Ready for a treat!");
  };

  const swayFeather = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    setFeather({ x: nx * 16, rot: nx * 28 });
    setMood("🪶 Pounce! Feather wand swooshed!");
  };

  return (
    <div className="play-bar" aria-label="Interactive pet toy playground">
      <div className="play-label">
        <span className="play-dot" />
        <span>{mood}</span>
        {bats > 0 && <b className="play-count">{bats} plays</b>}
      </div>
      <div className="play-toys">
        <div
          className="toy-pad"
          onMouseEnter={wagBone}
          onClick={wagBone}
          title="Tap or hover the squeaky bone"
        >
          <span
            className="toy-glyph"
            style={{ transform: `rotate(${boneWag * 18}deg) scale(${boneWag ? 1.12 : 1})` }}
          >
            🦴
          </span>
          <span className="toy-name">Squeaky bone</span>
        </div>

        <div
          className="toy-pad"
          onMouseMove={batYarn}
          onMouseLeave={() => setBallX(0)}
          title="Swipe your mouse to bat the yarn ball"
        >
          <span
            className="toy-glyph"
            style={{ transform: `translate3d(${ballX}px, 0, 0) rotate(${ballSpin}deg)` }}
          >
            🧶
          </span>
          <span className="toy-name">Bat yarn</span>
        </div>

        <div
          className="toy-pad"
          onMouseMove={swayFeather}
          onMouseLeave={() => setFeather({ x: 0, rot: 0 })}
          title="Wave your mouse to play with the feather wand"
        >
          <span
            className="toy-glyph"
            style={{ transform: `translate3d(${feather.x}px, -2px, 0) rotate(${feather.rot}deg)` }}
          >
            🪶
          </span>
          <span className="toy-name">Feather wand</span>
        </div>
      </div>
    </div>
  );
}
