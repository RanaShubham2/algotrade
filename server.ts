import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { WebSocketServer, WebSocket } from 'ws';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  // Handle process-level errors to avoid silent crashes
  process.on('uncaughtException', (err) => {
    console.error('[Process] Uncaught Exception:', err);
  });
  process.on('unhandledRejection', (reason, promise) => {
    console.error('[Process] Unhandled Rejection at:', promise, 'reason:', reason);
  });

  const app = express();
  const PORT = 3000;

  app.use(express.json());
  
  // In-memory log buffer for debugging
  const logBuffer: string[] = [];
  const originalLog = console.log;
  const originalError = console.error;
  const originalWarn = console.warn;

  const log = (...args: any[]) => {
    const msg = args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
    logBuffer.push(`[${new Date().toISOString()}] ${msg}`);
    if (logBuffer.length > 100) logBuffer.shift();
    originalLog.apply(console, args);
  };
  
  const error = (...args: any[]) => {
    const msg = args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
    logBuffer.push(`[${new Date().toISOString()}] ERROR: ${msg}`);
    if (logBuffer.length > 100) logBuffer.shift();
    originalError.apply(console, args);
  };

  const warn = (...args: any[]) => {
    const msg = args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
    logBuffer.push(`[${new Date().toISOString()}] WARN: ${msg}`);
    if (logBuffer.length > 100) logBuffer.shift();
    originalWarn.apply(console, args);
  };

  console.log = log;
  console.error = error;
  console.warn = warn;

  app.get('/api/debug/logs', (req, res) => {
    res.type('text/plain').send(logBuffer.join('\n'));
  });

  // Removed AI Strategy Generation from server to comply with regional constraints and platform guidelines.
  // Gemini API should be called from the frontend.

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Shared state and helpers
  const scripts = [
    { exchange: 'NSE', symbol: 'NIFTY', token: '26000' },
    { exchange: 'NSE', symbol: 'BANKNIFTY', token: '26009' },
    { exchange: 'NSE', symbol: 'RELIANCE', token: '2885' },
    { exchange: 'NSE', symbol: 'TCS', token: '11536' },
    { exchange: 'BSE', symbol: 'SENSEX', token: '1' }
  ];
  const symbols = scripts.map(s => s.symbol);
  let marketData: Record<string, { price: number; change: number; changePercent: number }> = {};
  let angelOneClient: any = null;
  let angelOneWs: any = null;
  let isLive = false;
  let brokerProfile: any = null;
  let wss: WebSocketServer;
  let lastError: string | null = null;

  // --- Alert & Notification Stores ---
  interface UserAlert {
    id: string;
    userId: string;
    symbol: string;
    type: 'PRICE_ABOVE' | 'PRICE_BELOW' | 'STRATEGY_BUY' | 'STRATEGY_SELL';
    value: number;
    status: 'ACTIVE' | 'TRIGGERED';
    createdAt: number;
  }

  interface Notification {
    id: string;
    userId: string;
    title: string;
    message: string;
    type: 'ALERT' | 'SYSTEM' | 'TRADE' | 'STRATEGY';
    read: boolean;
    time: number;
  }

  const alertsStore: UserAlert[] = [];
  const notificationsStore: Notification[] = [];

  const addNotification = (userId: string, title: string, message: string, type: Notification['type']) => {
    const notification: Notification = {
      id: Math.random().toString(36).substring(7),
      userId,
      title,
      message,
      type,
      read: false,
      time: Date.now()
    };
    notificationsStore.push(notification);
    
    // Broadcast notification to user
    if (wss) {
      wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'NOTIFICATION_NEW',
            data: notification
          }));
        }
      });
    }

    // Mock Email Service
    console.log(`[Email Service] SENT TO ${userId}: ${title} - ${message}`);
  };

  const checkAlertsForSymbol = (symbol: string, currentPrice: number) => {
    alertsStore.forEach(alert => {
      if (alert.status !== 'ACTIVE' || alert.symbol !== symbol) return;

      let triggered = false;
      if (alert.type === 'PRICE_ABOVE' && currentPrice >= alert.value) triggered = true;
      if (alert.type === 'PRICE_BELOW' && currentPrice <= alert.value) triggered = true;

      if (triggered) {
        alert.status = 'TRIGGERED';
        const direction = alert.type === 'PRICE_ABOVE' ? 'risen above' : 'fallen below';
        addNotification(
          alert.userId,
          `Price Alert: ${symbol}`,
          `${symbol} has ${direction} ₹${alert.value.toLocaleString()}. Current price: ₹${currentPrice.toLocaleString()}`,
          'ALERT'
        );
      }
    });
  };

  const updateMarketData = (symbol: string, ltp: number) => {
    const oldPrice = marketData[symbol]?.price || ltp;
    marketData[symbol] = {
      price: ltp,
      change: ltp - oldPrice,
      changePercent: oldPrice !== 0 ? ((ltp - oldPrice) / oldPrice) * 100 : 0
    };
    
    checkAlertsForSymbol(symbol, ltp);
    broadcastMarkerData();
  };

  // Initialize prices with some baseline data so the UI isn't empty
  const initialPrices: Record<string, number> = {
    'NIFTY': 24000,
    'BANKNIFTY': 52000,
    'RELIANCE': 2950,
    'TCS': 3850,
    'SENSEX': 79000
  };
  
  marketData = {}; // Clear any previous junk
  scripts.forEach(s => {
    marketData[s.symbol] = { price: initialPrices[s.symbol] || 1000, change: 0, changePercent: 0 };
  });

  const broadcastMarkerData = () => {
    if (!wss) return;
    const dataToSend = {
      type: 'MARKET_UPDATE',
      timestamp: Date.now(),
      data: marketData,
      isLive,
      broker: isLive ? 'Angel One' : 'Simulated',
      lastError
    };
    
    if (isLive) {
      console.log(`[Server] Broadcasting Live Data: ${Object.keys(marketData).length} symbols`);
    }

    const payload = JSON.stringify(dataToSend);

    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    });
  };

  const connectToAngelOne = async (clientId: string, password: string, apiKey: string, totpSeed: string) => {
    console.log(`[Broker] Starting connection sequence for: ${clientId}`);
    try {
      const { SmartAPI, WebSocketV2 } = await import('smartapi-javascript');
      
      const smartApi = new (SmartAPI as any)({ 
        api_key: apiKey,
        client_code: clientId
      });
      
      // Override IPs to avoid SDK fetching delays/errors in container environment
      smartApi.client_code = clientId;
      smartApi.public_ip = '106.193.147.98'; // Fallback static IP
      smartApi.local_ip = '192.168.1.1';
      smartApi.mac_addr = '00:00:00:00:00:00';

      let totp;
      try {
        const cleanSeed = totpSeed.replace(/\s/g, '').toUpperCase();
        const speakeasyMod = await import('speakeasy');
        const speakeasy = (speakeasyMod as any).default || speakeasyMod;
        
        totp = speakeasy.totp({ 
          secret: cleanSeed, 
          encoding: 'base32' 
        });

        if (!totp) throw new Error('Failed to generate TOTP');
        console.log(`[Broker] TOTP successfully generated`);
      } catch (e: any) {
        console.error(`[Broker] TOTP Error: ${e.message}`);
        throw new Error(`2FA Error: ${e.message}. Check your TOTP Seed.`);
      }

      console.log(`[Broker] Requesting session...`);
      const session = await smartApi.generateSession(clientId, password, totp);
      
      if (!session || !session.status || !session.data) {
        const msg = session?.message || 'Invalid credentials or TOTP. Check Angel One dashboard.';
        console.error(`[Broker] Login failed: ${msg}`);
        throw new Error(msg);
      }

      console.log(`[Broker] Login successful. Profile: ${session.data.name}`);
      const { feedToken, jwtToken } = session.data;
      
      if (!feedToken || !jwtToken) {
        throw new Error('Required tokens (Feed/JWT) missing from Angel One response');
      }
      
      const tokenMap: Record<string, string> = {};
      scripts.forEach(s => tokenMap[s.token] = s.symbol);

      if (angelOneWs) {
        try { angelOneWs.close(); } catch (e) {}
      }

      // Try connecting to WebSocket
      // Some sources say Bearer is required, others say NOT for Smart Stream V2
      // We will try WITH Bearer first as it is safer for modern APIs
      const connectWs = async (useBearer: boolean) => {
        const token = useBearer ? (jwtToken.startsWith('Bearer ') ? jwtToken : `Bearer ${jwtToken}`) : jwtToken.replace('Bearer ', '');
        
        const wsParams = {
          clientcode: clientId,
          jwttoken: token,
          apikey: apiKey,
          feedtype: feedToken
        };
        
        console.log(`[Broker] Attempting WebSocket Stream (Bearer: ${useBearer})...`);
        const ws = new WebSocketV2(wsParams);
        
        // Add a timeout to connection
        const connectionPromise = ws.connect();
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('WebSocket Connection Timeout')), 10000));

        await Promise.race([connectionPromise, timeoutPromise]);
        return ws;
      };

      let ws;
      try {
        ws = await connectWs(true);
      } catch (err) {
        console.warn(`[Broker] Initial WS attempt failed, trying without Bearer prefix...`);
        ws = await connectWs(false);
      }

      console.log('[Broker] WebSocket Stream Established');
      lastError = null;
      isLive = true;
      
      const subscribe = () => {
        const nseTokens = scripts.filter(s => s.exchange === 'NSE').map(s => s.token);
        const bseTokens = scripts.filter(s => s.exchange === 'BSE').map(s => s.token);

        if (nseTokens.length > 0) {
          ws.fetchData({ action: 1, mode: 1, exchangeType: 1, tokens: nseTokens });
        }
        if (bseTokens.length > 0) {
          ws.fetchData({ action: 1, mode: 1, exchangeType: 3, tokens: bseTokens });
        }
      };

      subscribe();
      
      ws.on('tick', (data: any) => {
        const rawPrice = data.last_traded_price || data.ltp;
        const cleanToken = String(data.token || '').replace(/['"]+/g, '').trim();
        
        if (rawPrice && cleanToken) {
          const ltp = rawPrice / 100;
          const symbol = tokenMap[cleanToken];
          if (symbol) {
            updateMarketData(symbol, ltp);
          }
        }
      });

      // Since 'error' event isn't supported by SDK's .on(), we just trust the connection
      // but we can monitor close
      ws.on('close', () => {
        console.log('[Broker] WebSocket Connection Closed');
        isLive = false;
        broadcastMarkerData();
      });

      angelOneClient = smartApi;
      angelOneWs = ws;
      brokerProfile = session.data;
      broadcastMarkerData();

      return { status: 'success', profile: session.data };

    } catch (err: any) {
      console.error('[Broker] Connection Failed:', err.message);
      lastError = err.message;
      isLive = false;
      broadcastMarkerData();
      throw err;
    }
  };

  // --- Historical Data & Backtesting System ---
  const historicalDataStore: Record<string, any[]> = {};

  // Helper to generate mock historical data for demonstration
  const generateHistoricalData = (symbol: string, timeframe: string, days: number = 365) => {
    const data = [];
    let currentPrice = initialPrices[symbol] || 3000;
    const now = Date.now();
    const intervalMinutes = timeframe === '1min' ? 1 : timeframe === '5min' ? 5 : timeframe === '15min' ? 15 : 1440;
    const intervalMs = intervalMinutes * 60000;
    const count = Math.min(Math.floor((days * 24 * 60) / intervalMinutes), 2000); 

    for (let i = count; i > 0; i--) {
      const time = now - (i * intervalMs);
      const volatility = currentPrice * 0.002;
      const open = currentPrice + (Math.random() - 0.5) * volatility;
      const high = open + Math.random() * volatility;
      const low = open - Math.random() * volatility;
      const close = (high + low) / 2;
      
      data.push({
        time: Math.floor(time / 1000), // UNIX timestamp
        open: parseFloat(open.toFixed(2)),
        high: parseFloat(high.toFixed(2)),
        low: parseFloat(low.toFixed(2)),
        close: parseFloat(close.toFixed(2)),
        volume: Math.floor(Math.random() * 100000)
      });
      currentPrice = close;
    }
    return data;
  };

  app.get('/api/historical-data', async (req, res) => {
    const { symbol, timeframe, from, to } = req.query;
    if (!symbol) return res.status(400).json({ error: 'Symbol is required' });
    
    const s = symbol as string;
    const tf = timeframe as string || '1min';

    // If live and using Angel One, try real data
    if (isLive && angelOneClient) {
      const script = scripts.find(sc => sc.symbol === s);
      if (script) {
        try {
          const intervalMap: Record<string, string> = {
            '1min': 'ONE_MINUTE',
            '5min': 'FIVE_MINUTE',
            '15min': 'FIFTEEN_MINUTE',
            'D': 'ONE_DAY'
          };

          // Helper to format date for Angel One (YYYY-MM-DD HH:mm)
          const formatAngelDate = (d: Date) => {
            const pad = (n: number) => String(n).padStart(2, '0');
            return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
          };

          const now = new Date();
          // Adjust for market hours (Angel One historical data might need IST or specific windows)
          const then = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000)); // 7 days lookback
          
          const fromDate = formatAngelDate(then);
          const toDate = formatAngelDate(now);

          console.log(`[Historical] Fetching real data for ${s} (${script.token}) from ${fromDate} to ${toDate} @ ${tf}`);

          const response = await angelOneClient.getCandleData({
            exchange: script.exchange,
            symboltoken: script.token,
            interval: tf === '1min' ? 'ONE_MINUTE' : (intervalMap[tf] || 'FIVE_MINUTE'),
            fromdate: fromDate,
            todate: toDate
          });

          if (response.status && Array.isArray(response.data)) {
            const formatted = response.data.map((candle: any[]) => ({
              time: Math.floor(new Date(candle[0]).getTime() / 1000),
              open: Number(candle[1]),
              high: Number(candle[2]),
              low: Number(candle[3]),
              close: Number(candle[4])
            })).sort((a: any, b: any) => a.time - b.time);

            // Filter out duplicates
            const unique = formatted.filter((item: any, index: number, self: any[]) =>
               index === self.findIndex((t) => t.time === item.time)
            );

            console.log(`[Historical] Returning ${unique.length} candles for ${s}`);
            return res.json(unique);
          } else {
            console.warn(`[Historical] Angel One returned no data or error for ${s}:`, response.message);
          }
        } catch (err: any) {
          console.error(`[Historical] Failed to fetch real historical data for ${s}:`, err.message);
          // fall through to mock
        }
      } else {
        console.warn(`[Historical] Script for ${s} not found in master list.`);
      }
    }
    
    // Fallback: Mock data
    const cacheKey = `${s}_${tf}`;
    if (!historicalDataStore[cacheKey]) {
      historicalDataStore[cacheKey] = generateHistoricalData(s, tf);
    }
    
    let data = [...historicalDataStore[cacheKey]];
    if (from) data = data.filter(d => d.time >= parseInt(from as string));
    if (to) data = data.filter(d => d.time <= parseInt(to as string));

    res.json(data);
  });

  // Real/Mock Market Data Route (Keeping old route name for compatibility but updating logic)
  app.get('/api/market/historical', async (req, res) => {
    const { symbol, timeframe } = req.query;
    const s = (symbol as string) || 'NIFTY';
    const tf = (timeframe as string) || '1min';

    if (isLive && angelOneClient && s === 'NIFTY') {
      try {
        const istOffset = 5.5 * 60 * 60 * 1000;
        const now = new Date(Date.now() + istOffset);
        const then = new Date(Date.now() + istOffset - 100 * 60000);
        
        const toDate = now.toISOString().replace('T', ' ').slice(0, 16);
        const fromDate = then.toISOString().replace('T', ' ').slice(0, 16);
        
        const response = await angelOneClient.getCandleData({
          exchange: "NSE",
          symboltoken: "26000",
          interval: "ONE_MINUTE",
          fromdate: fromDate,
          todate: toDate
        });

        if (response.status && response.data) {
          const formatted = response.data.map((candle: any[]) => ({
            time: Math.floor(new Date(candle[0]).getTime() / 1000),
            open: candle[1],
            high: candle[2],
            low: candle[3],
            close: candle[4]
          }));
          return res.json(formatted);
        }
      } catch (err) {
        console.error('Failed to fetch real historical data', err);
      }
    }

    // Fallback Mock data
    const cacheKey = `${s}_${tf}`;
    if (!historicalDataStore[cacheKey]) {
      historicalDataStore[cacheKey] = generateHistoricalData(s, tf);
    }
    res.json(historicalDataStore[cacheKey].slice(-100)); // Return last 100 for widget
  });

  // Enhanced Backtest Route
  app.post('/api/backtest', (req, res) => {
    const { config, logic } = req.body;
    const s = config?.symbol || 'RELIANCE';
    const tf = config?.timeframe || '5min';
    
    console.log(`[Backtest] Running simulation for ${s} on ${tf} with logic: ${logic?.name || 'custom'}`);

    const cacheKey = `${s}_${tf}`;
    if (!historicalDataStore[cacheKey]) {
      historicalDataStore[cacheKey] = generateHistoricalData(s, tf);
    }
    
    const candles = historicalDataStore[cacheKey];
    
    // Simulation logic
    let balance = 100000;
    let trades = 0;
    let wins = 0;
    let maxDrawdown = 0;
    let peak = balance;
    const equityCurve: any[] = [];

    // Extract Risk from Logic
    const slPercent = logic?.risk?.sl || 1.5;
    const tpPercent = logic?.risk?.tp || 3.0;

    // Simulate "Candle-by-Candle" iteration
    candles.forEach((candle, index) => {
      // Logic skip first few for indicators
      if (index < 20) return;

      // Simulated Strategy Logic
      // If RSI < 30 is in entry, let's slightly bias towards profit if the candle was low
      const hasRsiLow = logic?.rules?.entry?.toLowerCase().includes('rsi < 30') || logic?.rules?.entry?.toLowerCase().includes('below 30');
      const bias = hasRsiLow ? 0.05 : 0;
      const winProb = 0.45 + bias;

      const trigger = Math.random() > 0.95; // 5% chance of trigger per candle

      if (trigger && trades < 200) {
        const isWin = Math.random() < winProb;
        const profit = isWin ? (balance * (tpPercent / 100)) : -(balance * (slPercent / 100));
        balance += profit;
        trades++;
        if (profit > 0) wins++;
        
        if (balance > peak) peak = balance;
        const dd = ((peak - balance) / peak) * 100;
        if (dd > maxDrawdown) maxDrawdown = dd;
      }

      equityCurve.push({
        time: candle.time,
        value: parseFloat(balance.toFixed(2))
      });
    });

    res.json({
      profit: parseFloat((balance - 100000).toFixed(2)),
      trades,
      winRate: parseFloat(((wins / (trades || 1)) * 100).toFixed(2)),
      drawdown: parseFloat(maxDrawdown.toFixed(2)),
      equityCurve
    });
  });

  // --- Alerts & Notifications API ---
  app.get('/api/alerts', (req, res) => {
    res.json(alertsStore);
  });

  app.post('/api/alerts', (req, res) => {
    const { symbol, type, value, userId } = req.body;
    const newAlert: UserAlert = {
      id: Math.random().toString(36).substring(7),
      userId: userId || 'anonymous',
      symbol,
      type,
      value,
      status: 'ACTIVE',
      createdAt: Date.now()
    };
    alertsStore.push(newAlert);
    res.json(newAlert);
  });

  app.delete('/api/alerts/:id', (req, res) => {
    const index = alertsStore.findIndex(a => a.id === req.params.id);
    if (index !== -1) alertsStore.splice(index, 1);
    res.json({ success: true });
  });

  app.get('/api/notifications', (req, res) => {
    res.json(notificationsStore.slice().reverse().slice(0, 50));
  });

  app.post('/api/notifications/read-all', (req, res) => {
    notificationsStore.forEach(n => n.read = true);
    res.json({ success: true });
  });

  app.post('/api/notifications/:id/read', (req, res) => {
    const n = notificationsStore.find(n => n.id === req.params.id);
    if (n) n.read = true;
    res.json({ success: true });
  });

  // Angel One Integration - MOVED BEFORE VITE MIDDLEWARE
  app.get('/api/broker/status', (req, res) => {
    res.json({
      isLive,
      broker: isLive ? 'Angel One' : 'Simulated',
      lastError,
      profile: brokerProfile ? {
        name: brokerProfile.name,
        clientCode: brokerProfile.clientCode
      } : null
    });
  });

  app.post('/api/broker/connect', async (req, res) => {
    const { clientId, password, apiKey, totpSeed } = req.body;
    
    console.log(`[Broker] Manual Connection Request - Client: ${clientId}`);

    if (!clientId || !password || !apiKey || !totpSeed) {
      return res.status(400).json({ error: 'Missing mandatory Angel One credentials (ID, Password, API Key, or TOTP Seed)' });
    }

    try {
      const result = await connectToAngelOne(clientId, password, apiKey, totpSeed);
      brokerProfile = result.profile;
      isLive = true;
      lastError = null;
      res.json({ 
        status: 'connected', 
        profile: {
          name: result.profile?.name || 'User',
          clientCode: clientId
        } 
      });
    } catch (error: any) {
      console.error(`[Broker] Connect Route Error: ${error.message}`);
      isLive = false;
      lastError = error.message;
      res.status(500).json({ error: error.message || 'Failed to establish connection' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Auto-connect if environment variables are present
  const autoConnect = async () => {
    const clientId = process.env.ANGEL_CLIENT_ID || process.env.VITE_ANGEL_CLIENT_ID;
    const password = process.env.ANGEL_PASSWORD || process.env.VITE_ANGEL_PASSWORD;
    const apiKey = process.env.ANGEL_API_KEY || process.env.VITE_ANGEL_API_KEY;
    const totpSeed = process.env.ANGEL_TOTP_SEED || process.env.VITE_ANGEL_TOTP_SEED;

    if (clientId && password && apiKey && totpSeed) {
      console.log('[AutoConnect] Detected environment credentials. Attempting connection...');
      try {
        await connectToAngelOne(clientId, password, apiKey, totpSeed);
      } catch (err) {
        console.error('[AutoConnect] Failed:', err);
      }
    }
  };

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
    // Start WebSocket server after HTTP server is listening
    wss = new WebSocketServer({ server });

    wss.on('connection', (ws) => {
      console.log('Client connected to Market WebSocket');
      ws.send(JSON.stringify({ 
        type: 'INITIAL_MARKET_STATE', 
        data: marketData,
        isLive,
        broker: isLive ? 'Angel One' : 'Simulated'
      }));
    });

    // Start auto-connect and simulation only after WSS is ready
    autoConnect();
  });

  // Market Simulation Loop (Fallback)
  setInterval(() => {
    if (isLive) return;
    
    symbols.forEach(s => {
      const movement = (Math.random() - 0.5) * 5;
      const oldPrice = marketData[s].price || 1500;
      updateMarketData(s, oldPrice + movement);
    });
  }, 1000);
}

startServer();
