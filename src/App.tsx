import { useState, useEffect } from 'react';
import { auth, signIn, signOut, db, handleFirestoreError, OperationType } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { 
  doc, 
  onSnapshot, 
  setDoc, 
  updateDoc, 
  collection, 
  query, 
  where,
  orderBy,
  limit 
} from 'firebase/firestore';
import { 
  TrendingUp, 
  Settings, 
  PlusCircle, 
  BarChart3, 
  History, 
  LogOut, 
  LayoutDashboard,
  Shield,
  Loader2,
  Terminal,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Cpu,
  BrainCircuit,
  Play,
  Pause,
  ExternalLink,
  Bell,
  X
} from 'lucide-react';
import { StrategyChart } from './components/StrategyChart';
import TradingViewWidget from './components/TradingViewWidget';
import { PriceAlerts } from './components/PriceAlerts';
import { Header } from './components/Header';
import { StockTicker } from './components/StockTicker';
import { StrategyBuilder } from './components/StrategyBuilder';
import { BacktestPanel } from './components/BacktestPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { LoginScreen } from './components/LoginScreen';
import { MarketRadar } from './components/MarketRadar';
import { Marketplace } from './components/Marketplace';
import { LiveChart } from './components/LiveChart';
import { 
  motion, 
  AnimatePresence 
} from 'motion/react';

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [autoTrade, setAutoTrade] = useState(false);
  const [signals, setSignals] = useState<any[]>([]);
  const [stats, setStats] = useState({
    portfolioValue: "₹0.00",
    dailyPnl: "+₹0.00",
    winRate: "0%",
    pnlPositive: true
  });
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [niftyInterval, setNiftyInterval] = useState('60');
  const [toasts, setToasts] = useState<any[]>([]);
  const [activeAlerts, setActiveAlerts] = useState<any[]>([]);
  const [currentMarketData, setCurrentMarketData] = useState<any>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'priceAlerts'), where('userId', '==', user.uid), where('status', '==', 'active'));
    return onSnapshot(q, (snap) => {
      setActiveAlerts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  }, [user?.uid]);

  const addToast = (toast: any) => {
    const id = Math.random().toString(36).substring(7);
    setToasts(prev => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  const handlePriceUpdateForAlerts = (data: any) => {
    if (!data) return;
    setCurrentMarketData(data);
    
    if (!activeAlerts || activeAlerts.length === 0) return;

    activeAlerts.forEach(async (alert) => {
      const symbolData = data[alert.symbol];
      if (!symbolData || typeof symbolData.price === 'undefined') return;
      
      const currentPrice = symbolData.price;

      let triggered = false;
      if (alert.condition === 'above' && currentPrice >= alert.threshold) triggered = true;
      if (alert.condition === 'below' && currentPrice <= alert.threshold) triggered = true;

      if (triggered) {
        // Trigger alert
        addToast({
          title: `Price Alert: ${alert.symbol}`,
          message: `${alert.symbol} is now ₹${currentPrice.toLocaleString()} (${alert.condition} ₹${alert.threshold.toLocaleString()})`,
          type: alert.condition === 'above' ? 'success' : 'error'
        });

        // Update alert in DB to prevent re-triggering immediately
        try {
          await updateDoc(doc(db, 'priceAlerts', alert.id), {
            status: 'triggered',
            lastTriggeredAt: new Date().toISOString()
          });
        } catch (e) {
          console.error("Failed to update triggered alert", e);
        }
      }
    });
  };

  useEffect(() => {
    let unsubs: (() => void)[] = [];

    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setError(null);
      
      // Clear previous listeners
      unsubs.forEach(unsub => unsub());
      unsubs = [];

      try {
        if (u) {
          // Initialize user document if not exists
          const userRef = doc(db, 'users', u.uid);
          
          unsubs.push(onSnapshot(userRef, (docSnap) => {
            if (docSnap.exists()) {
              setAutoTrade(docSnap.data().settings?.autoTrade || false);
            } else {
              setDoc(userRef, {
                uid: u.uid,
                email: u.email,
                createdAt: new Date().toISOString(),
                settings: { autoTrade: false, maxLossPerDay: 5000 }
              }).catch(err => {
                console.error("Profile creation failed", err);
                setError("Failed to initialize profile. Please check if you have permissions.");
              });
            }
          }, (err) => {
            console.error("User snapshot error", err);
          }));

          // Listen to signals
          const qSignals = query(collection(db, 'signals'), orderBy('createdAt', 'desc'), limit(10));
          unsubs.push(onSnapshot(qSignals, (snap) => {
            setSignals(snap.docs.map(d => ({ id: d.id, ...d.data() })));
          }, (err) => console.error("Signals error", err)));

          // Listen to trades
          const qTrades = query(collection(db, 'trades'), where('userId', '==', u.uid));
          unsubs.push(onSnapshot(qTrades, (snap) => {
            const trades = snap.docs.map(d => d.data());
            if (trades.length > 0) {
              const totalPnl = trades.reduce((sum, t) => sum + (t.pnl || 0), 0);
              const wins = trades.filter(t => (t.pnl || 0) > 0).length;
              const winRate = ((wins / trades.length) * 100).toFixed(1);
              
              setStats({
                portfolioValue: `₹${(1000000 + totalPnl).toLocaleString()}`,
                dailyPnl: (totalPnl >= 0 ? "+" : "-") + `₹${Math.abs(totalPnl).toLocaleString()}`,
                winRate: `${winRate}%`,
                pnlPositive: totalPnl >= 0
              });
            }
          }, (err) => console.error("Trades error", err)));
        }
      } catch (err) {
        console.error("Initialization error", err);
        setError("An error occurred during state sync.");
      } finally {
        setLoading(false);
      }
    });

    return () => {
      unsubAuth();
      unsubs.forEach(unsub => unsub());
    };
  }, []);

  const toggleAutoTrade = async () => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    await updateDoc(userRef, {
      'settings.autoTrade': !autoTrade
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center font-mono">
        <div className="flex flex-col items-center gap-4">
           <Activity className="w-10 h-10 text-blue-500 animate-pulse" />
           <span className="text-zinc-500 text-xs uppercase tracking-[0.3em] font-bold">Initializing Engine</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200 selection:bg-blue-500/30 font-sans">
      <Header 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
        user={user}
        signOut={signOut}
        signIn={signIn}
      />
      
      {!user ? (
        <LoginScreen signIn={signIn} />
      ) : (
        <>
          <div className="pt-20">
            <StockTicker marketData={currentMarketData} />
          </div>

          <main className="max-w-[1600px] mx-auto px-6 py-8 min-h-screen">
            {/* Toast Notifications */}
            <div className="fixed top-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
              <AnimatePresence>
                {toasts.map((toast) => (
                  <motion.div
                    key={toast.id}
                    initial={{ opacity: 0, x: 50, scale: 0.9 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 20, scale: 0.9 }}
                    className="pointer-events-auto bg-zinc-900 border border-zinc-800 p-4 rounded-xl shadow-2xl backdrop-blur-xl min-w-[300px] flex gap-3 items-start"
                  >
                    <div className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                      toast.type === 'success' ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                    )}>
                      <Bell className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white mb-1">{toast.title}</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed text-balance">{toast.message}</p>
                    </div>
                    <button onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))} className="ml-auto text-zinc-600 hover:text-white transition-colors">
                      <X className="w-4 h-4" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <div className="max-w-6xl mx-auto">
              <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-white capitalize tracking-tight">{activeTab}</h1>
                  <p className="text-zinc-500 text-sm">QuantID: <span className="text-zinc-400 font-mono font-bold">QF-{user.uid.slice(0, 6).toUpperCase()}</span></p>
                </div>
                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                   <div className="flex px-3 py-1 bg-green-500/10 border border-green-500/20 text-green-500 rounded-full text-[10px] font-bold uppercase tracking-widest items-center gap-1.5">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping"></div>
                      System Online
                   </div>
                   <img src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`} alt="avatar" className="w-10 h-10 rounded-xl border-2 border-zinc-800 shadow-xl" />
                </div>
              </header>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  {activeTab === 'dashboard' && (
                    <>
                      {error && (
                        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-500 text-sm">
                          <Shield className="w-5 h-5 flex-shrink-0" />
                          <p className="font-medium">Connectivity Alert: {error}</p>
                        </div>
                      )}

                      <MarketRadar 
                        onPriceUpdate={handlePriceUpdateForAlerts} 
                        onSelectSymbol={(s) => setSelectedSymbol(s)} 
                      />

                      <AnimatePresence>
                        {selectedSymbol && (
                          <>
                            {/* Chart Backdrop */}
                            <motion.div 
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              onClick={() => setSelectedSymbol(null)}
                              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[80]"
                            />
                            <motion.div 
                              initial={{ opacity: 0, scale: 0.95, y: 20 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95, y: 20 }}
                              className="fixed inset-x-2 sm:inset-x-4 md:inset-x-10 bottom-2 sm:bottom-4 md:bottom-10 top-16 sm:top-20 md:top-32 z-[90] flex items-center justify-center p-2 sm:p-4 pointer-events-none"
                            >
                              <div className="w-full h-full max-w-6xl pointer-events-auto">
                                 <LiveChart symbol={selectedSymbol} onClose={() => setSelectedSymbol(null)} />
                              </div>
                            </motion.div>
                          </>
                        )}
                      </AnimatePresence>
                      
                      {/* Advanced Analytics - QuantFlow style */}
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                         <div className="lg:col-span-2 bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-3xl p-8 shadow-2xl relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-8 opacity-0 group-hover:opacity-5 transition-opacity duration-700">
                               <TrendingUp className="w-48 h-48 text-white scale-150 rotate-12" />
                            </div>
                            <div className="relative z-10">
                               <div className="flex justify-between items-center mb-8">
                                  <div>
                                     <h3 className="text-white font-bold text-lg glow-text">Portfolio Velocity</h3>
                                     <p className="text-zinc-500 text-xs">Simulated growth based on active quant strategies.</p>
                                  </div>
                                  <div className="text-right">
                                     <p className="text-2xl font-bold text-blue-500 font-mono">+12.4%</p>
                                     <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">30D Return</p>
                                  </div>
                               </div>
                               <div className="h-40 flex items-end gap-1 px-2">
                                 {Array.from({ length: 40 }).map((_, i) => (
                                   <div 
                                     key={i} 
                                     className="flex-1 bg-blue-600/20 border-t border-blue-500/30 rounded-t-sm hover:bg-blue-500/50 transition-all cursor-crosshair"
                                     style={{ height: `${20 + Math.random() * 80}%` }}
                                   />
                                 ))}
                               </div>
                            </div>
                         </div>
                         <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-xl">
                            <h3 className="text-white font-bold mb-6 flex items-center gap-2">
                               <Shield className="w-4 h-4 text-zinc-500" /> Risk Exposure
                            </h3>
                            <div className="space-y-6">
                               <RiskMetric label="Sharpe Ratio" value="1.92" level="Optimal" color="text-green-500" />
                               <RiskMetric label="Beta (to Nifty)" value="0.84" level="Low Correlation" color="text-blue-400" />
                               <RiskMetric label="Max Drawdown" value="4.2%" level="Safe" color="text-orange-500" />
                            </div>
                            <div className="mt-8 pt-6 border-t border-zinc-800 flex items-center justify-between">
                               <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Status</span>
                               <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 bg-green-500 rounded-full shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
                                  <span className="text-xs font-bold text-white">HEALTHY</span>
                               </div>
                            </div>
                         </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                        <StatCard title="Portfolio Value" value={stats.portfolioValue} change="+1.2%" positive={true} />
                        <StatCard title="Daily P&L" value={stats.dailyPnl} change="+4.5%" positive={stats.pnlPositive} />
                        <div className="sm:col-span-2 lg:col-span-1">
                          <StatCard title="Win Rate" value={stats.winRate} subtitle="Total Trades" />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                        <div className="lg:col-span-3 bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden min-h-[400px] flex flex-col focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
                           <div className="p-4 border-b border-zinc-800 flex flex-col sm:flex-row gap-4 justify-between sm:items-center bg-zinc-900/50 backdrop-blur-md">
                              <h3 className="font-bold text-white flex items-center gap-2">
                                 <TrendingUp className="w-4 h-4 text-zinc-500" /> NIFTY 50 Overview
                              </h3>
                              <div className="flex flex-wrap gap-2 items-center">
                                 <a 
                                   href="https://www.tradingview.com/chart/?symbol=NSE:NIFTY" 
                                   target="_blank" 
                                   rel="noopener noreferrer"
                                   className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-[10px] font-bold transition-colors text-zinc-400 hover:text-white mr-2 border border-zinc-700/50"
                                 >
                                   <ExternalLink className="w-3 h-3" />
                                   TradingView
                                 </a>
                                 <div 
                                   onClick={() => setNiftyInterval('60')}
                                   className={cn(
                                     "px-3 py-1.5 rounded text-[10px] font-bold cursor-pointer transition-colors",
                                     niftyInterval === '60' ? "bg-blue-600 text-white" : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white"
                                   )}
                                 >
                                   1H
                                 </div>
                                 <div 
                                   onClick={() => setNiftyInterval('240')}
                                   className={cn(
                                     "px-3 py-1.5 rounded text-[10px] font-bold cursor-pointer transition-colors",
                                     niftyInterval === '240' ? "bg-blue-600 text-white" : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white"
                                   )}
                                 >
                                   4H
                                 </div>
                                 <div 
                                   onClick={() => setNiftyInterval('D')}
                                   className={cn(
                                     "px-3 py-1.5 rounded text-[10px] font-bold cursor-pointer transition-colors",
                                     niftyInterval === 'D' ? "bg-blue-600 text-white" : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white"
                                   )}
                                 >
                                   1D
                                 </div>
                              </div>
                           </div>
                          <div className="flex-1 min-h-[500px]">
                              <LiveChart symbol="NIFTY" />
                           </div>
                        </div>

                        <div className="space-y-6">
                          <PriceAlerts user={user} marketData={currentMarketData} />
                          
                          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col">
                            <div className="flex justify-between items-center mb-6">
                              <h3 className="font-bold text-white flex items-center gap-2">
                                <Zap className="w-4 h-4 text-orange-400" /> Live Signals
                              </h3>
                            <button 
                              onClick={async () => {
                                const symbols = ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK'];
                                const symbol = symbols[Math.floor(Math.random() * symbols.length)];
                                const type = Math.random() > 0.5 ? 'BUY' : 'SELL';
                                const pnl = (Math.random() - 0.3) * 5000;
                                
                                // 1. Create a signal
                                await setDoc(doc(collection(db, 'signals')), {
                                  symbol,
                                  type,
                                  status: 'target',
                                  createdAt: new Date().toISOString()
                                });

                                // 2. Register a completed trade for stats
                                if (user) {
                                  await setDoc(doc(collection(db, 'trades')), {
                                    userId: user.uid,
                                    symbol,
                                    type,
                                    entryPrice: 1500 + Math.random() * 100,
                                    pnl: Math.floor(pnl),
                                    closedAt: new Date().toISOString()
                                  });
                                }
                              }}
                              className="text-[10px] text-zinc-500 hover:text-white uppercase font-bold tracking-widest border border-zinc-800 px-2 py-1 rounded hover:bg-zinc-800 transition-all"
                            >
                              Simulate Trade
                            </button>
                          </div>
                          <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px]">
                            {signals.length > 0 ? (
                              signals.map((signal, idx) => (
                                <SignalRow 
                                  key={idx} 
                                  symbol={signal.symbol} 
                                  type={signal.type} 
                                  time={new Date(signal.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} 
                                  status={signal.status} 
                                />
                              ))
                            ) : (
                              <div className="flex flex-col items-center justify-center h-full text-zinc-600 py-10">
                                <Activity className="w-8 h-8 mb-2 opacity-20 animate-pulse" />
                                <p className="text-[10px] uppercase font-bold tracking-widest">Waiting for signals...</p>
                              </div>
                            )}
                          </div>
                          <button className="w-full mt-6 py-2.5 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-xs font-bold transition-colors">
                            Signal Stream
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                  {activeTab === 'builder' && <StrategyBuilder marketData={currentMarketData} />}
                  {activeTab === 'backtest' && <BacktestPanel />}
                  {activeTab === 'marketplace' && <Marketplace />}
                  {activeTab === 'settings' && <SettingsPanel user={user} />}

                  {activeTab === 'trades' && <TradeLogs user={user} />}

                  {activeTab === 'help' && (
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 flex flex-col items-center justify-center text-zinc-500">
                      <Activity className="w-16 h-16 mb-4 opacity-20" />
                      <p className="text-sm font-mono">[ DOCUMENTATION MODULE READY ]</p>
                      <p className="mt-2 text-xs opacity-50">Support nodes operational...</p>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </main>
        </>
      )}
    </div>
  );
}

function SignalRow({ symbol, type, time, status }: any) {
  return (
    <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl flex items-center justify-between group hover:border-zinc-700 transition-colors">
      <div className="flex items-center gap-3">
        <div className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center font-bold text-[10px]",
          type === 'BUY' ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
        )}>
          {type}
        </div>
        <div>
          <h4 className="text-xs font-bold text-white">{symbol}</h4>
          <p className="text-[10px] text-zinc-500">{time} IST</p>
        </div>
      </div>
      <div className={cn(
        "px-2 py-1 rounded text-[8px] font-bold uppercase tracking-wider",
        status === 'entry' ? "bg-blue-500/10 text-blue-500" : 
        status === 'target' ? "bg-green-500/10 text-green-500" : "bg-zinc-800 text-zinc-500"
      )}>
        {status}
      </div>
    </div>
  );
}

function TradeLogs({ user }: { user: User }) {
  const [trades, setTrades] = useState<any[]>([]);

  useEffect(() => {
    // Simplified query to avoid index requirement if not created yet
    const q = query(collection(db, 'trades'), where('userId', '==', user.uid), limit(50));
    return onSnapshot(q, (snap) => {
      // Sort in memory to avoid missing index error
      const sortedTrades = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => new Date(b.closedAt).getTime() - new Date(a.closedAt).getTime());
      setTrades(sortedTrades);
    });
  }, [user.uid]);

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
      <div className="p-6 border-b border-zinc-800 flex justify-between items-center">
        <h3 className="font-bold text-white flex items-center gap-2">
          <History className="w-4 h-4 text-zinc-500" /> Executive Trade Logs
        </h3>
        <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest bg-zinc-950 px-2 py-1 rounded border border-zinc-800">
          Last 50 Entries
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-950/50 text-zinc-500 uppercase font-bold text-[10px] tracking-wider">
            <tr>
              <th className="px-6 py-4">Symbol</th>
              <th className="px-6 py-4">Type</th>
              <th className="px-6 py-4">Entry</th>
              <th className="px-6 py-4">P&L</th>
              <th className="px-6 py-4">Time (IST)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {trades.map((trade) => (
              <tr key={trade.id} className="hover:bg-zinc-800/50 transition-colors">
                <td className="px-6 py-4 font-bold text-white">{trade.symbol}</td>
                <td className="px-6 py-4">
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[10px] font-bold",
                    trade.type === 'BUY' ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                  )}>
                    {trade.type}
                  </span>
                </td>
                <td className="px-6 py-4 font-mono text-zinc-400">₹{trade.entryPrice.toFixed(2)}</td>
                <td className={cn(
                  "px-6 py-4 font-mono font-bold",
                  trade.pnl >= 0 ? "text-green-500" : "text-red-500"
                )}>
                  {trade.pnl >= 0 ? '+' : ''}₹{trade.pnl.toLocaleString()}
                </td>
                <td className="px-6 py-4 text-zinc-500 font-mono">
                  {new Date(trade.closedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </td>
              </tr>
            ))}
            {trades.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-zinc-600 font-mono italic">
                  [ NO TRADE DATA DETECTED IN LOGS ]
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RiskMetric({ label, value, level, color }: any) {
  return (
    <div className="flex justify-between items-end">
       <div>
          <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-tighter mb-1">{label}</p>
          <p className="text-xl font-bold text-white font-mono">{value}</p>
       </div>
       <div className="text-right">
          <p className={cn("text-[10px] font-bold uppercase tracking-widest", color)}>{level}</p>
       </div>
    </div>
  );
}

function StatCard({ title, value, change, positive, subtitle }: any) {
  return (
    <div className="glass-card p-6 rounded-3xl group relative overflow-hidden cursor-default">
      <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-10 transition-opacity duration-500">
         <Activity className="w-8 h-8 text-white" />
      </div>
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-zinc-500 text-xs uppercase tracking-[0.2em] font-black">{title}</h3>
        {change && (
          <span className={cn(
            "text-[10px] font-black px-2 py-0.5 rounded-full flex items-center shadow-sm",
            positive ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-red-500/10 text-red-400 border border-red-500/20"
          )}>
            {positive ? <ArrowUpRight className="w-3 h-3 mr-0.5" /> : <ArrowDownRight className="w-3 h-3 mr-0.5" />}
            {change}
          </span>
        )}
      </div>
      <div className="text-3xl font-black font-mono text-white tracking-tighter leading-none mb-1 group-hover:text-glow transition-all">{value}</div>
      {subtitle && <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">{subtitle}</p>}
    </div>
  );
}
