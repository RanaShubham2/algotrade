import { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { 
  Zap, 
  Shield, 
  Loader2,
  Settings as SettingsIcon,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  PlusCircle,
  Signal,
  SignalLow
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const cn = (...inputs: any[]) => inputs.filter(Boolean).join(' ');

export const SettingsPanel = ({ user }: { user: User }) => {
  const [settings, setSettings] = useState<any>({
    broker: 'Angel One',
    clientId: 'AAAD090207',
    apiKey: 'P2BRDQMb',
    apiSecret: '5e93351e-dd22-4976-84e9-b7bde24ffe9e',
    password: '7874',
    totpSeed: 'IY2OHCMUAMN5CIBTNJQZQPYIRI',
    dailyStopLoss: 5000,
    maxOrders: 3
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [testing, setTesting] = useState(false);
  const [connectionFeedback, setConnectionFeedback] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  const [brokerStatus, setBrokerStatus] = useState<{ connected: boolean; error: string | null; lastUpdate: number } | null>(null);

  useEffect(() => {
    if (connectionFeedback) {
      const timer = setTimeout(() => setConnectionFeedback(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [connectionFeedback]);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
      if (docSnap.exists() && docSnap.data().settings) {
        setSettings({
          ...settings,
          ...docSnap.data().settings
        });
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    });
    return unsub;
  }, [user.uid]);

  // Poll Broker Status
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch('/api/broker/status');
        const data = await res.json();
        setBrokerStatus(data);
      } catch (e) {
        console.error('Failed to fetch broker status', e);
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 10000); // 10s poll
    return () => clearInterval(interval);
  }, []);

  const saveSettings = async () => {
    setLoading(true);
    setSuccess(false);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        settings: settings,
        updatedAt: new Date().toISOString()
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
       <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-xl">
          <div className="flex items-center gap-3 mb-8">
             <div className="p-2 bg-blue-600/10 rounded-xl">
                <SettingsIcon className="w-5 h-5 text-blue-500" />
             </div>
             <div>
                <h3 className="text-white font-bold text-lg">Broker Integration</h3>
                <p className="text-zinc-500 text-xs">Configure your API credentials for live execution.</p>
             </div>
          </div>

          {/* Real-time Status Indicator */}
          <div className={cn(
            "mb-8 p-4 rounded-2xl border flex items-center justify-between transition-all",
            brokerStatus?.connected 
              ? "bg-green-500/5 border-green-500/20" 
              : brokerStatus?.error 
                ? "bg-red-500/5 border-red-500/20"
                : "bg-zinc-950 border-zinc-800"
          )}>
             <div className="flex items-center gap-3">
                <div className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center",
                  brokerStatus?.connected ? "bg-green-500/20 text-green-500" : "bg-zinc-900 text-zinc-600"
                )}>
                  {brokerStatus?.connected ? <Signal className="w-4 h-4" /> : <SignalLow className="w-4 h-4" />}
                </div>
                <div>
                   <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-0.5">Connection Status</p>
                   <div className="flex items-center gap-2">
                      <span className={cn(
                        "text-xs font-bold",
                        brokerStatus?.connected ? "text-green-500" : "text-zinc-400"
                      )}>
                        {brokerStatus?.connected ? "CONNECTED" : "OFFLINE"}
                      </span>
                      {brokerStatus?.connected && (
                        <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
                      )}
                   </div>
                </div>
             </div>
             {brokerStatus?.error && (
               <div className="flex items-center gap-2 text-red-500 text-[10px] font-bold bg-red-500/10 px-3 py-1.5 rounded-lg border border-red-500/20">
                  <AlertCircle className="w-3 h-3" />
                  {brokerStatus.error}
               </div>
             )}
             {brokerStatus?.lastUpdate && (
               <div className="text-right">
                  <p className="text-[8px] text-zinc-600 font-bold uppercase tracking-widest mb-0.5">Last Sync</p>
                  <p className="text-[10px] text-zinc-400 font-mono">
                    {new Date(brokerStatus.lastUpdate).toLocaleTimeString()}
                  </p>
               </div>
             )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="space-y-4">
                <div>
                   <label className="text-[10px] text-zinc-500 font-bold uppercase mb-1.5 block tracking-widest">Preferred Broker</label>
                   <select 
                     value={settings.broker}
                     onChange={(e) => setSettings({ ...settings, broker: e.target.value })}
                     className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all cursor-pointer"
                   >
                      <option>Zerodha Kite</option>
                      <option>Upstox</option>
                      <option>Angel One</option>
                   </select>
                </div>
                <div>
                   <label className="text-[10px] text-zinc-500 font-bold uppercase mb-1.5 block tracking-widest">Client ID / Username</label>
                   <input 
                     type="text" 
                     value={settings.clientId || ''} 
                     onChange={(e) => setSettings({ ...settings, clientId: e.target.value })}
                     className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono" 
                     placeholder="e.g. AAAD090207"
                   />
                </div>
             </div>

             <div className="space-y-4">
                <div>
                  <label className="text-[10px] text-zinc-500 font-bold uppercase mb-1.5 block tracking-widest">API Endpoint Key</label>
                  <input 
                    type="password" 
                    value={settings.apiKey || ''} 
                    onChange={(e) => setSettings({ ...settings, apiKey: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono" 
                    placeholder="••••••••••••••••"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-500 font-bold uppercase mb-1.5 block tracking-widest">API Secret Signature</label>
                  <input 
                    type="password" 
                    value={settings.apiSecret || ''} 
                    onChange={(e) => setSettings({ ...settings, apiSecret: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono" 
                    placeholder="••••••••••••••••"
                  />
                </div>
             </div>
          </div>
          
          {settings.broker === 'Angel One' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-zinc-800/50">
               <div>
                 <label className="text-[10px] text-zinc-500 font-bold uppercase mb-1.5 block tracking-widest">Trading Password</label>
                 <input 
                   type="password" 
                   value={settings.password || ''} 
                   onChange={(e) => setSettings({ ...settings, password: e.target.value })}
                   className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono" 
                   placeholder="Enter password"
                 />
               </div>
               <div>
                 <label className="text-[10px] text-zinc-500 font-bold uppercase mb-1.5 block tracking-widest">TOTP Base32 Seed</label>
                 <input 
                   type="password" 
                   value={settings.totpSeed || ''} 
                   onChange={(e) => setSettings({ ...settings, totpSeed: e.target.value })}
                   className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono" 
                   placeholder="Enter seed for 2FA"
                 />
               </div>
            </div>
          )}

          <div className="bg-zinc-950 p-6 rounded-2xl border border-zinc-800 mt-8 flex flex-col md:flex-row items-center justify-between gap-4">
             <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                   <Zap className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                   <p className="text-sm font-bold text-white">Handshake Verification</p>
                   <p className="text-[10px] text-zinc-500">Ensure credentials can access exchange gateways.</p>
                </div>
             </div>
             <button 
               onClick={async () => {
                  if (settings.broker !== 'Angel One') {
                    setConnectionFeedback({
                      type: 'error',
                      message: "Verification only supported for Angel One in this version."
                    });
                    return;
                  }
                  setTesting(true);
                  setConnectionFeedback(null);
                  try {
                    const response = await fetch('/api/broker/connect', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        clientId: settings.clientId,
                        password: settings.password,
                        apiKey: settings.apiKey,
                        totpSeed: settings.totpSeed
                      })
                    });
                    const data = await response.json();
                    if (!response.ok) throw new Error(data.error);
                    setConnectionFeedback({
                      type: 'success',
                      message: `Sync Successful! Account: ${data.profile.name || 'Trader'}. Liquidity feed online.`
                    });
                  } catch (err: any) {
                    setConnectionFeedback({
                      type: 'error',
                      message: `Communication Fault: ${err.message}`
                    });
                  } finally {
                    setTesting(false);
                  }
               }}
               disabled={testing || !settings.clientId || !settings.apiKey || !settings.password || !settings.totpSeed}
               className="w-full md:w-auto px-6 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-[10px] font-bold uppercase tracking-[0.2em] disabled:opacity-50 transition-all flex items-center justify-center gap-2"
             >
                {testing ? <Loader2 className="w-3 h-3 animate-spin" /> : <TrendingUp className="w-3 h-3" />}
                {testing ? "Syncing..." : "Connect Exchange"}
             </button>
          </div>

          <AnimatePresence>
            {connectionFeedback && (
              <motion.div
                initial={{ opacity: 0, height: 0, marginTop: 0 }}
                animate={{ opacity: 1, height: 'auto', marginTop: 24 }}
                exit={{ opacity: 0, height: 0, marginTop: 0 }}
                className={cn(
                  "p-4 rounded-xl border flex items-center gap-3 overflow-hidden",
                  connectionFeedback.type === 'success' 
                    ? "bg-green-500/10 border-green-500/20 text-green-500" 
                    : "bg-red-500/10 border-red-500/20 text-red-500"
                )}
              >
                {connectionFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <p className="text-[10px] font-black uppercase tracking-widest leading-relaxed">
                  {connectionFeedback.message}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
       </div>

       <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-xl">
          <div className="flex items-center gap-3 mb-8">
             <div className="p-2 bg-orange-600/10 rounded-xl">
                <Shield className="w-5 h-5 text-orange-500" />
             </div>
             <div>
                <h3 className="text-white font-bold text-lg">Safety Override Controls</h3>
                <p className="text-zinc-500 text-xs">Automated kill-switch and portfolio protection parameters.</p>
             </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="flex justify-between items-center bg-zinc-950 p-6 rounded-2xl border border-zinc-800 hover:border-zinc-700 transition-colors">
                <div>
                   <p className="text-xs font-bold text-white mb-1 uppercase tracking-widest">Circuit Breaker</p>
                   <p className="text-[10px] text-zinc-500">Max loss threshold before liquidation.</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-zinc-600 font-mono text-sm font-bold">₹</span>
                  <input 
                    type="number" 
                    value={settings.dailyStopLoss} 
                    onChange={(e) => setSettings({ ...settings, dailyStopLoss: parseInt(e.target.value) })}
                    className="bg-zinc-900 border border-zinc-800 text-right text-sm font-mono font-bold text-red-500 px-3 py-2 rounded-lg w-24 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all" 
                  />
                </div>
             </div>
             <div className="flex justify-between items-center bg-zinc-950 p-6 rounded-2xl border border-zinc-800 hover:border-zinc-700 transition-colors">
                <div>
                   <p className="text-xs font-bold text-white mb-1 uppercase tracking-widest">Concurrency Limit</p>
                   <p className="text-[10px] text-orange-400">Max parallel execution threads.</p>
                </div>
                <input 
                  type="number" 
                  value={settings.maxOrders} 
                  onChange={(e) => setSettings({ ...settings, maxOrders: parseInt(e.target.value) })}
                  className="bg-zinc-900 border border-zinc-800 text-right text-sm font-mono font-bold text-blue-500 px-3 py-2 rounded-lg w-24 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" 
                />
             </div>
          </div>
       </div>

       <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-xl">
          <div className="flex items-center gap-3 mb-8">
             <div className="p-2 bg-purple-600/10 rounded-xl">
                <TrendingUp className="w-5 h-5 text-purple-500" />
             </div>
             <div>
                <h3 className="text-white font-bold text-lg">Multi-Account Manager (MAM)</h3>
                <p className="text-zinc-500 text-xs">Bridge and sync trades across multiple parent and child accounts.</p>
             </div>
          </div>

          <div className="space-y-4">
             <div className="p-6 bg-zinc-950 border border-zinc-800 rounded-2xl flex items-center justify-between group hover:border-purple-500/20 transition-all">
                <div className="flex items-center gap-4">
                   <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center font-bold text-zinc-500">M</div>
                   <div>
                      <p className="text-sm font-bold text-white">Main Account (Primary)</p>
                      <p className="text-[10px] text-zinc-500 font-mono">ID: {settings.clientId || 'NOT SET'}</p>
                   </div>
                </div>
                <span className="px-2 py-1 bg-purple-500/10 text-purple-500 text-[8px] font-bold uppercase rounded border border-purple-500/20">Master Node</span>
             </div>

             <div className="p-6 bg-zinc-950 border border-dashed border-zinc-800 rounded-2xl flex items-center justify-center gap-3 cursor-pointer hover:bg-zinc-900 transition-colors">
                <div className="p-1 bg-zinc-900 rounded-lg text-zinc-600 group-hover:text-white transition-colors">
                   <PlusCircle className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-zinc-600 group-hover:text-zinc-300">Link Child Account / Sync Protocol</span>
             </div>
          </div>
       </div>

       <div className="flex items-center gap-6 pt-4">
          <button 
            onClick={saveSettings}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 text-white font-bold py-4 px-10 rounded-2xl text-sm transition-all shadow-xl shadow-blue-600/20 flex items-center gap-3 active:scale-[0.98]"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <SettingsIcon className="w-4 h-4" />}
            Commit Security Changes
          </button>
          
          <AnimatePresence>
            {success && (
              <motion.div 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 px-4 py-2 bg-green-500/10 border border-green-500/20 rounded-xl"
              >
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                <span className="text-green-500 text-[10px] font-bold uppercase tracking-[0.2em]">Matrix Updated</span>
              </motion.div>
            )}
          </AnimatePresence>
       </div>
    </div>
  );
};
