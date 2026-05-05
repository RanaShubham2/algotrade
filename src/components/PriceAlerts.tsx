import { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  updateDoc 
} from 'firebase/firestore';
import { 
  Bell, 
  Plus, 
  Trash2, 
  AlertCircle, 
  TrendingUp, 
  TrendingDown,
  X,
  BellOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User } from 'firebase/auth';

interface PriceAlert {
  id: string;
  symbol: string;
  type: 'PRICE_ABOVE' | 'PRICE_BELOW' | 'STRATEGY_BUY' | 'STRATEGY_SELL';
  value: number;
  status: 'ACTIVE' | 'TRIGGERED';
  createdAt: number;
}

export function PriceAlerts({ user, marketData }: { user: User, marketData: any }) {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newAlert, setNewAlert] = useState({
    symbol: 'RELIANCE',
    condition: 'above' as 'above' | 'below',
    threshold: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'priceAlerts'),
      where('userId', '==', user.uid)
    );
    return onSnapshot(q, (snap) => {
      setAlerts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'priceAlerts'));
  }, [user.uid]);

  const addAlert = async () => {
    if (!newAlert.threshold) return;
    
    setLoading(true);
    try {
      await addDoc(collection(db, 'priceAlerts'), {
        userId: user.uid,
        symbol: newAlert.symbol,
        condition: newAlert.condition,
        threshold: parseFloat(newAlert.threshold),
        status: 'active',
        createdAt: new Date().toISOString()
      });
      setShowAdd(false);
      setNewAlert({ ...newAlert, threshold: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'priceAlerts');
    } finally {
      setLoading(false);
    }
  };

  const deleteAlert = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'priceAlerts', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'priceAlerts');
    }
  };

  const toggleAlertStatus = async (alert: any) => {
    try {
      await updateDoc(doc(db, 'priceAlerts', alert.id), {
        status: alert.status === 'active' ? 'disabled' : 'active'
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'priceAlerts');
    }
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-blue-500" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Price Alerts</h3>
        </div>
        <button 
          onClick={() => setShowAdd(!showAdd)}
          className="p-1.5 hover:bg-zinc-800 rounded-lg text-blue-500 transition-colors"
        >
          {showAdd ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
        </button>
      </div>

      <AnimatePresence>
        {showAdd && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 bg-zinc-950/50 border-b border-zinc-800 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <select 
                  value={newAlert.symbol}
                  onChange={(e) => setNewAlert({ ...newAlert, symbol: e.target.value })}
                  className="bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="NIFTY">NIFTY</option>
                  <option value="BANKNIFTY">BANKNIFTY</option>
                  <option value="SENSEX">SENSEX</option>
                </select>
                <select 
                  value={newAlert.condition}
                  onChange={(e) => setNewAlert({ ...newAlert, condition: e.target.value as any })}
                  className="bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="above">Price Above</option>
                  <option value="below">Price Below</option>
                  <option value="strategy_buy">Strategy BUY</option>
                  <option value="strategy_sell">Strategy SELL</option>
                </select>
              </div>
              <div className="flex gap-2">
                {!newAlert.condition.includes('strategy') ? (
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-xs font-mono">₹</span>
                    <input 
                      type="number"
                      value={newAlert.threshold}
                      onChange={(e) => setNewAlert({ ...newAlert, threshold: e.target.value })}
                      placeholder="Threshold Price"
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 pl-7 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>
                ) : (
                  <div className="flex-1 bg-zinc-900/50 border border-zinc-800/50 rounded-lg flex items-center justify-center">
                    <span className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest italic">Signal Trigger</span>
                  </div>
                )}
                <button 
                  onClick={addAlert}
                  disabled={loading || !newAlert.threshold}
                  className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap"
                >
                  Set Alert
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-h-[300px] overflow-y-auto custom-scrollbar">
        {alerts.length === 0 ? (
          <div className="p-10 text-center">
            <BellOff className="w-8 h-8 text-zinc-800 mx-auto mb-2" />
            <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">No active alerts</p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-800/50">
            {alerts.map((alert) => (
              <div key={alert.id} className="p-3 hover:bg-zinc-800/30 transition-colors group">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center",
                      alert.condition === 'above' ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                    )}>
                      {alert.condition === 'above' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{alert.symbol}</span>
                        <span className={cn(
                          "text-[8px] font-bold uppercase px-1.5 py-0.5 rounded",
                          alert.status === 'triggered' ? "bg-orange-500/20 text-orange-500" : 
                          alert.status === 'active' ? "bg-blue-500/20 text-blue-500" : "bg-zinc-800 text-zinc-500"
                        )}>
                          {alert.status}
                        </span>
                      </div>
                      <p className="text-[10px] text-zinc-500 font-mono italic">
                        {alert.condition === 'above' ? '≥' : '≤'} ₹{alert.threshold?.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => toggleAlertStatus(alert)}
                      className="p-1.5 hover:bg-zinc-800 rounded text-zinc-500 hover:text-white"
                      title={alert.status === 'active' ? "Disable" : "Enable"}
                    >
                      <Bell className={cn("w-3.5 h-3.5", alert.status === 'active' ? "fill-current" : "")} />
                    </button>
                    <button 
                      onClick={() => deleteAlert(alert.id)}
                      className="p-1.5 hover:bg-zinc-800 rounded text-zinc-500 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Utility to merge tailwind classes
function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
