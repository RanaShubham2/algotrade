import { 
  BarChart3, 
  Settings, 
  LayoutDashboard, 
  PlusCircle, 
  History,
  Users,
  Zap,
  Bell,
  LogOut,
  ChevronRight,
  Menu,
  X
} from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

import { NotificationCenter } from './NotificationCenter';

const cn = (...inputs: any[]) => inputs.filter(Boolean).join(' ');

export const Header = ({ 
  activeTab, 
  onTabChange,
  user,
  signOut,
  signIn
}: { 
  activeTab: string; 
  onTabChange: (id: string) => void;
  user: any;
  signOut: () => void;
  signIn: () => void;
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'marketplace', label: 'Marketplace', icon: Users },
    { id: 'builder', label: 'Strategy Builder', icon: PlusCircle },
    { id: 'backtest', label: 'Backtesting', icon: History },
    { id: 'trades', label: 'Trade Logs', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-xl border-b border-zinc-800">
      <div className="max-w-[1600px] mx-auto px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-12">
          {/* Logo */}
          <motion.div 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="flex items-center gap-4 group cursor-pointer"
            onClick={() => onTabChange('dashboard')}
          >
            <div className="relative">
              <motion.div 
                animate={{ 
                  boxShadow: ["0 0 10px rgba(37,99,235,0.2)", "0 0 20px rgba(37,99,235,0.5)", "0 0 10px rgba(37,99,235,0.2)"],
                }}
                transition={{ duration: 2, repeat: Infinity }}
                className="w-11 h-11 bg-blue-600 rounded-[14px] flex items-center justify-center relative z-10 overflow-hidden shadow-2xl shadow-blue-600/40"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
                <motion.div
                  animate={{ 
                    y: [-2, 2, -2],
                    rotate: [-5, 5, -5]
                  }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                >
                  <Zap className="w-6 h-6 text-white fill-white/20" />
                </motion.div>
                
                {/* Dynamic Particle Effect */}
                <motion.div 
                  animate={{ x: [-20, 40], opacity: [0, 1, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 0.5 }}
                  className="absolute bottom-1 left-0 w-4 h-[1px] bg-white opacity-40 blur-sm"
                />
              </motion.div>
              <div className="absolute inset-0 bg-blue-600 blur-xl opacity-20 group-hover:opacity-40 transition-opacity" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white tracking-tighter leading-none flex items-center gap-1.5">
                <span className="bg-clip-text text-transparent bg-gradient-to-b from-white to-zinc-400">QUANT</span>
                <span className="text-blue-500 relative">
                  FLOW
                  <motion.span 
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    className="absolute -bottom-1 left-0 right-0 h-[2px] bg-blue-500 origin-left" 
                  />
                </span>
                <span className="px-2 py-0.5 bg-blue-600 text-white text-[9px] font-black rounded-md shadow-[0_4px_10px_rgba(37,99,235,0.3)]">AI</span>
              </h1>
              <div className="flex items-center gap-2 mt-1.5">
                <div className="flex gap-0.5">
                  <span className="w-2 h-[2px] bg-blue-500/40 rounded-full" />
                  <span className="w-1 h-[2px] bg-blue-500/20 rounded-full" />
                </div>
                <p className="text-[8px] text-zinc-500 font-bold uppercase tracking-[0.4em] leading-none">Institutional Intelligence</p>
              </div>
            </div>
          </motion.div>

          {/* Navigation */}
          {user && (
            <nav className="hidden xl:flex items-center gap-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => onTabChange(tab.id)}
                    className={cn(
                      "flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200",
                      isActive 
                        ? "bg-blue-600/10 text-blue-500" 
                        : "text-zinc-500 hover:text-white hover:bg-zinc-800/50"
                    )}
                  >
                    <Icon className={cn("w-4 h-4", isActive ? "text-blue-500" : "text-zinc-600")} />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <>
              <div className="hidden sm:block">
                <NotificationCenter user={user} />
              </div>
              
              <div className="hidden sm:block h-8 w-px bg-zinc-800 mx-2" />
              
              <div className="flex items-center gap-3 pl-2">
                <div className="text-right hidden sm:block">
                  <p className="text-[10px] font-bold text-white leading-none mb-1">{user?.email?.split('@')[0] || 'Trader'}</p>
                  <button 
                    onClick={signOut}
                    className="text-[8px] font-black text-red-500 hover:text-red-400 uppercase tracking-widest transition-colors flex items-center gap-1"
                  >
                    <LogOut className="w-2 h-2" />
                    Sign Out
                  </button>
                </div>
                <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center overflow-hidden group/avatar relative">
                  <img src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`} alt="avatar" />
                </div>
              </div>

              {/* Mobile Menu Toggle */}
              <button 
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="xl:hidden p-2 text-zinc-400 hover:text-white transition-colors"
              >
                {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-4">
              <button 
                onClick={signIn}
                className="text-xs font-black uppercase tracking-widest text-zinc-400 hover:text-white transition-all shadow-sm"
              >
                Log In
              </button>
              <button 
                onClick={signIn}
                className="px-5 py-2 bg-white text-black text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-xl active:scale-95"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Navigation Dropdown */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="xl:hidden border-t border-zinc-800 bg-black/95 backdrop-blur-2xl overflow-hidden"
          >
            <nav className="p-4 flex flex-col gap-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      onTabChange(tab.id);
                      setIsMobileMenuOpen(false);
                    }}
                    className={cn(
                      "flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold transition-all",
                      isActive 
                        ? "bg-blue-600/10 text-blue-500" 
                        : "text-zinc-500 hover:text-white"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={cn("w-5 h-5", isActive ? "text-blue-500" : "text-zinc-600")} />
                      {tab.label}
                    </div>
                    {isActive && <ChevronRight className="w-4 h-4" />}
                  </button>
                );
              })}
              <div className="pt-4 mt-4 border-t border-zinc-800 flex items-center justify-between px-4">
                 <div className="flex items-center gap-3">
                    <img src={user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`} alt="avatar" className="w-8 h-8 rounded-lg" />
                    <span className="text-xs font-bold text-zinc-400">{user?.email}</span>
                 </div>
                 <button onClick={signOut} className="text-xs font-black text-red-500 uppercase tracking-widest">Sign Out</button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
