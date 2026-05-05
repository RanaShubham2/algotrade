import { useState, useEffect } from 'react';
import { 
  Users, 
  TrendingUp, 
  Star, 
  ArrowUpRight, 
  ShieldCheck, 
  Zap, 
  Copy,
  CheckCircle2,
  Lock,
  Search,
  Filter,
  BarChart2,
  ExternalLink,
  BrainCircuit
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const strategies = [
  {
    id: '1',
    name: 'Alpha Scalper',
    author: 'QuantMaster',
    pnl: '+142.5%',
    drawdown: '8.2%',
    winRate: '72%',
    subscribers: 1240,
    minCapital: '₹50,000',
    tags: ['Intraday', 'Nifty', 'High Frequency'],
    risk: 'Medium',
    verified: true
  },
  {
    id: '2',
    name: 'Nifty Trend Rider',
    author: 'TradeMind AI',
    pnl: '+88.3%',
    drawdown: '12.4%',
    winRate: '64%',
    subscribers: 850,
    minCapital: '₹2,00,000',
    tags: ['Positional', 'Options', 'Trend Following'],
    risk: 'High',
    verified: true
  },
  {
    id: '3',
    name: 'Mean Reversion Pro',
    author: 'StableFlow',
    pnl: '+45.1%',
    drawdown: '4.5%',
    winRate: '68%',
    subscribers: 2100,
    minCapital: '₹1,00,000',
    tags: ['BankNifty', 'Mean Reversion', 'Systematic'],
    risk: 'Low',
    verified: true
  },
  {
    id: '4',
    name: 'Volatility Edge',
    author: 'VixHedge',
    pnl: '+112.9%',
    drawdown: '15.2%',
    winRate: '58%',
    subscribers: 420,
    minCapital: '₹1,50,000',
    tags: ['Options Buying', 'VIX', 'Momentum'],
    risk: 'High',
    verified: false
  }
];

const cn = (...inputs: any[]) => inputs.filter(Boolean).join(' ');

export const Marketplace = () => {
  const [selectedStrategy, setSelectedStrategy] = useState<any>(null);
  const [following, setFollowing] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const toggleFollow = (id: string, name: string) => {
    if (following.includes(id)) {
      setFollowing(following.filter(f => f !== id));
      setNotification({ type: 'success', message: `${name} de-activated.` });
    } else {
      setFollowing([...following, id]);
      setNotification({ type: 'success', message: `${name} deployed to live matrix.` });
    }
  };

  const filteredStrategies = strategies.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.author.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-20">
      {/* Header Banner */}
      <div className="glass-card rounded-[2.5rem] p-10 relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-12 opacity-0 group-hover:opacity-10 transition-opacity duration-1000 pointer-events-none">
          <BrainCircuit className="w-64 h-64 text-white rotate-12" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-2 mb-6">
             <span className="px-2 py-0.5 bg-blue-500/10 text-blue-500 text-[10px] font-black uppercase tracking-widest rounded border border-blue-500/20">Alpha Access</span>
             <span className="text-zinc-600 text-[10px] font-black uppercase tracking-widest">• QuantFlow Protocol Active</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-black text-white mb-6 tracking-tighter leading-none">
            Follow the Experts. <br />
            <span className="text-blue-500 italic drop-shadow-[0_0_15px_rgba(37,99,235,0.3)]">Automate</span> your Success.
          </h2>
          <p className="text-zinc-400 text-sm md:text-base leading-relaxed mb-8 text-balance opacity-80">
            Browse verified quantitative strategies from top institutional traders. 
            Connect your broker and execute trades with ultra-low latency 
            and precision risk management.
          </p>
          <div className="flex flex-wrap gap-6 items-center">
             <div className="flex -space-x-3">
               {[1,2,3,4,5].map(i => (
                 <div key={i} className="w-10 h-10 rounded-full border-2 border-zinc-950 bg-zinc-900 overflow-hidden ring-4 ring-zinc-950/50">
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=trader${i}`} alt="trader" className="w-full h-full object-cover" />
                 </div>
               ))}
               <div className="w-10 h-10 rounded-full border-2 border-zinc-950 bg-zinc-900 flex items-center justify-center text-xs font-black text-zinc-500 ring-4 ring-zinc-950/50">+3.4k</div>
             </div>
             <div className="text-[10px] text-zinc-500 font-black uppercase tracking-wider flex items-center gap-2 px-3 py-1.5 bg-zinc-950/50 rounded-full border border-white/5">
                <ShieldCheck className="w-4 h-4 text-green-500" /> Verified Historical P&L
             </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -20, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -20, height: 0 }}
            className={cn(
              "p-4 rounded-2xl border flex items-center gap-3 overflow-hidden",
              notification.type === 'success' 
                ? "bg-blue-600/10 border-blue-600/20 text-blue-500" 
                : "bg-red-500/10 border-red-500/20 text-red-500"
            )}
          >
            <Zap className="w-4 h-4" />
            <span className="text-[10px] font-black uppercase tracking-tighter">{notification.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Control Bar */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
         <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
            <input 
              type="text" 
              placeholder="Search strategies or authors..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-3 pl-10 pr-4 text-sm text-white focus:border-blue-500 outline-none transition-all"
            />
         </div>
         <div className="flex gap-2 w-full md:w-auto">
            <button className="flex-1 md:flex-none px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-2xl text-xs font-bold text-zinc-400 flex items-center justify-center gap-2 hover:bg-zinc-800 transition-colors">
               <Filter className="w-4 h-4" /> Filters
            </button>
            <button className="flex-1 md:flex-none px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-2xl text-xs font-bold text-zinc-400 flex items-center justify-center gap-2 hover:bg-zinc-800 transition-colors">
               <Zap className="w-4 h-4" /> Best Performing
            </button>
         </div>
      </div>

      {/* Strategies Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
        {filteredStrategies.map((strategy) => (
          <motion.div 
            key={strategy.id}
            whileHover={{ y: -4 }}
            className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 hover:border-zinc-700 transition-all group overflow-hidden relative"
          >
            {/* Background elements */}
            <div className="absolute -right-4 -bottom-4 opacity-0 group-hover:opacity-5 transition-opacity pointer-events-none">
              <TrendingUp className="w-32 h-32" />
            </div>

            <div className="flex justify-between items-start mb-6">
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center overflow-hidden">
                  <img src={`https://api.dicebear.com/7.x/identicon/svg?seed=${strategy.name}`} alt="logo" className="w-10 h-10 p-2" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-lg group-hover:text-blue-500 transition-colors">{strategy.name}</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-500">by {strategy.author}</span>
                    {strategy.verified && <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold font-mono text-green-500">{strategy.pnl}</span>
                <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Total Return</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
              <div className="p-3 bg-zinc-950 rounded-2xl border border-zinc-800/50">
                 <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-tighter mb-1">Drawdown</p>
                 <p className="text-sm font-bold text-red-500 font-mono">{strategy.drawdown}</p>
              </div>
              <div className="p-3 bg-zinc-950 rounded-2xl border border-zinc-800/50">
                 <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-tighter mb-1">Win Rate</p>
                 <p className="text-sm font-bold text-white font-mono">{strategy.winRate}</p>
              </div>
              <div className="p-3 bg-zinc-950 rounded-2xl border border-zinc-800/50 col-span-2 sm:col-span-1 text-center sm:text-left">
                 <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-tighter mb-1">Min. Capital</p>
                 <p className="text-sm font-bold text-zinc-400 font-mono">{strategy.minCapital}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-6">
              {strategy.tags.map(tag => (
                <span key={tag} className="px-2 py-1 bg-zinc-800/50 text-zinc-500 text-[10px] font-bold uppercase rounded-lg border border-zinc-800">
                  {tag}
                </span>
              ))}
            </div>

            <div className="pt-6 border-t border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-1.5 grayscale opacity-50">
                 <Users className="w-3.5 h-3.5" />
                 <span className="text-xs font-bold text-zinc-400">{strategy.subscribers.toLocaleString()} followers</span>
              </div>
              <div className="flex gap-2">
                 <button 
                   onClick={() => setSelectedStrategy(strategy)}
                   className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-xl text-xs font-bold transition-all border border-zinc-700/50"
                 >
                   Details
                 </button>
                 <button 
                  onClick={() => toggleFollow(strategy.id, strategy.name)}
                  className={cn(
                    "px-6 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
                    following.includes(strategy.id) 
                      ? "bg-green-600/10 text-green-500 border border-green-500/20" 
                      : "bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20"
                  )}
                 >
                   {following.includes(strategy.id) ? (
                     <>
                        <CheckCircle2 className="w-4 h-4" />
                        Executing
                     </>
                   ) : (
                     <>
                        <Zap className="w-4 h-4" />
                        Deploy Strategy
                     </>
                   )}
                 </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Strategy Detail Modal */}
      <AnimatePresence>
        {selectedStrategy && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 sm:p-12">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedStrategy(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-4xl bg-zinc-900 border border-zinc-800 rounded-[2.5rem] shadow-2xl overflow-hidden overflow-y-auto max-h-[90vh]"
            >
               <div className="p-8 md:p-12">
                  <div className="flex justify-between items-start mb-8">
                     <div className="flex gap-6">
                        <div className="w-20 h-20 rounded-3xl bg-blue-600 flex items-center justify-center text-white text-3xl font-bold">
                           {selectedStrategy.name.charAt(0)}
                        </div>
                        <div>
                           <h2 className="text-3xl font-bold text-white mb-2">{selectedStrategy.name}</h2>
                           <div className="flex items-center gap-4">
                              <div className="flex items-center gap-2 text-zinc-500">
                                 <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedStrategy.author}`} className="w-5 h-5 rounded-full" alt="author" />
                                 <span className="text-sm font-medium">{selectedStrategy.author}</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-blue-500 text-sm font-bold bg-blue-500/10 px-2 py-0.5 rounded">
                                 <Star className="w-3.5 h-3.5 fill-current" />
                                 4.9 (248 Reviews)
                              </div>
                           </div>
                        </div>
                     </div>
                     <button onClick={() => setSelectedStrategy(null)} className="p-2 text-zinc-600 hover:text-white transition-colors">
                        <Star className="w-6 h-6" />
                     </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                     <PerformanceStat label="Market Returns" value={selectedStrategy.pnl} subValue="+₹1,42,500 Profile Growth" />
                     <PerformanceStat label="Sharpe Ratio" value="1.84" subValue="Risk-adjusted return" />
                     <PerformanceStat label="Avg Monthly Vol" value="2.4%" subValue="Stability indicator" />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                     <div>
                        <h4 className="text-white font-bold mb-4 flex items-center gap-2 uppercase tracking-widest text-[10px]">
                           <TrendingUp className="w-4 h-4 text-zinc-500" /> Strategy Description
                        </h4>
                        <p className="text-zinc-400 text-sm leading-relaxed mb-6">
                           The {selectedStrategy.name} is a high-conviction scalping engine built on multi-factor RSI divergence and volume profile analysis. 
                           It primarily focuses on the first 90 minutes of the market session to capture high-velocity opening moves.
                        </p>
                        
                        <h4 className="text-white font-bold mb-4 flex items-center gap-2 uppercase tracking-widest text-[10px]">
                           <BarChart2 className="w-4 h-4 text-zinc-500" /> Key Features
                        </h4>
                        <ul className="space-y-3">
                           {['Automated Multi-leg Execution', 'Dynamic SL Trailing', 'Gamma Neutral Hedging', 'Market Heatmap Filtering'].map(f => (
                             <li key={f} className="flex items-start gap-3 text-sm text-zinc-500">
                                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5" />
                                {f}
                             </li>
                           ))}
                        </ul>
                     </div>

                     <div className="bg-zinc-950 p-8 rounded-3xl border border-zinc-800 h-fit">
                        <h4 className="text-white font-bold mb-6 text-center tracking-widest text-[10px] uppercase">Execution Profile</h4>
                        <div className="space-y-6 mb-8">
                           <div>
                              <div className="flex justify-between mb-2">
                                 <span className="text-xs text-zinc-600 font-bold uppercase tracking-widest">Capital Allocation</span>
                                 <span className="text-xs text-white font-bold font-mono">₹1,00,000</span>
                              </div>
                              <input type="range" className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-600" />
                           </div>
                           <div className="flex justify-between items-center p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
                              <div className="flex items-center gap-3">
                                 <Lock className="w-4 h-4 text-zinc-600" />
                                 <span className="text-xs text-zinc-500 font-bold uppercase tracking-widest">Fixed Lot Sizes</span>
                              </div>
                              <span className="text-xs font-black text-blue-500">ENABLED</span>
                           </div>
                        </div>

                        <button 
                          className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-2xl flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(37,99,235,0.3)] active:scale-95"
                          onClick={() => {
                            toggleFollow(selectedStrategy.id, selectedStrategy.name);
                            setSelectedStrategy(null);
                          }}
                        >
                           <Zap className="w-4 h-4 fill-current" /> 
                           INITIALIZE DEPLOYMENT
                        </button>
                        <p className="text-[8px] text-zinc-600 text-center mt-4 uppercase tracking-[0.2em] font-black">Direct low-latency bridge enabled</p>
                     </div>
                  </div>
               </div>
            </motion.div>
         </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const PerformanceStat = ({ label, value, subValue }: { label: string, value: string, subValue: string }) => (
  <div className="bg-zinc-950 p-6 rounded-3xl border border-zinc-800 hover:border-blue-500/20 transition-colors">
     <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest mb-2">{label}</p>
     <p className="text-3xl font-bold text-white font-mono mb-1">{value}</p>
     <p className="text-[10px] text-zinc-500">{subValue}</p>
  </div>
);
