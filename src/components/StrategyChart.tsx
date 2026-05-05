import { useEffect, useRef } from 'react';
import { createChart, ColorType, CandlestickSeries } from 'lightweight-charts';

export const StrategyChart = () => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const seriesRef = useRef<any>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    console.log('[Chart] Initializing...');

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#d4d4d8',
      },
      grid: {
        vertLines: { color: 'rgba(255, 255, 255, 0.03)' },
        horzLines: { color: 'rgba(255, 255, 255, 0.03)' },
      },
      width: chartContainerRef.current.clientWidth,
      height: 400,
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderVisible: false,
      },
    });

    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderVisible: false,
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
    });

    chartRef.current = chart;
    seriesRef.current = candlestickSeries;

    const resizeObserver = new ResizeObserver(entries => {
      if (entries.length === 0 || !entries[entries.length - 1].contentRect) return;
      const { width, height } = entries[entries.length - 1].contentRect;
      if (width > 0 && height > 0) {
        chart.resize(width, height);
        setTimeout(() => chart.timeScale().fitContent(), 100);
      }
    });

    if (chartContainerRef.current) {
      resizeObserver.observe(chartContainerRef.current);
    }

    // Fetch historical data
    console.log('[Chart] Fetching historical data...');
    fetch('/api/market/historical')
      .then(res => res.json())
      .then(data => {
        console.log(`[Chart] Received ${data.length} historical points`);
        if (data && data.length > 0) {
          // Sort data by time to ensure lightweight-charts doesn't complain
          const sortedData = [...data].sort((a, b) => a.time - b.time);
          candlestickSeries.setData(sortedData);
          chart.timeScale().fitContent();
        }
      })
      .catch(err => console.error('[Chart] Historical fetch error:', err));

    // WebSocket for Live Data
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${protocol}//${window.location.host}`);
    
    socket.onopen = () => {
      console.log('[Chart] WebSocket connected');
    };

    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === 'MARKET_UPDATE') {
          const nifty = message.data['NIFTY'];
          if (nifty && nifty.price) {
            // Minutes-based timestamp for candle
            const timestamp = Math.floor(Date.now() / 60000) * 60;
            
            candlestickSeries.update({
              time: timestamp as any,
              open: nifty.price - (nifty.change || 0),
              high: Math.max(nifty.price, nifty.price - (nifty.change || 0)),
              low: Math.min(nifty.price, nifty.price - (nifty.change || 0)),
              close: nifty.price,
            });
          }
        }
      } catch (e) {
        console.error('[Chart] WS message parse error:', e);
      }
    };

    return () => {
      resizeObserver.disconnect();
      socket.close();
      chart.remove();
    };
  }, []);

  return (
    <div 
      ref={chartContainerRef} 
      className="w-full h-[400px] bg-zinc-950/50 rounded-xl" 
      style={{ minHeight: '400px' }}
    />
  );
};
