import React, { useMemo, useRef, useState } from 'react';

interface AnimatedLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
  glowStrength?: 'soft' | 'strong';
}

const LOGO_URL = 'https://imgvb.com/images/2025/09/07/4d396afcf420fb8b058443c82e62c305.png';

export const AnimatedLogo: React.FC<AnimatedLogoProps> = ({ size = 'lg', showText = true, className = '', glowStrength = 'soft' }) => {
  const dims = useMemo(() => ({
    sm: 56,
    md: 72,
    lg: 96,
    xl: 128,
  } as const)[size], [size]);

  const containerRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0, s: 1 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (e.clientX - cx) / rect.width;  // -0.5..0.5
    const dy = (e.clientY - cy) / rect.height; // -0.5..0.5
    setTilt({ x: dy * -10, y: dx * 10, s: 1.02 });
  };
  const resetTilt = () => setTilt({ x: 0, y: 0, s: 1 });

  return (
    <div
      ref={containerRef}
      className={`relative inline-flex items-center gap-4 select-none will-change-transform ${className}`}
      style={{ perspective: 800 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
    >
      {/* Extra strong glow */}
      {glowStrength === 'strong' && (
        <div className="absolute -inset-10 rounded-[40%] blur-[60px] bg-fuchsia-500/30 animate-pulse" style={{ animationDuration: '2.8s' }} />
      )}
      {/* Core orb */}
      <div
        className="relative rounded-[28%] shadow-2xl overflow-visible"
        style={{
          width: dims,
          height: dims,
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(${tilt.s})`,
          transition: 'transform 300ms ease',
        }}
      >
        {/* Gradient body */}
        <div className="absolute inset-0 rounded-[28%] animate-gradient bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500" />
        {/* Inner glass */}
        <div className="absolute inset-1 rounded-[25%] glass border-white/20" />
        {/* Logo image */}
        <img
          src={LOGO_URL}
          alt="TESTER"
          className="absolute inset-0 w-full h-full object-contain p-2 relative z-10"
          referrerPolicy="no-referrer"
        />
        {/* Rotating dashed ring */}
        <div className="absolute -inset-2 rounded-[32%] border-2 border-dashed animate-spin-slow" style={{ borderColor: 'rgba(255,255,255,0.6)', animationDuration: '14s' }} />
        {/* Orbiters */}
        <span className="orbit-dot" style={{ width: 10, height: 10, background: '#22d3ee' }} />
        <span className="orbit-dot orbit-2" style={{ width: 8, height: 8, background: '#f59e0b' }} />
        <span className="orbit-dot orbit-3" style={{ width: 7, height: 7, background: '#a78bfa' }} />
        {/* Shine sweep */}
        <div className="absolute inset-0 shine-sweep" />
        {/* Back glow */}
        <div className="absolute -inset-6 rounded-[36%] blur-3xl bg-purple-500/30" />
        {glowStrength === 'strong' && (
          <div className="absolute -inset-12 rounded-[46%] blur-[80px] bg-pink-500/25" />
        )}
      </div>

      {showText && (
        <div className="relative">
          <div className="font-extrabold text-3xl leading-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent animate-text-sheen">
            TESTER
          </div>
          <div className="text-xs mt-1 flex items-center gap-2 text-white/80">
            <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm">Quantum Learning</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
        </div>
      )}
    </div>
  );
};

export default AnimatedLogo;

