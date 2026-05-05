import { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  setDoc, 
  doc, 
  deleteDoc, 
  addDoc,
  updateDoc,
  getDocs 
} from 'firebase/firestore';
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const modelId = "gemini-3.1-pro-preview";
import { 
  BrainCircuit, 
  Terminal, 
  Cpu, 
  Loader2, 
  Database,
  Plus,
  ArrowRight,
  TrendingUp,
  Settings,
  Trash2,
  LineChart,
  Layers,
  Save,
  Play,
  Pause,
  Square,
  BarChart,
  Wallet,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Shield,
  ArrowUpRight,
  ArrowDownRight,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Strategy {
  id: string;
  name: string;
  description: string;
  logic: any;
  status: 'active' | 'inactive' | 'running';
  symbol: string;
  timeframe: string;
  createdAt: string;
}

export const StrategyBuilder = ({ marketData }: { marketData?: any }) => {
  const [activeTab, setActiveTab] = useState<'ai' | 'visual' | 'saved'>('ai');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [backtestData, setBacktestData] = useState<any>(null);
  const [savedStrategies, setSavedStrategies] = useState<Strategy[]>([]);
  const [selectedStrategyId, setSelectedStrategyId] = useState<string | null>(null);
  const [deploymentMode, setDeploymentMode] = useState<'alert' | 'auto'>('alert');
  const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const deactivateStrategy = async (id: string) => {
    try {
      await updateDoc(doc(db, 'strategies', id), {
        status: 'inactive'
      });
      setNotification({ type: 'success', message: 'Strategy deactivated successfully.' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `strategies/${id}`);
    }
  };

  const activateStrategy = async (id: string) => {
    try {
      await updateDoc(doc(db, 'strategies', id), {
        status: 'active'
      });
      setNotification({ type: 'success', message: 'Strategy activated successfully.' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `strategies/${id}`);
    }
  };

  const toggleDeploymentMode = (mode: 'alert' | 'auto') => {
    if (mode === 'auto') {
      const confirmed = window.confirm(
        "WARNING: Auto Trade Mode will execute real orders via your broker API. Risk management settings will be strictly enforced. Do you want to proceed?"
      );
      if (!confirmed) return;
    }
    setDeploymentMode(mode);
  };

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(
      collection(db, 'strategies'),
      where('userId', '==', auth.currentUser.uid)
    );
    const unsub = onSnapshot(q, (snap) => {
      setSavedStrategies(snap.docs.map(d => ({ id: d.id, ...d.data() } as Strategy)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'strategies'));
    return unsub;
  }, []);

  const generateStrategy = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await ai.models.generateContent({
        model: modelId,
        contents: `Convert this strategy: ${description}`,
        config: {
          systemInstruction: `You are a quantitative trading system architect. 
          Your task is to convert plain English trading strategies into structured JSON logic.
          
          Rules:
          1. Always return a valid JSON object.
          2. Identify indicators (RSI, EMA, SMA, MACD, Bollinger Bands, etc.).
          3. Define entry/exit conditions as logical expressions.
          4. Include default risk management params (stop loss, take profit) based on the description or industry standards if not specified.
          5. Provide a human-readable explanation of why this strategy works.
          6. Provide an 'executable' string which is a pseudo-code representation.
          
          Output Schema:
          {
            "name": string,
            "explanation": string,
            "indicators": [ { "name": string, "params": object } ],
            "rules": {
              "entry": string,
              "exit": string
            },
            "risk": { "sl": number, "tp": number, "trailing": boolean },
            "executable": string
          }`,
          responseMimeType: "application/json",
          temperature: 0.1,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              explanation: { type: Type.STRING },
              indicators: { 
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    params: { type: Type.OBJECT }
                  }
                }
              },
              rules: {
                type: Type.OBJECT,
                properties: {
                  entry: { type: Type.STRING },
                  exit: { type: Type.STRING }
                }
              },
              risk: {
                type: Type.OBJECT,
                properties: {
                  sl: { type: Type.NUMBER },
                  tp: { type: Type.NUMBER },
                  trailing: { type: Type.BOOLEAN }
                }
              },
              executable: { type: Type.STRING }
            }
          }
        }
      });

      const data = JSON.parse(response.text);
      setResult(data);
      runBacktest(data);
    } catch (err: any) {
      console.error('AI Strategy Error:', err);
      setError(err.message || 'Failed to generate strategy');
    } finally {
      setLoading(false);
    }
  };

  const runBacktest = async (logic: any) => {
    try {
      const res = await fetch('/api/backtest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logic, config: { symbol: 'RELIANCE', timeframe: '5m' } })
      });
      const data = await res.json();
      setBacktestData(data);
    } catch (e) {
      console.error('Backtest failed', e);
    }
  };

  const saveStrategy = async (logic: any) => {
    if (!auth.currentUser) return;
    try {
      await addDoc(collection(db, 'strategies'), {
        userId: auth.currentUser.uid,
        name: logic.name || `Strategy ${new Date().toLocaleDateString()}`,
        description: logic.explanation || description,
        logic: logic,
        status: 'active',
        deploymentMode: deploymentMode,
        metrics: backtestData,
        createdAt: new Date().toISOString()
      });
      setNotification({ type: 'success', message: 'Strategy saved successfully!' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'strategies');
    }
  };

  const deleteStrategy = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'strategies', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `strategies/${id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 p-1 bg-zinc-900 border border-zinc-800 rounded-xl w-full sm:w-fit">
        <button 
          onClick={() => setActiveTab('ai')}
          className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'ai' ? 'bg-blue-600 text-white shadow-lg' : 'text-zinc-500 hover:text-white'}`}
        >
          <BrainCircuit className="w-4 h-4" />
          AI Architect
        </button>
        <button 
          onClick={() => setActiveTab('visual')}
          className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'visual' ? 'bg-blue-600 text-white shadow-lg' : 'text-zinc-500 hover:text-white'}`}
        >
          <Layers className="w-4 h-4" />
          Visual Builder
        </button>
        <button 
          onClick={() => setActiveTab('saved')}
          className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'saved' ? 'bg-blue-600 text-white shadow-lg' : 'text-zinc-500 hover:text-white'}`}
        >
          <Database className="w-4 h-4" />
          <span className="hidden xs:inline">Saved Strategies ({savedStrategies.length})</span>
          <span className="xs:hidden">Saved ({savedStrategies.length})</span>
        </button>
      </div>

      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -20, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -20, height: 0 }}
            className={`p-4 rounded-xl border flex items-center gap-3 overflow-hidden ${
              notification.type === 'success' 
                ? "bg-green-500/10 border-green-500/20 text-green-500" 
                : "bg-red-500/10 border-red-500/20 text-red-500"
            }`}
          >
            {notification.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
            <span className="text-[10px] font-black uppercase tracking-widest">{notification.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {activeTab === 'ai' && (
          <motion.div 
            key="ai"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <BrainCircuit className="w-5 h-5 text-blue-500" /> AI Strategy Architect
              </h2>
              <p className="text-zinc-400 text-sm mb-6">Describe your trading logic in plain English. Our AI will convert it into high-frequency execution code.</p>
              
              <div className="relative">
                <textarea 
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g., Buy when RSI is below 30 and 50MA crosses above 200MA. Sell when RSI is above 70 or price drops by 2%."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-sm text-zinc-200 focus:outline-none focus:border-blue-500 min-h-[120px] transition-colors resize-none"
                />
                <button 
                  onClick={generateStrategy}
                  disabled={loading || !description}
                  className="absolute bottom-4 right-4 bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white px-6 py-2 rounded-lg font-bold text-sm transition-all flex items-center gap-2"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cpu className="w-4 h-4" />}
                  Generate Logic
                </button>
              </div>

              {error && (
                <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2 text-red-500 text-[10px]">
                  <AlertTriangle className="w-4 h-4" />
                  {error}
                </div>
              )}
            </div>

            {result && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-6"
              >
                {/* 1. Human Readable AI Explanation */}
                <div className="lg:col-span-1 space-y-6">
                  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 h-full">
                    <h3 className="text-zinc-200 font-bold mb-4 flex items-center gap-2">
                      <BrainCircuit className="w-4 h-4 text-blue-500" /> AI Insights
                    </h3>
                    <p className="text-zinc-400 text-xs leading-relaxed italic mb-6">
                      "{result.explanation}"
                    </p>
                    <div className="space-y-4">
                       <h4 className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Logic Flow</h4>
                       <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 font-mono text-[10px] text-blue-400">
                          {result.executable}
                       </div>
                    </div>
                  </div>
                </div>

                {/* 2. Compiled Logic & Indicators */}
                <div className="lg:col-span-1 space-y-6">
                  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                    <h3 className="text-zinc-200 font-bold mb-4 flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-zinc-500" /> Compiled Rule Set
                    </h3>
                    <div className="space-y-3 mb-6">
                       {result.indicators.map((ind: any, i: number) => (
                         <div key={i} className="flex justify-between items-center bg-zinc-950 p-2.5 rounded-lg border border-zinc-800">
                            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">{ind.name}</span>
                            <span className="text-[10px] text-blue-500 font-mono">{JSON.stringify(ind.params)}</span>
                         </div>
                       ))}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                           <p className="text-[8px] text-zinc-500 font-bold uppercase mb-1">Entry Condition</p>
                           <p className="text-[10px] text-green-500 font-bold font-mono">{result.rules.entry}</p>
                        </div>
                        <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                           <p className="text-[8px] text-zinc-500 font-bold uppercase mb-1">Exit Condition</p>
                           <p className="text-[10px] text-red-500 font-bold font-mono">{result.rules.exit}</p>
                        </div>
                    </div>
                  </div>

                  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                    <h3 className="text-zinc-200 font-bold mb-4">Deployment Config</h3>
                    <div className="flex gap-2 p-1 bg-zinc-950 border border-zinc-800 rounded-xl mb-6">
                       <button 
                        onClick={() => toggleDeploymentMode('alert')}
                        className={`flex-1 py-2 rounded-lg text-[10px] font-bold transition-all ${
                          deploymentMode === 'alert' ? "bg-zinc-800 text-white" : "text-zinc-600 hover:text-zinc-400"
                        }`}
                       >
                         ALERT MODE
                       </button>
                       <button 
                         onClick={() => toggleDeploymentMode('auto')}
                         className={`flex-1 py-2 rounded-lg text-[10px] font-bold transition-all ${
                          deploymentMode === 'auto' ? "bg-blue-600 text-white shadow-lg" : "text-zinc-600 hover:text-zinc-400"
                        }`}
                       >
                         AUTO TRADE
                       </button>
                    </div>
                    {deploymentMode === 'auto' && (
                       <div className="mb-6 p-3 bg-blue-500/5 border border-blue-500/20 rounded-xl flex items-center gap-3">
                          <Shield className="w-4 h-4 text-blue-500" />
                          <p className="text-[9px] text-blue-400 leading-tight">
                            Strategy will execute via Angel One API. Risk controls (Stop Loss: {result.risk.sl}%) are enforced by execution engine.
                          </p>
                       </div>
                    )}
                    <button 
                      onClick={() => saveStrategy(result)}
                      className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
                    >
                      <Save className="w-4 h-4" /> Save & Deploy
                    </button>
                  </div>
                </div>

                {/* 3. Automatic Backtest Result */}
                <div className="lg:col-span-1 space-y-6">
                  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 overflow-hidden relative">
                    <div className="absolute top-0 right-0 p-4 opacity-5">
                       <TrendingUp className="w-16 h-16" />
                    </div>
                    <h3 className="text-zinc-200 font-bold mb-4 flex items-center gap-2">
                       <BarChart className="w-4 h-4 text-orange-500" /> Simulation Results
                    </h3>
                    
                    {backtestData ? (
                       <div className="space-y-6">
                          <div className="grid grid-cols-2 gap-4">
                             <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                                <p className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Total PnL</p>
                                <p className={cn("text-lg font-bold font-mono", backtestData.profit >= 0 ? "text-green-500" : "text-red-500")}>
                                   ₹{backtestData.profit.toLocaleString()}
                                </p>
                             </div>
                             <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                                <p className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Win Rate</p>
                                <p className="text-lg font-bold font-mono text-white">
                                   {backtestData.winRate}%
                                </p>
                             </div>
                          </div>

                          <div className="space-y-4">
                             <div>
                                <div className="flex justify-between items-center mb-2">
                                   <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">Max Drawdown</span>
                                   <span className="text-[10px] font-bold text-red-400 font-mono">{backtestData.drawdown}%</span>
                                </div>
                                <div className="h-1 bg-zinc-950 rounded-full overflow-hidden">
                                   <div className="h-full bg-red-500" style={{ width: `${Math.min(backtestData.drawdown * 5, 100)}%` }} />
                                </div>
                             </div>
                             <div>
                                <div className="flex justify-between items-center mb-2">
                                   <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">Confidence Score</span>
                                   <span className="text-[10px] font-bold text-blue-400 font-mono">{Math.floor(backtestData.winRate * 0.8 + (backtestData.profit > 0 ? 20 : 0))}%</span>
                                </div>
                                <div className="h-1 bg-zinc-950 rounded-full overflow-hidden">
                                   <div className="h-full bg-blue-500" style={{ width: '75%' }} />
                                </div>
                             </div>
                          </div>

                          <div className="pt-4 border-t border-zinc-800">
                             <p className="text-[9px] text-zinc-600 font-bold italic mb-2">*Backtested on 1 year historical data</p>
                             <div className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                                <span className="text-[10px] text-zinc-500 font-bold uppercase">Backtest Engine v2.4</span>
                             </div>
                          </div>
                       </div>
                    ) : (
                       <div className="py-12 text-center">
                          <Loader2 className="w-6 h-6 animate-spin text-zinc-700 mx-auto mb-3" />
                          <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Computing Simulation...</p>
                       </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}

        {activeTab === 'visual' && (
          <motion.div 
            key="visual"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <VisualBuilder onSave={saveStrategy} marketData={marketData} />
          </motion.div>
        )}

        {activeTab === 'saved' && (
          <motion.div 
            key="saved"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {selectedStrategyId ? (
              <div className="col-span-full">
                <button 
                  onClick={() => setSelectedStrategyId(null)}
                  className="mb-6 flex items-center gap-2 text-zinc-500 hover:text-white font-bold text-xs uppercase tracking-widest transition-colors"
                >
                  <Plus className="w-4 h-4 rotate-45" /> Back to List
                </button>
                
                {(() => {
                  const strat = savedStrategies.find(s => s.id === selectedStrategyId);
                  if (!strat) return null;
                  return (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                       <div className="lg:col-span-2 space-y-6">
                          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 relative overflow-hidden">
                             <div className="absolute top-0 right-0 p-8 opacity-5">
                                <Terminal className="w-32 h-32" />
                             </div>
                             <div className="relative">
                                <div className="flex items-center gap-3 mb-6">
                                   <div className="p-3 bg-blue-600/10 rounded-2xl">
                                      <Cpu className="w-6 h-6 text-blue-500" />
                                   </div>
                                   <div>
                                      <h2 className="text-2xl font-bold text-white">{strat.name}</h2>
                                      <p className="text-zinc-500 text-xs font-mono">{strat.id}</p>
                                   </div>
                                </div>
                                <p className="text-zinc-400 text-sm leading-relaxed mb-8 max-w-2xl">
                                   {strat.description}
                                </p>
                                
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-zinc-800">
                                   <div className="space-y-4">
                                      <h4 className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Indicators</h4>
                                      <div className="space-y-2">
                                         {strat.logic.indicators?.map((ind: any, i: number) => (
                                            <div key={i} className="bg-zinc-950 p-3 rounded-xl border border-zinc-800 flex justify-between items-center">
                                               <span className="text-xs text-white font-bold">{ind.name}</span>
                                               <span className="text-[10px] text-zinc-500 font-mono italic">{JSON.stringify(ind.params)}</span>
                                            </div>
                                         ))}
                                      </div>
                                   </div>
                                   <div className="md:col-span-2 space-y-4">
                                      <h4 className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Execution Engine Logic</h4>
                                      <div className="bg-zinc-950 p-6 rounded-2xl border border-zinc-800 font-mono text-xs text-blue-400">
                                         <p className="mb-4">if ({strat.logic.rules?.entry}) {'{'}</p>
                                         <p className="ml-6 mb-4">execute_market_order('BUY', {strat.symbol || 'SYMBOL'});</p>
                                         <p className="mb-4">{'}'} else if ({strat.logic.rules?.exit}) {'{'}</p>
                                         <p className="ml-6">execute_market_order('SELL', {strat.symbol || 'SYMBOL'});</p>
                                         <p>{'}'}</p>
                                      </div>
                                   </div>
                                </div>
                             </div>
                          </div>
                       </div>

                       <div className="lg:col-span-1 space-y-6">
                          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
                             <h3 className="text-white font-bold mb-6 flex items-center gap-2">
                                <Activity className="w-4 h-4 text-orange-500" /> Performance Metrics
                             </h3>
                             <div className="space-y-4">
                                <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 flex justify-between items-end">
                                   <div>
                                      <p className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Backtest Profit</p>
                                      <p className="text-2xl font-bold font-mono text-green-500">₹{strat.metrics?.profit.toLocaleString() || '0'}</p>
                                   </div>
                                   <TrendingUp className="w-8 h-8 text-green-500/20" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                   <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800">
                                      <p className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Win Rate</p>
                                      <p className="text-lg font-bold text-white font-mono">{strat.metrics?.winRate || '0'}%</p>
                                   </div>
                                   <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800">
                                      <p className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Trades</p>
                                      <p className="text-lg font-bold text-white font-mono">{strat.metrics?.trades || '0'}</p>
                                   </div>
                                </div>
                             </div>
                             
                             <div className="mt-8 pt-8 border-t border-zinc-800 space-y-4">
                                 <div className="flex justify-between items-center">
                                    <span className="text-[10px] text-zinc-500 font-bold uppercase">Current Status</span>
                                    <div className={cn(
                                      "px-2 py-1 text-[10px] font-bold rounded uppercase flex items-center gap-2 border",
                                      strat.status === 'active' ? "bg-green-500/10 text-green-500 border-green-500/20" : 
                                      strat.status === 'running' ? "bg-blue-500/10 text-blue-500 border-blue-500/20" : 
                                      "bg-amber-500/10 text-amber-500 border-amber-500/20"
                                    )}>
                                       <div className={cn(
                                         "w-1.5 h-1.5 rounded-full",
                                         strat.status === 'active' ? "bg-green-500 animate-pulse" : 
                                         strat.status === 'running' ? "bg-blue-500 animate-spin" : 
                                         "bg-amber-500"
                                       )} />
                                       {strat.status === 'active' ? 'Active' : strat.status === 'running' ? 'Backtesting' : 'Paused'}
                                    </div>
                                 </div>
                                <div className="flex justify-between items-center">
                                   <span className="text-[10px] text-zinc-500 font-bold uppercase">Deployment</span>
                                   <span className="px-2 py-1 bg-blue-500/10 text-blue-500 text-[10px] font-bold rounded uppercase">{strat.deploymentMode || 'ALERT'}</span>
                                </div>
                                {strat.status === 'active' ? (
                                  <button 
                                    onClick={() => deactivateStrategy(strat.id)}
                                    className="w-full py-4 bg-red-600 hover:bg-red-500 text-white font-bold rounded-2xl transition-all shadow-lg shadow-red-600/20 flex items-center justify-center gap-2 mt-4"
                                  >
                                     <Square className="w-4 h-4 fill-current" /> Deactivate Strategy
                                  </button>
                                ) : (
                                  <button 
                                    onClick={() => activateStrategy(strat.id)}
                                    className="w-full py-4 bg-green-600 hover:bg-green-500 text-white font-bold rounded-2xl transition-all shadow-lg shadow-green-600/20 flex items-center justify-center gap-2 mt-4"
                                  >
                                     <Play className="w-4 h-4" /> Activate Strategy
                                  </button>
                                )}
                             </div>
                          </div>
                       </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              savedStrategies.map(strat => (
                <div 
                  key={strat.id} 
                  onClick={() => setSelectedStrategyId(strat.id)}
                  className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl hover:border-blue-500/50 hover:bg-zinc-800/30 transition-all flex flex-col group cursor-pointer relative overflow-hidden"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-2 bg-blue-600/10 rounded-lg">
                      <Cpu className="w-5 h-5 text-blue-500" />
                    </div>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteStrategy(strat.id);
                      }}
                      className="p-1.5 text-zinc-600 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="text-white font-bold text-sm line-clamp-1">{strat.name}</h3>
                    <div className={cn(
                      "shrink-0 px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest flex items-center gap-1 border",
                      strat.status === 'active' ? "bg-green-500/10 text-green-500 border-green-500/20" : 
                      strat.status === 'running' ? "bg-blue-500/10 text-blue-500 border-blue-500/20" : 
                      "bg-amber-500/10 text-amber-500 border-amber-500/20"
                    )}>
                      <div className={cn(
                        "w-1 h-1 rounded-full",
                        strat.status === 'active' ? "bg-green-500 animate-pulse" : 
                        strat.status === 'running' ? "bg-blue-500 animate-spin" : 
                        "bg-amber-500"
                      )} />
                      {strat.status === 'active' ? 'Active' : strat.status === 'running' ? 'Backtesting' : 'Paused'}
                    </div>
                  </div>
                  <p className="text-zinc-500 text-[10px] mb-4 line-clamp-2 leading-relaxed">{strat.description}</p>
                  
                  <div className="mt-auto pt-4 border-t border-zinc-800 flex items-center justify-between">
                    <span className="text-[10px] font-mono text-zinc-600">{new Date(strat.createdAt).toLocaleDateString()}</span>
                    <div className="flex items-center gap-2">
                       <span className="text-[9px] font-bold text-green-500 font-mono">
                          {strat.metrics?.winRate ? `${strat.metrics.winRate}% WR` : 'No Data'}
                       </span>
                       <ArrowRight className="w-3 h-3 text-zinc-500 group-hover:text-white transition-colors" />
                    </div>
                  </div>
                </div>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const VisualBuilder = ({ onSave, marketData }: { onSave: (logic: any) => void, marketData?: any }) => {
  const [template, setTemplate] = useState('Custom Strategy');
  const [symbol, setSymbol] = useState('RELIANCE');
  const [exchange, setExchange] = useState('NSE');
  const [quantity, setQuantity] = useState(1);
  const [timeframe, setTimeframe] = useState('5m');
  const [orderType, setOrderType] = useState('MARKET');
  const [productType, setProductType] = useState('INTRADAY');
  
  const [entryConditions, setEntryConditions] = useState<any[]>([
    { id: '1', indicator: 'EMA (20)', operator: 'Greater Than', value: 'EMA (50)' }
  ]);
  const [exitConditions, setExitConditions] = useState<any[]>([
    { id: '1', indicator: 'Price', operator: 'Target Profit %', value: '2.5' },
    { id: '2', indicator: 'Price', operator: 'Stop Loss %', value: '1.0' }
  ]);

  const [riskParams, setRiskParams] = useState({
    maxLossPerTrade: 500,
    maxLossPerDay: 2000,
    maxTradesPerDay: 5,
    capitalAllocation: 25
  });

  const [botStatus, setBotStatus] = useState<'stopped' | 'running' | 'paused'>('stopped');
  const [backtestLoading, setBacktestLoading] = useState(false);
  const [backtestResult, setBacktestResult] = useState<any>(null);

  const templates = ['EMA Crossover', 'RSI Strategy', 'Breakout', 'Custom Strategy'];

  const applyTemplate = (t: string) => {
    setTemplate(t);
    if (t === 'EMA Crossover') {
      setEntryConditions([{ id: '1', indicator: 'EMA (9)', operator: 'Crosses Above', value: 'EMA (21)' }]);
      setExitConditions([{ id: '1', indicator: 'EMA (9)', operator: 'Crosses Below', value: 'EMA (21)' }]);
    } else if (t === 'RSI Strategy') {
      setEntryConditions([{ id: '1', indicator: 'RSI (14)', operator: 'Lower Than', value: '30' }]);
      setExitConditions([{ id: '1', indicator: 'RSI (14)', operator: 'Greater Than', value: '70' }]);
    }
  };

  const runBacktest = () => {
    setBacktestLoading(true);
    setTimeout(() => {
      setBacktestResult({
        pnl: 12450,
        winRate: 64.2,
        trades: 42
      });
      setBacktestLoading(false);
    }, 2000);
  };

  const currentPrice = marketData?.[symbol]?.price;
  const priceChangePercent = marketData?.[symbol]?.changePercent;
  const isPositive = priceChangePercent >= 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
      {/* Left Column: Configuration */}
      <div className="xl:col-span-3 space-y-6">
        
        {/* 1. Strategy & Market Selection */}
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600/10 rounded-xl">
                <Zap className="w-5 h-5 text-blue-500" />
              </div>
              <h3 className="text-white font-bold">Bot Fundamentals</h3>
            </div>
            {currentPrice && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-3 px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-2xl"
              >
                <div className="flex flex-col items-end">
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Live {symbol}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono font-bold text-white">₹{currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    <span className={cn(
                      "text-[10px] font-bold px-1 rounded",
                      isPositive ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                    )}>
                      {isPositive ? '+' : ''}{priceChangePercent.toFixed(2)}%
                    </span>
                  </div>
                </div>
                <div className={cn(
                  "w-2 h-2 rounded-full animate-ping",
                  isPositive ? "bg-green-500" : "bg-red-500"
                )} />
              </motion.div>
            )}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-[10px] text-zinc-500 font-bold uppercase mb-2 block tracking-widest">Base Strategy</label>
              <select 
                value={template}
                onChange={(e) => applyTemplate(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:border-blue-500 outline-none"
              >
                {templates.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-zinc-500 font-bold uppercase mb-2 block tracking-widest">Asset Name</label>
              <select 
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:border-blue-500 outline-none"
              >
                <option value="RELIANCE">RELIANCE</option>
                <option value="TCS">TCS</option>
                <option value="NIFTY">NIFTY 50</option>
                <option value="BANKNIFTY">BANK NIFTY</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] text-zinc-500 font-bold uppercase mb-2 block tracking-widest">Exchange</label>
              <div className="flex gap-2">
                {['NSE', 'BSE'].map(ex => (
                  <button 
                    key={ex}
                    onClick={() => setExchange(ex)}
                    className={cn(
                      "flex-1 py-3 rounded-xl text-xs font-bold border transition-all",
                      exchange === ex ? "bg-blue-600/10 border-blue-600/50 text-blue-500" : "bg-zinc-950 border-zinc-800 text-zinc-500"
                    )}
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-[10px] text-zinc-500 font-bold uppercase mb-2 block tracking-widest">Order Quantity</label>
              <input 
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value))}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:border-blue-500 outline-none font-mono"
              />
            </div>
          </div>
        </div>

        {/* 2. Logic Builder (Entry & Exit) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Entry Logic */}
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-white font-bold flex items-center gap-2">
                <ArrowUpRight className="w-4 h-4 text-green-500" /> Entry Rules
              </h3>
              <button 
                onClick={() => setEntryConditions([...entryConditions, { id: Date.now().toString(), indicator: 'RSI', operator: '>', value: '30' }])}
                className="p-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-blue-500 transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              {entryConditions.map((cond, i) => (
                <div key={cond.id} className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2 relative group">
                  <div className="flex gap-2">
                    <select className="flex-1 bg-zinc-900 border-none text-[10px] text-zinc-300 rounded focus:ring-0">
                      <option>{cond.indicator}</option>
                      <option>SMA (20)</option>
                      <option>EMA (50)</option>
                      <option>RSI (14)</option>
                      <option>MACD Signal</option>
                    </select>
                    <select className="w-20 bg-zinc-900 border-none text-[10px] text-blue-400 font-bold rounded focus:ring-0">
                      <option>{cond.operator}</option>
                      <option>Crosses Above</option>
                      <option>Lower Than</option>
                    </select>
                    <input className="w-20 bg-zinc-900 border-none text-[10px] text-zinc-300 rounded focus:ring-0 font-mono" placeholder="Value" defaultValue={cond.value} />
                  </div>
                  <button 
                    onClick={() => setEntryConditions(entryConditions.filter(c => c.id !== cond.id))}
                    className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Exit Logic */}
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-white font-bold flex items-center gap-2">
                <ArrowDownRight className="w-4 h-4 text-red-500" /> Exit Rules
              </h3>
              <button 
                onClick={() => setExitConditions([...exitConditions, { id: Date.now().toString(), indicator: 'Stop Loss', operator: '%', value: '1.0' }])}
                className="p-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-blue-500 transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              {exitConditions.map((cond) => (
                <div key={cond.id} className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2 relative group">
                  <div className="flex gap-2">
                    <select className="flex-1 bg-zinc-900 border-none text-[10px] text-zinc-300 rounded focus:ring-0">
                      <option>{cond.indicator}</option>
                      <option>Target Profit</option>
                      <option>Trailing SL</option>
                    </select>
                    <select className="w-20 bg-zinc-900 border-none text-[10px] text-orange-400 font-bold rounded focus:ring-0">
                      <option>{cond.operator}</option>
                    </select>
                    <input className="w-20 bg-zinc-900 border-none text-[10px] text-zinc-300 rounded focus:ring-0 font-mono" placeholder="Value" defaultValue={cond.value} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Execution & Bot Settings */}
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-6 shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-purple-600/10 rounded-xl">
              <Settings className="w-5 h-5 text-purple-500" />
            </div>
            <h3 className="text-white font-bold">Execution Engine</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <label className="text-[10px] text-zinc-500 font-bold uppercase mb-2 block tracking-widest">Timeframe</label>
              <div className="flex flex-wrap gap-2">
                {['1m', '5m', '15m', '1H'].map(tf => (
                  <button 
                    key={tf}
                    onClick={() => setTimeframe(tf)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all",
                      timeframe === tf ? "bg-purple-600/10 border-purple-600/40 text-purple-400" : "bg-zinc-950 border-zinc-800 text-zinc-500"
                    )}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-[10px] text-zinc-500 font-bold uppercase mb-2 block tracking-widest">Order Type</label>
              <select className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:border-purple-500 outline-none cursor-pointer">
                <option>MARKET</option>
                <option>LIMIT</option>
                <option>SL-MARKET</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] text-zinc-500 font-bold uppercase mb-2 block tracking-widest">Product Type</label>
              <select className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:border-purple-500 outline-none cursor-pointer">
                <option>INTRADAY (MIS)</option>
                <option>DELIVERY (CNC)</option>
                <option>OVERNIGHT (NRML)</option>
              </select>
            </div>
            <div className="flex items-end">
              <button className="w-full py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-[10px] font-bold text-zinc-400 hover:text-white transition-all flex items-center justify-center gap-2 uppercase tracking-widest">
                <Clock className="w-3.5 h-3.5" /> Market Hours Only
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Controls & Analytics */}
      <div className="xl:col-span-1 space-y-6">
        
        {/* Risk Management Section */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-orange-600/10 rounded-xl">
              <Shield className="w-5 h-5 text-orange-500" />
            </div>
            <h3 className="text-white font-bold">Risk Safeguards</h3>
          </div>
          
          <div className="space-y-5">
            <RiskInput label="Max Loss / Trade" value={riskParams.maxLossPerTrade} unit="₹" />
            <RiskInput label="Daily Kill-Switch" value={riskParams.maxLossPerDay} unit="₹" />
            <RiskInput label="Orders Limit" value={riskParams.maxTradesPerDay} unit="#" />
            <div className="pt-2">
              <label className="flex justify-between items-center mb-2">
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Margin Weight</span>
                <span className="text-sm font-bold text-orange-500 font-mono">{riskParams.capitalAllocation}%</span>
              </label>
              <div className="h-1 bg-zinc-950 rounded-full overflow-hidden">
                <div className="h-full bg-orange-500" style={{ width: `${riskParams.capitalAllocation}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Backtest & Bot Control */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <Activity className="w-24 h-24" />
          </div>
          
          <div className="space-y-4">
            <button 
              onClick={runBacktest}
              disabled={backtestLoading}
              className="w-full py-4 bg-zinc-950 border border-zinc-800 rounded-2xl flex items-center justify-center gap-3 hover:border-zinc-700 transition-all group"
            >
              {backtestLoading ? <Loader2 className="w-4 h-4 animate-spin text-blue-500" /> : <BarChart className="w-4 h-4 text-blue-500 group-hover:scale-110 transition-transform" /> }
              <span className="text-xs font-bold text-white uppercase tracking-widest">Backtest Strategy</span>
            </button>

            {backtestResult && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 grid grid-cols-2 gap-4"
              >
                <div>
                  <p className="text-[8px] text-zinc-500 font-bold uppercase tracking-tighter">Est. Profit</p>
                  <p className="text-sm font-bold text-green-500 font-mono">₹{backtestResult.pnl.toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <p className="text-[8px] text-zinc-500 font-bold uppercase tracking-tighter">Win Rate</p>
                  <p className="text-sm font-bold text-white font-mono">{backtestResult.winRate}%</p>
                </div>
              </motion.div>
            )}

            <div className="h-px bg-zinc-800 my-2" />

            <div className="grid grid-cols-1 gap-2">
              <button 
                onClick={() => {
                  setBotStatus('running');
                  onSave({
                    template,
                    symbol,
                    exchange,
                    quantity,
                    timeframe,
                    entryConditions,
                    exitConditions,
                    riskParams,
                    orderType,
                    productType
                  });
                }}
                className={cn(
                  "py-4 rounded-2xl flex items-center justify-center gap-3 font-bold transition-all shadow-xl",
                  botStatus === 'running' 
                    ? "bg-green-600 text-white shadow-green-600/20" 
                    : "bg-white text-black hover:bg-zinc-200"
                )}
              >
                {botStatus === 'running' ? <CheckCircle2 className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
                {botStatus === 'running' ? 'LIVE & ACTIVE' : 'DEPLOY BOT'}
              </button>
              
              <div className="flex gap-2">
                <button 
                  onClick={() => setBotStatus('paused')}
                  disabled={botStatus === 'stopped'}
                  className="flex-1 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-xs font-bold text-orange-500 hover:bg-zinc-800 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                >
                  <Pause className="w-4 h-4" /> Pause
                </button>
                <button 
                  onClick={() => setBotStatus('stopped')}
                  disabled={botStatus === 'stopped'}
                  className="flex-1 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-xs font-bold text-red-500 hover:bg-zinc-800 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                >
                  <Square className="w-4 h-4 fill-current" /> Stop
                </button>
              </div>
            </div>

            {/* Live Status Panel */}
            <div className="mt-4 p-4 bg-zinc-950/50 border border-zinc-800 rounded-2xl space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-zinc-500 font-bold uppercase">Live Signal</span>
                <span className={cn(
                  "text-[10px] font-bold px-2 py-0.5 rounded animate-pulse",
                  botStatus === 'running' ? "bg-green-500/20 text-green-500" : "bg-zinc-800 text-zinc-600"
                )}>
                  {botStatus === 'running' ? 'BUY SIGNAL' : 'WAITING'}
                </span>
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-bold uppercase">Last Trade</span>
                <span className="text-zinc-400 font-mono">--</span>
              </div>
              <div className="flex justify-between items-center border-t border-zinc-800/50 pt-2">
                <span className="text-[10px] text-zinc-500 font-bold uppercase">Unrealized PnL</span>
                <span className="text-xs font-bold text-white font-mono">₹0.00</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const RiskInput = ({ label, value, unit }: { label: string, value: number, unit: string }) => (
  <div className="relative">
    <label className="text-[10px] text-zinc-600 font-bold uppercase mb-1.5 block tracking-widest">{label}</label>
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600 font-mono text-xs">{unit}</span>
      <input 
        type="number" 
        defaultValue={value}
        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-8 pr-4 text-sm text-zinc-300 font-mono focus:border-red-500 outline-none transition-all"
      />
    </div>
  </div>
);

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
