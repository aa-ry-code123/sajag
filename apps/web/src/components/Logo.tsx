/** SAJAG mark: a shield holding a watchful eye with a marigold iris. */
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <path d="M32 3 L56 12 V30 C56 46 45 56 32 61 C19 56 8 46 8 30 V12 Z" fill="#f4a62a" />
      <path d="M32 8 L51 15.5 V30 C51 43 42.5 51 32 55.5 C21.5 51 13 43 13 30 V15.5 Z" fill="#0e3b43" />
      <path d="M15 32 C21 22 43 22 49 32 C43 42 21 42 15 32 Z" fill="#fbf3e4" />
      <circle cx="32" cy="32" r="7.5" fill="#f4a62a" />
      <circle cx="32" cy="32" r="3.4" fill="#0e3b43" />
      <circle cx="34.3" cy="29.8" r="1.4" fill="#fff" />
    </svg>
  );
}

/** Coloured initials badge used for avatars and NPC portraits. */
export function Badge({ name, color, size = 64 }: { name: string; color: string; size?: number }) {
  const initials = name.replace(/\(.*\)/, '').split(/\s+/).filter(Boolean).filter((w) => !/^(mr|mrs|ms)\.?$/i.test(w)).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return <div className="avatar" style={{ width: size, height: size, background: color }}>{initials}</div>;
}
