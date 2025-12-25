import React from 'react';
import { TreeState } from '../types';

interface UIOverlayProps {
  treeState: TreeState;
  onToggle: () => void;
}

export const UIOverlay: React.FC<UIOverlayProps> = ({ treeState, onToggle }) => {
  const isTree = treeState === TreeState.TREE_SHAPE;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8 md:p-12 z-10">
      
      {/* Header */}
      <header className="flex flex-col items-center md:items-start text-center md:text-left transition-opacity duration-1000 ease-out animate-fade-in-down">
        <h3 className="text-[#FFD700] tracking-[0.3em] text-xs md:text-sm font-bold uppercase mb-2 drop-shadow-[0_0_10px_rgba(255,215,0,0.5)]">
          nono
        </h3>
        <h1 className="text-4xl md:text-8xl leading-none drop-shadow-2xl">
          <span className="font-cursive text-transparent bg-clip-text bg-gradient-to-r from-[#ff0000] via-[#ffd700] via-[#00ff00] via-[#00ffff] to-[#ff00ff] animate-gradient-x py-2">
            Merry Christmas
          </span>
        </h1>
      </header>

      {/* Controls */}
      <div className="flex flex-col items-center pointer-events-auto gap-4 mb-8">
        <p className="font-cursive text-[#FFD700] text-2xl tracking-wide opacity-90 mb-2 drop-shadow-[0_0_8px_rgba(255,215,0,0.3)]">
            happy every day
        </p>
        
        <button
          onClick={onToggle}
          className={`
            group relative px-8 py-3 overflow-hidden rounded-full 
            transition-all duration-500 ease-out
            border border-[#FFD700] backdrop-blur-sm
            ${isTree ? 'bg-[#FFD700]/10' : 'bg-[#FFD700]/30'}
            hover:bg-[#FFD700]/40 hover:scale-105 active:scale-95
            focus:outline-none focus:ring-2 focus:ring-[#FFD700] focus:ring-opacity-50
          `}
        >
          {/* Inner Glow Effect */}
          <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-[#FFD700]/20 to-transparent -translate-x-full group-hover:animate-shimmer" />
          
          <span className="relative flex items-center gap-3 font-serif text-lg tracking-wider text-white">
            {isTree ? (
              <>
                <span>good luck</span>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
              </>
            ) : (
              <>
                <span>together forever</span>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </>
            )}
          </span>
        </button>

        <div className="text-white/40 text-[10px] tracking-widest">
            DRAG TO ROTATE • SCROLL TO ZOOM
        </div>
      </div>

    </div>
  );
};