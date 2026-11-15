import React from 'react';
import { 
  Menu, 
  Plus, 
  BookOpen, 
  Volume2, 
  VolumeX, 
  // Settings as SettingsIcon,
  Sparkles,
  Sun,
  Moon,
  LogIn,
  LogOut,
  User as UserIcon
} from 'lucide-react';
import type { User } from '../types';

interface HeaderProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  onNewChat: () => void;
  onOpenChapters: () => void;
  onOpenSettings: () => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean | ((prev: boolean) => boolean)) => void;
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
  previousResponseId: string | null;
  sessionTitle: string;
  user: User | null;
  onLoginClick: () => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  sidebarOpen,
  setSidebarOpen,
  onNewChat,
  onOpenChapters,
  onOpenSettings: _onOpenSettings,
  soundEnabled,
  setSoundEnabled,
  theme,
  setTheme,
  previousResponseId: _previousResponseId,
  sessionTitle,
  user,
  onLoginClick,
  onLogout,
}) => {
  return (
    <header className="h-14 border-b border-[#e5dec9] dark:border-amber-900/20 bg-[#f7f4ec]/85 dark:bg-[#121418]/80 backdrop-blur-md sticky top-0 z-20 flex items-center justify-between px-3 md:px-5 transition-colors">
      <div className="flex items-center gap-2 md:gap-3 min-w-0">
        <button
          onClick={() => setSidebarOpen(prev => !prev)}
          className="p-2 rounded-lg text-stone-700 hover:text-amber-800 hover:bg-amber-500/10 dark:text-amber-200/80 dark:hover:text-amber-300 dark:hover:bg-amber-500/10 transition-colors focus:outline-none"
          title={sidebarOpen ? "Close sidebar" : "Open sidebar"}
          aria-label="Toggle sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-amber-600 via-amber-500 to-yellow-400 p-[1.5px] shadow-sm shadow-amber-500/20 flex-shrink-0 flex items-center justify-center">
            <div className="w-full h-full rounded-full bg-[#fbf9f4] dark:bg-[#181512] flex items-center justify-center text-amber-700 dark:text-amber-400 font-semibold text-xs">
              ॐ
            </div>
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-heading font-bold text-base md:text-lg tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-amber-800 via-amber-700 to-amber-900 dark:from-amber-300 dark:via-amber-200 dark:to-yellow-500 truncate">
                GitaGPT
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-medium tracking-wider uppercase px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-400 border border-amber-600/20 dark:border-amber-500/20">
                <Sparkles className="w-2.5 h-2.5" />
                Vedic AI
              </span>
            </div>
          </div>
        </div>

        {/* Truncated active chat title in larger screens */}
        {sessionTitle && sessionTitle !== 'New Conversation' && (
          <div className="hidden lg:flex items-center text-xs text-stone-600 dark:text-neutral-400 border-l border-stone-300 dark:border-neutral-700/60 pl-3 ml-2 truncate max-w-xs">
            <span className="truncate">{sessionTitle}</span>
          </div>
        )}
      </div>

      {/* Right Action Icons */}
      <div className="flex items-center gap-1.5 md:gap-2">
        {/* New Chat Button */}
        <button
          onClick={onNewChat}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-amber-900 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-600/30 dark:text-amber-300 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 dark:border-amber-500/30 transition-all shadow-xs"
          title="Start fresh conversation"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">New Chat</span>
        </button>

        {/* 18 Chapters Guide */}
        <button
          onClick={onOpenChapters}
          className="p-2 rounded-lg text-stone-600 hover:text-amber-800 hover:bg-amber-500/10 dark:text-amber-200/80 dark:hover:text-amber-300 dark:hover:bg-amber-500/10 transition-colors"
          title="Explore 18 Chapters of Bhagavad Gita"
          aria-label="18 Chapters"
        >
          <BookOpen className="w-4 h-4" />
        </button>

        {/* Sound Toggle */}
        <button
          onClick={() => setSoundEnabled(prev => !prev)}
          className="p-2 rounded-lg text-stone-600 hover:text-amber-800 hover:bg-amber-500/10 dark:text-amber-200/80 dark:hover:text-amber-300 dark:hover:bg-amber-500/10 transition-colors"
          title={soundEnabled ? "Mute peaceful chimes" : "Enable peaceful meditation chime"}
          aria-label="Toggle Sound"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-amber-700 dark:text-amber-400" />
          ) : (
            <VolumeX className="w-4 h-4 text-stone-400 dark:text-neutral-500" />
          )}
        </button>

        {/* Theme Toggle */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-2 rounded-lg text-stone-600 hover:text-amber-800 hover:bg-amber-500/10 dark:text-amber-200/80 dark:hover:text-amber-300 dark:hover:bg-amber-500/10 transition-colors"
          title={theme === 'dark' ? "Switch to Sandalwood Light mode" : "Switch to Dhyana Dark mode"}
          aria-label="Toggle Theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-amber-700" />
          )}
        </button>

        {/* User Authentication Pill / Login Button */}
        {user ? (
          <div className="flex items-center gap-1.5 pl-1">
            <div 
              className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-500/10 dark:bg-amber-500/15 border border-amber-600/25 dark:border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs shadow-xs"
              title={`Signed in as ${user.email}`}
            >
              <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-amber-600 to-amber-400 text-white dark:text-neutral-950 font-bold flex items-center justify-center text-[10px]">
                {user.username ? user.username.charAt(0).toUpperCase() : <UserIcon className="w-3 h-3" />}
              </div>
              <span className="hidden md:inline font-medium max-w-[110px] truncate text-amber-900 dark:text-amber-200">
                {user.username}
              </span>
            </div>
            <button
              onClick={onLogout}
              className="p-2 rounded-lg text-stone-500 hover:text-rose-600 hover:bg-stone-200/60 dark:text-neutral-400 dark:hover:text-rose-400 dark:hover:bg-neutral-800 transition-colors"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={onLoginClick}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-neutral-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 transition-all shadow-sm shadow-amber-500/20 active:scale-95"
            title="Sign in with Google"
          >
            <LogIn className="w-3.5 h-3.5 text-neutral-950" />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
};
