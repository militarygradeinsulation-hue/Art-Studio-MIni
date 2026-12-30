import React from 'react';
import { ICONS } from '../constants';
import { AppMode } from '../types';

interface HeaderProps {
  currentMode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

const Header: React.FC<HeaderProps> = ({ currentMode, onModeChange }) => {
  return (
    <header className="sticky top-0 z-50 bg-slate-900/80 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-r from-cyan-500 to-amber-500 p-2 rounded-lg">
              <ICONS.Palette className="h-6 w-6 text-black" />
            </div>
            <h1 className="text-xl font-display font-bold bg-clip-text text-transparent bg-gradient-to-r from-amber-400 to-cyan-400">
              Aetheris Mini Studio
            </h1>
          </div>

          <nav className="flex items-center space-x-1 bg-slate-800 p-1 rounded-xl border border-slate-700">
            <button
              onClick={() => onModeChange(AppMode.GENERATE)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                currentMode === AppMode.GENERATE
                  ? 'bg-cyan-500 text-slate-900 shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <div className="flex items-center space-x-2">
                <ICONS.Wand className="w-4 h-4" />
                <span>Generate</span>
              </div>
            </button>
            <button
              onClick={() => onModeChange(AppMode.STYLE)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                currentMode === AppMode.STYLE
                  ? 'bg-cyan-500 text-slate-900 shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <div className="flex items-center space-x-2">
                <ICONS.Image className="w-4 h-4" />
                <span>Restyle</span>
              </div>
            </button>
          </nav>

          <div className="flex items-center space-x-4">
             {/* Placeholder for future user profile or extra settings */}
             <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-cyan-400 to-amber-400 border-2 border-slate-800"></div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;