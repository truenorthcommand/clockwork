import { useId } from 'react';

interface ClockFaceProps {
  hours: number;
  minutes: number;
  seconds: number;
  className?: string;
  /** Omit when an adjacent text clock already announces the time. */
  label?: string;
}

const ticks = Array.from({ length: 60 }, (_, index) => {
  const fiveMinutes = index % 5 === 0;
  const quarterHour = index % 15 === 0;
  return (
    <line
      key={index}
      x1="100" y1="14" x2="100" y2={quarterHour ? 25 : fiveMinutes ? 23 : 18}
      stroke={quarterHour ? '#e8edf1' : fiveMinutes ? '#a6b8c8' : '#758b9e'}
      strokeWidth={quarterHour ? 2.6 : fiveMinutes ? 2 : 1.1}
      transform={`rotate(${index * 6} 100 100)`}
    />
  );
});

export default function ClockFace({ hours, minutes, seconds, className, label }: ClockFaceProps) {
  const id = useId().replace(/[^\w-]/g, '');
  const hourAngle = ((hours % 12) + minutes / 60 + seconds / 3600) * 30;
  const minuteAngle = (minutes + seconds / 60) * 6;

  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%" className={className}
      xmlns="http://www.w3.org/2000/svg" role={label ? 'img' : undefined}
      aria-label={label} aria-hidden={label ? undefined : true} focusable="false"
      style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <radialGradient id={`${id}-face`} cx="0.38" cy="0.28" r="0.84">
          <stop stopColor="#243347" />
          <stop offset="0.72" stopColor="#17263a" />
          <stop offset="1" stopColor="#112031" />
        </radialGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#53677c" /><stop offset="0.52" stopColor="#26394e" />
          <stop offset="1" stopColor="#435970" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r="97.5" fill="#132135" stroke={`url(#${id}-rim)`} strokeWidth="1.5" />
      <circle cx="100" cy="100" r="92.5" fill={`url(#${id}-face)`} stroke="#44586d" strokeWidth="0.9" />
      <circle cx="100" cy="100" r="75.5" fill="none" stroke="#8194a8" strokeOpacity=".15" strokeWidth=".7" />
      <g>{ticks}</g>
      <g textAnchor="middle" fill="#d4dee7" fontFamily="Arial, Helvetica, sans-serif" fontSize="17" fontWeight="600">
        <text x="100" y="46">12</text><text x="160.5" y="106">3</text>
        <text x="100" y="166">6</text><text x="39.5" y="106">9</text>
      </g>
      <g strokeLinejoin="round">
        <path d="M97.5 106 96.8 92 97.1 64 100 56 102.9 64 103.2 92 102.5 106Z"
          transform={`rotate(${hourAngle} 100 100)`} fill="#ecf1f6" stroke="#f8fafc" strokeWidth=".6" />
        <path d="M98.2 109 97.8 91 98.5 39 100 32 101.5 39 102.2 91 101.8 109Z"
          transform={`rotate(${minuteAngle} 100 100)`} fill="#f8fafc" stroke="#f8fafc" strokeWidth=".5" />
      </g>
      <g transform={`rotate(${seconds * 6} 100 100)`}>
        <path d="M100 21v97.5" stroke="#ff832d" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M100 113v6.5" stroke="#ff832d" strokeWidth="3.2" strokeLinecap="round" />
      </g>
      <circle cx="100" cy="100" r="5.1" fill="#f97316" stroke="#152438" strokeWidth="1.3" />
      <circle cx="100" cy="100" r="1.6" fill="#f8fafc" />
    </svg>
  );
}
