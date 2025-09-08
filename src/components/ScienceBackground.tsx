import React, { useEffect, useState } from 'react';
import { useTheme } from '@/contexts/ThemeContext';

interface FloatingElement {
  id: string;
  type: 'physics' | 'chemistry' | 'biology' | 'math';
  symbol: string;
  x: number;
  y: number;
  delay: number;
  size: number;
}

const scienceSymbols = {
  physics: ['⚛️', '🔬', '⚡', '🧲', '📡', '🌌', '💫', '🔭', '📊', '⚙️'],
  chemistry: ['🧪', '⚗️', '🧬', '💊', '🔬', '🥽', '💨', '🌡️', '⭐', '💎'],
  biology: ['🧬', '🔬', '🦠', '🧪', '🌿', '🦋', '🐛', '🌸', '🍃', '🌱'],
  math: ['π', '∑', '∞', '√', '∫', '∆', '≈', '∝', '∅', '±', 'α', 'β', 'γ', 'Ω']
};

export const ScienceBackground: React.FC = () => {
  const { theme } = useTheme();
  const [elements, setElements] = useState<FloatingElement[]>([]);

  useEffect(() => {
    if (theme === 'dark') {
      const newElements: FloatingElement[] = [];
      
      // Generate random floating elements
      for (let i = 0; i < 25; i++) {
        const types = Object.keys(scienceSymbols) as Array<keyof typeof scienceSymbols>;
        const type = types[Math.floor(Math.random() * types.length)];
        const symbols = scienceSymbols[type];
        const symbol = symbols[Math.floor(Math.random() * symbols.length)];
        
        newElements.push({
          id: `element-${i}`,
          type,
          symbol,
          x: Math.random() * 100,
          y: Math.random() * 100,
          delay: Math.random() * 5,
          size: Math.random() * 0.5 + 0.8
        });
      }
      
      setElements(newElements);
    } else {
      setElements([]);
    }
  }, [theme]);

  if (theme !== 'dark') return null;

  return (
    <div className="floating-science-bg">
      {elements.map((element) => (
        <div
          key={element.id}
          className={`floating-${element.type === 'physics' ? 'atom' : 
                      element.type === 'chemistry' ? 'formula' :
                      element.type === 'biology' ? 'dna' : 'formula'} 
                      ${element.type}-element`}
          style={{
            left: `${element.x}%`,
            top: `${element.y}%`,
            animationDelay: `${element.delay}s`,
            fontSize: `${element.size}em`,
            color: element.type === 'physics' ? 'rgba(59, 130, 246, 0.3)' :
                   element.type === 'chemistry' ? 'rgba(168, 85, 247, 0.3)' :
                   element.type === 'biology' ? 'rgba(16, 185, 129, 0.3)' :
                   'rgba(139, 92, 246, 0.3)'
          }}
        >
          {element.symbol}
        </div>
      ))}
      
      {/* Additional animated lines for electron flow effect */}
      <div className="electron-flow" style={{ top: '20%', animationDelay: '0s' }}>
        <div style={{ width: '2px', height: '2px', background: 'rgba(59, 130, 246, 0.6)', borderRadius: '50%' }}></div>
      </div>
      <div className="electron-flow" style={{ top: '60%', animationDelay: '2s' }}>
        <div style={{ width: '2px', height: '2px', background: 'rgba(168, 85, 247, 0.6)', borderRadius: '50%' }}></div>
      </div>
      <div className="electron-flow" style={{ top: '80%', animationDelay: '4s' }}>
        <div style={{ width: '2px', height: '2px', background: 'rgba(16, 185, 129, 0.6)', borderRadius: '50%' }}></div>
      </div>
    </div>
  );
};
