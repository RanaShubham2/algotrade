import { motion } from 'motion/react';
import { TrendingUp, TrendingDown } from 'lucide-react';

const cn = (...inputs: any[]) => inputs.filter(Boolean).join(' ');

export const StockTicker = ({ marketData }: { marketData: any }) => {
  const stocks = Object.entries(marketData || {}).map(([symbol, data]: [string, any]) => ({
    symbol,
    price: data.price,
    change: data.changePercent,
  }));

  // Duplicate for seamless loop
  const tickerItems = [...stocks, ...stocks, ...stocks];

  return (
    <div className="w-full bg-zinc-950 border-y border-zinc-800/50 py-2 overflow-hidden whitespace-nowrap relative z-40">
      <motion.div 
        animate={{ x: [0, -1000] }}
        transition={{ 
          duration: 30, 
          repeat: Infinity, 
          ease: "linear" 
        }}
        className="flex gap-12 items-center"
      >
        {tickerItems.map((stock, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{stock.symbol}</span>
            <span className="text-[11px] font-mono font-bold text-white">
              ₹{(stock.price || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
            <div className={cn(
              "flex items-center gap-0.5 text-[10px] font-bold",
              (stock.change || 0) >= 0 ? "text-green-500" : "text-red-500"
            )}>
              {(stock.change || 0) >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {(stock.change || 0) >= 0 ? '+' : ''}{(stock.change || 0).toFixed(2)}%
            </div>
          </div>
        ))}
      </motion.div>
    </div>
  );
};
