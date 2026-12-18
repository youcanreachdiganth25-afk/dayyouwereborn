// Little white dots behind the globe. Positions come from a fixed formula,
// so the server and the browser always draw the same sky.
const random = n => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

export const STARS = Array.from({ length: 220 }, (_, i) => ({
  x: Number((random(i + 1) * 100).toFixed(2)),
  y: Number((random(i + 1001) * 100).toFixed(2)),
  r: Number((0.4 + random(i + 2001) * 1.1).toFixed(2)),
  opacity: Number((0.35 + random(i + 3001) * 0.65).toFixed(2))
}));

export default function Stars() {
  return (
    <svg className="stars" aria-hidden="true">
      {STARS.map((s, i) => (
        <circle key={i} cx={`${s.x}%`} cy={`${s.y}%`} r={s.r} fill="#fff" opacity={s.opacity} />
      ))}
    </svg>
  );
}