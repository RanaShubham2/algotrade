import { motion } from 'motion/react';
import { 
  LayoutDashboard, 
  PlusCircle, 
  History, 
  BarChart3, 
  Settings, 
  LogOut,
  TrendingUp,
  Users
} from 'lucide-react';

const cn = (...inputs: any[]) => inputs.filter(Boolean).join(' ');

export const Sidebar = ({ 
  activeTab, 
  setActiveTab, 
  autoTrade, 
  toggleAutoTrade,
  signOut
}: { 
  activeTab: string, 
  setActiveTab: (tab: string) => void,
  autoTrade: boolean,
  toggleAutoTrade: () => void,
  signOut: () => void
}) => {
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'marketplace', label: 'Marketplace', icon: Users },
    { id: 'builder', label: 'Strategy Builder', icon: PlusCircle },
    { id: 'backtest', label: 'Backtesting', icon: History },
    { id: 'trades', label: 'Trade Logs', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="w-64 bg-zinc-950 border-r border-zinc-800 h-screen flex flex-col p-4 fixed left-0 top-0 z-50">
      <div className="flex items-center gap-2 mb-10 px-2 mt-2">
        <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center">
          <TrendingUp className="text-white w-5 h-5" />
        </div>
        <span className="font-bold text-xl tracking-tight text-white">QuantFlow <span className="text-blue-500">AI</span></span>
      </div>
      
      <nav className="flex-1 space-y-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200",
              activeTab === tab.id 
                ? "bg-blue-600/10 text-blue-400 border border-blue-600/20" 
                : "text-zinc-400 hover:text-white hover:bg-zinc-900 border border-transparent"
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="mt-auto border-t border-zinc-800 pt-4 px-2">
         <div className="bg-zinc-900 rounded-xl p-3 mb-4">
            <p className="text-[10px] text-zinc-500 uppercase font-bold mb-1 tracking-wider">Trading Engine</p>
            <div className="flex items-center justify-between">
               <span className="text-xs text-white">Auto-Pilot</span>
               <button 
                  onClick={toggleAutoTrade}
                  className={cn(
                    "w-8 h-4 rounded-full relative transition-colors duration-200",
                    autoTrade ? "bg-blue-600" : "bg-zinc-800"
                  )}
               >
                  <motion.div 
                    animate={{ x: autoTrade ? 16 : 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    className="absolute left-0 w-4 h-4 bg-white rounded-full shadow-sm" 
                  />
               </button>
            </div>
         </div>
         <button 
           onClick={signOut}
           className="flex items-center gap-3 px-1 py-2 text-sm font-medium text-zinc-500 hover:text-red-400 transition-colors w-full"
         >
           <LogOut className="w-4 h-4" />
           Sign Out
         </button>
      </div>
    </div>
  );
};
