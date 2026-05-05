import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react';

const cn = (...inputs: any[]) => inputs.filter(Boolean).join(' ');

export function MarketRadar({ onPriceUpdate, onSelectSymbol }: { 
  onPriceUpdate?: (data: any, connectionInfo: any) => void;
  onSelectSymbol?: (symbol: string) => void;
}) {
  const [marketData, setMarketData] = useState<any>(null);
  const [lastUpdate, setLastUpdate] = useState<number>(Date.now());
  const [connectionInfo, setConnectionInfo] = useState<{ isLive: boolean; broker: string; lastError?: string }>({ isLive: false, broker: 'Simulated' });

  useEffect(() => {
    let socket: WebSocket | null = null;
    let reconnectTimer: any = null;

    const fetchStatus = async () => {
      try {
        const res = await fetch('/api/broker/status');
        const data = await res.json();
        setConnectionInfo({
          isLive: data.isLive,
          broker: data.broker,
          lastError: data.lastError
        });
      } catch (e) {
        console.error('[Client] Status fetch failed', e);
      }
    };

    const connect = () => {
      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}`;
        
        socket = new WebSocket(wsUrl);
        
        socket.onopen = () => {
          console.log('[Client] Market feed connected');
          fetchStatus();
        };
        
        socket.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            if (message.type === 'MARKET_UPDATE' || message.type === 'INITIAL_MARKET_STATE') {
              setMarketData(message.data);
              setLastUpdate(Date.now());
              const connInfo = { 
                isLive: message.isLive, 
                broker: message.broker,
                lastError: message.lastError
              };
              setConnectionInfo(connInfo);
              if (onPriceUpdate) {
                onPriceUpdate(message.data, connInfo);
              }
            }
          } catch (e) {
            console.error('[Client] Failed to parse message', e);
          }
        };

        socket.onclose = (event) => {
          console.log(`[Client] Market feed closed (Code: ${event.code}). Reconnecting...`);
          if (reconnectTimer) clearTimeout(reconnectTimer);
          reconnectTimer = setTimeout(connect, 3000);
        };

        socket.onerror = (err) => {
          console.error('[Client] Market feed error:', err);
        };
      } catch (err) {
        console.error('[Client] Setup error:', err);
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(connect, 5000);
      }
    };

    fetchStatus();
    connect();
    const statusInterval = setInterval(fetchStatus, 10000);

    return () => {
      clearInterval(statusInterval);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (socket) {
        socket.onclose = null;
        socket.close();
      }
    };
  }, []);

  if (!marketData) return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8 h-24 animate-pulse">
      {[1,2,3].map(i => <div key={i} className="bg-zinc-900/50 rounded-2xl border border-zinc-800/50" />)}
    </div>
  );

  return (
    <div className="relative mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
        <div className="flex flex-col">
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
            <div className={cn(
              "w-1.5 h-1.5 rounded-full animate-pulse",
              connectionInfo.isLive ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" : "bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"
            )} />
            {connectionInfo.broker} Market Feed {connectionInfo.isLive && <span className="text-green-500 ml-1 font-mono text-[10px] bg-green-500/10 px-1.5 py-0.5 rounded">ONLINE</span>}
          </h3>
          {connectionInfo.lastError && !connectionInfo.isLive && (
            <p className="text-[10px] text-red-400 mt-1 truncate max-w-xs">{connectionInfo.lastError}</p>
          )}
        </div>
        <div className="flex items-center gap-4">
          <span className="text-[10px] font-mono text-zinc-600">
            Sync: {Math.floor((Date.now() - lastUpdate) / 1000)}s ago
          </span>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(marketData).map(([symbol, info]: [string, any]) => {
          const price = info?.price || 0;
          const change = info?.change || 0;
          const changePercent = info?.changePercent || 0;
          const isPositive = changePercent >= 0;
          
          return (
            <motion.div 
              key={symbol} 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => onSelectSymbol?.(symbol)}
              className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl hover:border-zinc-700 transition-all group relative overflow-hidden cursor-pointer"
            >
              <div className="flex justify-between items-start mb-2 relative z-10">
                <span className="text-[10px] font-bold text-zinc-400 group-hover:text-white transition-colors">{symbol}</span>
                <div className={cn(
                   "p-1 rounded-md",
                   isPositive ? "bg-green-500/10" : "bg-red-500/10"
                )}>
                  {isPositive ? <ArrowUpRight className="w-3 h-3 text-green-500" /> : <ArrowDownRight className="w-3 h-3 text-red-500" />}
                </div>
              </div>
              <div className="relative z-10">
                <div className="text-lg font-mono font-bold text-white tracking-tighter">
                  ₹{price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className={cn(
                  "text-[10px] font-bold flex items-center gap-1",
                  isPositive ? "text-green-500" : "text-red-500"
                )}>
                  <span>{isPositive ? '+' : ''}{change.toFixed(2)}</span>
                  <span>({isPositive ? '+' : ''}{changePercent.toFixed(2)}%)</span>
                </div>
              </div>
              <div className="absolute inset-x-0 bottom-0 h-1/2 opacity-5 pointer-events-none overflow-hidden">
                 <TrendingUp className={cn(
                   "w-full h-full transform translate-y-1/2 -rotate-12",
                   isPositive ? "text-green-500" : "text-red-500"
                 )} />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
