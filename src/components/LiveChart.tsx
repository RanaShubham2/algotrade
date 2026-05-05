import React, { useEffect, useRef, useState } from 'react';
import * as LightweightCharts from 'lightweight-charts';
import { motion, AnimatePresence } from 'motion/react';
import { Settings, RefreshCw, Zap, TrendingUp, TrendingDown, Clock, Maximize2, Layers } from 'lucide-react';

interface LiveChartProps {
  symbol: string;
  onClose?: () => void;
}

export const LiveChart = ({ symbol, onClose }: LiveChartProps) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const seriesRef = useRef<any>(null);
  const [timeframe, setTimeframe] = useState('5min');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastPrice, setLastPrice] = useState<number | null>(null);
  const [priceChange, setPriceChange] = useState({ value: 0, percent: 0 });
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    let chart: any = null;
    let series: any = null;
    let resizeObserver: ResizeObserver | null = null;
    let ws: WebSocket | null = null;
    let mounted = true;

    const initChart = async () => {
      if (!chartContainerRef.current || !mounted) return;

      const container = chartContainerRef.current;
      const width = container.clientWidth;
      const height = container.clientHeight || 500;

      if (width <= 0) {
        setTimeout(initChart, 100);
        return;
      }

      try {
        chart = LightweightCharts.createChart(container, {
          layout: {
            background: { type: LightweightCharts.ColorType.Solid, color: '#09090b' },
            textColor: '#a1a1aa',
            fontFamily: "'Inter', sans-serif",
          },
          grid: {
            vertLines: { color: 'rgba(39, 39, 42, 0.1)' },
            horzLines: { color: 'rgba(39, 39, 42, 0.1)' },
          },
          rightPriceScale: {
            borderVisible: false,
            scaleMargins: { top: 0.1, bottom: 0.1 },
          },
          timeScale: {
            borderVisible: false,
            timeVisible: true,
            secondsVisible: false,
          },
          width,
          height,
        });

        // ✅ Using the new addSeries method as requested
        series = chart.addSeries(LightweightCharts.CandlestickSeries, {
          upColor: '#22c55e',
          downColor: '#ef4444',
          borderVisible: false,
          wickUpColor: '#22c55e',
          wickDownColor: '#ef4444',
        });

        chartRef.current = chart;
        seriesRef.current = series;

        resizeObserver = new ResizeObserver(entries => {
          if (entries.length > 0 && mounted && chartRef.current) {
            const { width: newWidth, height: newHeight } = entries[0].contentRect;
            if (newWidth > 0 && newHeight > 0) {
              chartRef.current.resize(newWidth, newHeight);
            }
          }
        });
        resizeObserver.observe(container);

        // Pre-populate with test data for immediate visibility
        const testData = [
          { time: (Math.floor(Date.now() / 1000) - 3600) as LightweightCharts.UTCTimestamp, open: 24100, high: 24150, low: 24080, close: 24120 },
          { time: (Math.floor(Date.now() / 1000) - 3000) as LightweightCharts.UTCTimestamp, open: 24120, high: 24180, low: 24110, close: 24160 },
          { time: (Math.floor(Date.now() / 1000) - 2400) as LightweightCharts.UTCTimestamp, open: 24160, high: 24200, low: 24150, close: 24180 },
          { time: (Math.floor(Date.now() / 1000) - 1800) as LightweightCharts.UTCTimestamp, open: 24180, high: 24250, low: 24170, close: 24230 },
          { time: (Math.floor(Date.now() / 1000) - 1200) as LightweightCharts.UTCTimestamp, open: 24230, high: 24240, low: 24200, close: 24210 },
          { time: (Math.floor(Date.now() / 1000) - 600) as LightweightCharts.UTCTimestamp, open: 24210, high: 24280, low: 24200, close: 24260 },
          { time: (Math.floor(Date.now() / 1000) - 300) as LightweightCharts.UTCTimestamp, open: 24260, high: 24320, low: 24250, close: 24310 },
        ];
        series.setData(testData);
        chart.timeScale().fitContent();

        await loadHistoricalData(series, chart);
        setupWebSocket(series);
      } catch (err: any) {
        console.error('[LiveChart] Init Error:', err);
        setError(`Chart initialization failed: ${err.message}`);
      }
    };

    const loadHistoricalData = async (targetSeries: any, targetChart: any) => {
      if (!mounted) return;
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/historical-data?symbol=${symbol}&timeframe=${timeframe}`);
        if (!response.ok) throw new Error(`HTTP Error ${response.status}`);
        
        const data = await response.json();

        if (Array.isArray(data) && data.length > 0 && mounted) {
          const uniqueData = data.filter((item, index, self) =>
            index === self.findIndex((t) => t.time === item.time)
          ).sort((a: any, b: any) => a.time - b.time);

          targetSeries.setData(uniqueData);
          if (uniqueData.length > 0) {
            setLastPrice(uniqueData[uniqueData.length - 1].close);
          }
          
          targetChart.timeScale().fitContent();
        } else if (mounted) {
           console.warn('[LiveChart] No data received, using fallback bars');
           const testData = [
             { time: (Math.floor(Date.now() / 1000) - 3600) as LightweightCharts.UTCTimestamp, open: 24100, high: 24150, low: 24080, close: 24120 },
             { time: (Math.floor(Date.now() / 1000) - 3300) as LightweightCharts.UTCTimestamp, open: 24120, high: 24180, low: 24110, close: 24160 },
             { time: (Math.floor(Date.now() / 1000) - 3000) as LightweightCharts.UTCTimestamp, open: 24160, high: 24200, low: 24150, close: 24180 },
             { time: (Math.floor(Date.now() / 1000) - 2700) as LightweightCharts.UTCTimestamp, open: 24180, high: 24250, low: 24170, close: 24230 },
             { time: (Math.floor(Date.now() / 1000) - 2400) as LightweightCharts.UTCTimestamp, open: 24230, high: 24240, low: 24200, close: 24210 },
             { time: (Math.floor(Date.now() / 1000) - 2100) as LightweightCharts.UTCTimestamp, open: 24210, high: 24280, low: 24200, close: 24260 },
             { time: (Math.floor(Date.now() / 1000) - 1800) as LightweightCharts.UTCTimestamp, open: 24260, high: 24300, low: 24250, close: 24290 },
             { time: (Math.floor(Date.now() / 1000) - 1500) as LightweightCharts.UTCTimestamp, open: 24290, high: 24320, low: 24280, close: 24310 },
             { time: (Math.floor(Date.now() / 1000) - 1200) as LightweightCharts.UTCTimestamp, open: 24310, high: 24350, low: 24300, close: 24340 },
             { time: (Math.floor(Date.now() / 1000) - 900) as LightweightCharts.UTCTimestamp, open: 24340, high: 24380, low: 24330, close: 24370 },
             { time: (Math.floor(Date.now() / 1000) - 600) as LightweightCharts.UTCTimestamp, open: 24370, high: 24420, low: 24360, close: 24410 },
             { time: (Math.floor(Date.now() / 1000) - 300) as LightweightCharts.UTCTimestamp, open: 24410, high: 24450, low: 24400, close: 24440 },
           ];
           targetSeries.setData(testData);
           setLastPrice(24440);
           targetChart.timeScale().fitContent();
        }
      } catch (err: any) {
        console.error('[LiveChart] History Load Error:', err);
        setError(`Failed to fetch market bars: ${err.message}`);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    const setupWebSocket = (targetSeries: any) => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${protocol}//${window.location.host}`);

      ws.onopen = () => {
        console.log("WS Connected");
      };

      let currentCandle: any = null;

      ws.onmessage = (event) => {
        console.log("LIVE DATA:", event.data);
        try {
          const message = JSON.parse(event.data);
          if (message.type === 'MARKET_UPDATE' && message.data[symbol] && mounted) {
            const tick = message.data[symbol];
            setIsLive(message.isLive);
            setLastPrice(tick.price);
            setPriceChange({ value: tick.change, percent: tick.changePercent });

            const price = tick.price;
            const now = Math.floor(Date.now() / 1000);
            const intervalSec = timeframe === '1min' ? 60 : timeframe === '5min' ? 300 : 900;
            const candleTime = Math.floor(now / intervalSec) * intervalSec;

            if (!currentCandle || currentCandle.time !== candleTime) {
              currentCandle = {
                time: candleTime as LightweightCharts.UTCTimestamp,
                open: price,
                high: price,
                low: price,
                close: price,
              };
            } else {
              currentCandle.high = Math.max(currentCandle.high, price);
              currentCandle.low = Math.min(currentCandle.low, price);
              currentCandle.close = price;
            }

            targetSeries.update(currentCandle);
          }
        } catch (e) {}
      };

      ws.onclose = () => {
        if (mounted) setTimeout(() => setupWebSocket(targetSeries), 5000);
      };
    };

    initChart();

    return () => {
      mounted = false;
      if (ws) ws.close();
      if (resizeObserver) resizeObserver.disconnect();
      if (chart) {
        chart.remove();
        chart = null;
      }
    };
  }, [symbol, timeframe]);

  const handleRefresh = () => {
    if (seriesRef.current && chartRef.current) {
      seriesRef.current.setData([]);
      // Reload logic is handled by useEffect when series is cleared if we wanted, 
      // but here we just call it directly
      const load = async () => {
        setIsLoading(true);
        try {
          const response = await fetch(`/api/historical-data?symbol=${symbol}&timeframe=${timeframe}`);
          const data = await response.json();
          if (Array.isArray(data) && data.length > 0) {
            const uniqueData = data.sort((a: any, b: any) => a.time - b.time);
            seriesRef.current?.setData(uniqueData);
            chartRef.current?.timeScale().fitContent();
          }
        } finally {
          setIsLoading(false);
        }
      };
      load();
    }
  };

  return (
    <div className="bg-[#09090b] border border-zinc-800 rounded-3xl overflow-hidden flex flex-col h-full shadow-2xl relative">
      <AnimatePresence>
        {isLoading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-[#09090b]/80 backdrop-blur-md flex flex-col items-center justify-center"
          >
            <div className="relative w-16 h-16">
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 border-2 border-blue-500/20 rounded-full"
              />
              <motion.div 
                animate={{ rotate: -360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="absolute inset-2 border-2 border-t-blue-500 rounded-full"
              />
            </div>
            <p className="mt-6 text-[10px] font-black uppercase tracking-[0.3em] text-zinc-500">
              Synchronizing with {isLive ? 'Angel One' : 'Exchange'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modern Header */}
      <div className="p-4 sm:p-6 border-b border-zinc-900 bg-zinc-950/50 backdrop-blur-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-2.5 bg-blue-500/10 rounded-2xl border border-blue-500/20">
            <TrendingUp className="w-5 h-5 text-blue-500" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-white tracking-tighter uppercase">{symbol}</h2>
              <span className={`px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${isLive ? 'bg-green-500 text-white shadow-[0_0_10px_rgba(34,197,94,0.3)]' : 'bg-zinc-800 text-zinc-400'}`}>
                {isLive ? 'Live' : 'Mock'}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-sm font-mono font-bold text-zinc-400">
                {lastPrice ? `₹${lastPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : '---'}
              </span>
              {priceChange.value !== 0 && (
                <span className={`text-[10px] font-black flex items-center gap-0.5 ${priceChange.value > 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {priceChange.value > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {priceChange.percent.toFixed(2)}%
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 p-1 bg-black/40 rounded-2xl border border-zinc-800">
          {['1min', '5min', '15min'].map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${timeframe === tf ? 'bg-zinc-800 text-white shadow-lg' : 'text-zinc-500 hover:text-white'}`}
            >
              {tf === '1min' ? '1M' : tf === '5min' ? '5M' : '15M'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={handleRefresh}
            className="p-2.5 bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-white rounded-xl transition-all"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button className="p-2.5 bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-white rounded-xl transition-all">
            <Maximize2 className="w-4 h-4" />
          </button>
          {onClose && (
            <button 
              onClick={onClose}
              className="px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* Chart Plot Area */}
      <div className="flex-1 relative bg-zinc-950">
        {error && (
          <div className="absolute inset-0 z-40 bg-zinc-950/90 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
              <RefreshCw className="w-6 h-6 text-red-500" />
            </div>
            <h4 className="text-white font-bold text-sm mb-2">Feed Interruption</h4>
            <p className="text-zinc-500 text-xs max-w-[200px] mb-6">{error}</p>
            <button 
              onClick={handleRefresh}
              className="px-6 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all"
            >
              Reconnect Node
            </button>
          </div>
        )}
        <div ref={chartContainerRef} className="w-full h-full min-h-[400px]" />
        
        {/* Chart Watermark/Overlay */}
        <div className="absolute bottom-6 left-6 pointer-events-none opacity-20">
          <h4 className="text-4xl font-black text-white/10 tracking-tighter uppercase whitespace-nowrap">{symbol} ENGINE</h4>
        </div>
      </div>

      {/* Footer Info */}
      <div className="p-4 bg-zinc-950 border-t border-zinc-900 flex flex-wrap items-center justify-between gap-4 text-[9px] font-black uppercase tracking-widest text-zinc-500">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className={`w-1.5 h-1.5 rounded-full shadow-[0_0_8px] ${isLive ? 'bg-green-500 shadow-green-500/50' : 'bg-orange-500 shadow-orange-500/50'}`} />
            Source: {isLive ? 'Angel One SmartAPI v2' : 'Synthetic Data Pool'}
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3 h-3" />
            Interval: {timeframe} candles
          </div>
        </div>
        <div className="flex items-center gap-1.5 opacity-50">
          <Zap className="w-3 h-3 text-blue-500" />
          QuantFlow Strategy Overlay Active
        </div>
      </div>
    </div>
  );
};
