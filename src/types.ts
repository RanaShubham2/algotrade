export interface BrokerCredentials {
  name: 'zerodha' | 'upstox' | 'angelone';
  apiKey: string;
  apiSecret: string;
  accessToken?: string;
}

export interface UserSettings {
  maxLossPerDay: number;
  autoTrade: boolean;
}

export interface AppUser {
  uid: string;
  email: string;
  broker?: BrokerCredentials;
  settings?: UserSettings;
  createdAt: string;
}

export interface Indicator {
  name: string;
  params: Record<string, number>;
}

export interface StrategyLogic {
  indicators: Indicator[];
  entry: string;
  exit: string;
  sl: number;
  tp: number;
  tsl: number;
}

export interface Strategy {
  id?: string;
  userId: string;
  name: string;
  description: string;
  logic: StrategyLogic;
  status: 'active' | 'paused' | 'backtesting';
  createdAt: string;
}

export interface Trade {
  id?: string;
  userId: string;
  strategyId: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  entryPrice: number;
  exitPrice?: number;
  quantity: number;
  pnl?: number;
  status: 'open' | 'closed' | 'cancelled';
  createdAt: string;
  closedAt?: string;
}
