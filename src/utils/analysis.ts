/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { format, getDay, getHours } from 'date-fns';
import { BinaceKline } from '../services/binance';

export type CandleDirection = 'UP' | 'DOWN' | 'NEUTRAL';

export interface AnalyzedCandle {
  openTime: number;
  direction: CandleDirection;
  nextDirection: CandleDirection | null;
  dayOfWeek: number;
  hour: number;
  volatility: number; // (High - Low) / Open
  volume: number;
  size: number; // abs(Close - Open) / Open
  trend: 'BULLISH' | 'BEARISH' | 'SIDEWAYS';
  followThrough: boolean | null;
}

export function analyzeCandles(klines: BinaceKline[]): AnalyzedCandle[] {
  const result: AnalyzedCandle[] = [];
  
  // Simple EMA/SMA for trend (20 periods)
  const calculateSMA = (index: number, period: number) => {
    if (index < period) return null;
    const slice = klines.slice(index - period, index);
    const sum = slice.reduce((acc, k) => acc + k.close, 0);
    return sum / period;
  };

  for (let i = 0; i < klines.length; i++) {
    const k = klines[i];
    const prevK = i > 0 ? klines[i-1] : null;
    const nextK = i < klines.length - 1 ? klines[i+1] : null;
    
    const direction: CandleDirection = k.close > k.open ? 'UP' : (k.close < k.open ? 'DOWN' : 'NEUTRAL');
    const nextDirection: CandleDirection | null = nextK 
      ? (nextK.close > nextK.open ? 'UP' : (nextK.close < nextK.open ? 'DOWN' : 'NEUTRAL'))
      : null;

    const sma20 = calculateSMA(i, 20);
    let trend: 'BULLISH' | 'BEARISH' | 'SIDEWAYS' = 'SIDEWAYS';
    if (sma20) {
      if (k.close > sma20 * 1.002) trend = 'BULLISH';
      else if (k.close < sma20 * 0.998) trend = 'BEARISH';
    }

    const followThrough = (direction !== 'NEUTRAL' && nextDirection !== 'NEUTRAL' && nextDirection !== null)
      ? direction === nextDirection
      : null;

    result.push({
      openTime: k.openTime,
      direction,
      nextDirection,
      dayOfWeek: getDay(new Date(k.openTime)),
      hour: getHours(new Date(k.openTime)),
      volatility: (k.high - k.low) / k.open,
      volume: k.volume,
      size: Math.abs(k.close - k.open) / k.open,
      trend,
      followThrough
    });
  }

  return result;
}

export interface Stats {
  total: number;
  followThroughCount: number;
  reversalCount: number;
  followThroughRate: number;
  reversalRate: number;
}

export function calculateStats(analyzed: AnalyzedCandle[]): Stats {
  const valid = analyzed.filter(c => c.followThrough !== null);
  const ft = valid.filter(c => c.followThrough === true).length;
  const rev = valid.filter(c => c.followThrough === false).length;
  
  return {
    total: valid.length,
    followThroughCount: ft,
    reversalCount: rev,
    followThroughRate: valid.length > 0 ? (ft / valid.length) * 100 : 0,
    reversalRate: valid.length > 0 ? (rev / valid.length) * 100 : 0
  };
}
