/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { 
  Search, TrendingUp, TrendingDown, Clock, Calendar, Activity, 
  Volume2, Settings2, RefreshCw, AlertCircle, ArrowRight
} from 'lucide-react';
import { fetchKlines, BinaceKline } from './services/binance';
import { analyzeCandles, calculateStats, AnalyzedCandle, Stats } from './utils/analysis';
import { cn } from './lib/utils';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function App() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AnalyzedCandle[]>([]);

  // Filters
  const [filterDay, setFilterDay] = useState<number | 'all'>('all');
  const [filterHour, setFilterHour] = useState<number | 'all'>('all');
  const [filterTrend, setFilterTrend] = useState<string | 'all'>('all');
  const [volatilityThreshold, setVolatilityThreshold] = useState(0.002); // 0.2%

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const klines = await fetchKlines('BTCUSDT', '15m', 1000);
      const analyzed = analyzeCandles(klines);
      setData(analyzed);
    } catch (err) {
      setError('Could not fetch Binance data. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredData = useMemo(() => {
    return data.filter(c => {
      const matchDay = filterDay === 'all' || c.dayOfWeek === filterDay;
      const matchHour = filterHour === 'all' || c.hour === filterHour;
      const matchTrend = filterTrend === 'all' || c.trend === filterTrend;
      const matchVol = c.volatility >= volatilityThreshold;
      return matchDay && matchHour && matchTrend && matchVol;
    });
  }, [data, filterDay, filterHour, filterTrend, volatilityThreshold]);

  const stats = useMemo(() => calculateStats(filteredData), [filteredData]);

  const hourlyStats = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, i) => i);
    return hours.map(h => {
      const hData = filteredData.filter(c => c.hour === h);
      const s = calculateStats(hData);
      return { 
        hour: `${h}:00`, 
        rate: s.followThroughRate.toFixed(1),
        count: s.total 
      };
    });
  }, [filteredData]);

  const dailyStats = useMemo(() => {
    return DAYS.map((day, i) => {
      const dData = filteredData.filter(c => c.dayOfWeek === i);
      const s = calculateStats(dData);
      return { 
        day, 
        rate: s.followThroughRate.toFixed(1),
        count: s.total 
      };
    });
  }, [filteredData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex flex-col items-center justify-center font-sans relative overflow-hidden">
        <div className="decorative-blur top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/20" />
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="mb-4"
        >
          <RefreshCw className="w-12 h-12 text-blue-500" />
        </motion.div>
        <p className="text-xs font-mono tracking-[0.2em] uppercase opacity-40">Syncing Marketplace Pulse...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle className="w-16 h-16 text-rose-500 mb-4 opacity-50" />
        <h2 className="text-2xl font-bold mb-2 tracking-tight">Access Error</h2>
        <p className="text-slate-400 mb-6 max-w-sm">{error}</p>
        <button 
          onClick={fetchData}
          className="px-8 py-3 bg-white text-slate-950 font-bold uppercase text-xs tracking-widest rounded-xl hover:bg-slate-200 transition-all shadow-xl shadow-white/10"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-blue-500/30 flex overflow-hidden relative">
      {/* Decorative background elements */}
      <div className="decorative-blur top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10" />
      <div className="decorative-blur bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-emerald-600/5 blur-[150px]" />
      <div className="decorative-blur top-[20%] right-[10%] w-[30%] h-[30%] bg-indigo-600/10 blur-[100px]" />

      {/* Sidebar */}
      <aside className="w-72 h-screen bg-white/5 backdrop-blur-2xl border-r border-white/10 p-6 flex flex-col gap-8 relative z-20 overflow-y-auto">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
            <TrendingUp className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white italic">BitPulse <span className="text-blue-400 font-mono not-italic text-sm">15m</span></span>
        </div>

        <nav className="flex flex-col gap-8">
          <div className="space-y-4">
            <label className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">Time Filters</label>
            <div className="space-y-2">
              <div className="group space-y-1.5">
                <span className="text-[10px] text-slate-500 font-mono ml-1">DAY OF WEEK</span>
                <select 
                  value={filterDay}
                  onChange={(e) => setFilterDay(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm outline-none focus:border-blue-500/50 transition-all hover:bg-white/10 appearance-none"
                >
                  <option value="all">All Days</option>
                  {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
                </select>
              </div>

              <div className="group space-y-1.5">
                <span className="text-[10px] text-slate-500 font-mono ml-1">HOUR OF DAY</span>
                <select 
                  value={filterHour}
                  onChange={(e) => setFilterHour(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm outline-none focus:border-blue-500/50 transition-all hover:bg-white/10 appearance-none"
                >
                  <option value="all">Any Hour</option>
                  {Array.from({length: 24}, (_, i) => (
                    <option key={i} value={i}>{i === 0 ? 'Midnight' : `${i}:00`}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <label className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">Trend Analysis</label>
            <div className="grid grid-cols-1 gap-2">
              {['all', 'BULLISH', 'BEARISH', 'SIDEWAYS'].map((t) => (
                <button 
                  key={t}
                  onClick={() => setFilterTrend(t)}
                  className={cn(
                    "px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all text-left flex items-center justify-between",
                    filterTrend === t 
                      ? "bg-blue-500/20 text-blue-300 border-blue-500/30" 
                      : "bg-white/5 text-slate-400 border-white/5 hover:border-white/20"
                  )}
                >
                  {t === 'all' ? 'Combined View' : t}
                  {filterTrend === t && <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
             <div className="flex justify-between items-center">
              <label className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">Vol Threshold</label>
              <span className="text-blue-400 font-mono text-[10px]">{(volatilityThreshold * 100).toFixed(2)}%</span>
            </div>
            <input 
              type="range"
              min="0"
              max="0.01"
              step="0.0001"
              value={volatilityThreshold}
              onChange={(e) => setVolatilityThreshold(parseFloat(e.target.value))}
              className="w-full accent-blue-500 bg-white/10 h-1 rounded-lg cursor-pointer"
            />
          </div>
        </nav>

        <div className="mt-auto space-y-4">
          <div className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl">
            <p className="text-[10px] text-slate-400 leading-relaxed italic">
              Confidence interval analysis is based on recent 1,000 samples. 
              Higher follow-through scores indicate momentum persistence.
            </p>
          </div>
          <button 
            onClick={fetchData}
            className="w-full py-4 bg-white text-slate-950 font-bold rounded-2xl shadow-xl hover:bg-slate-200 transition-all flex items-center justify-center gap-2 text-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh Engine
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 h-screen overflow-y-auto p-10 relative z-10 scroll-smooth">
        <header className="flex justify-between items-start mb-12">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">Candle Probability Analysis</h1>
            <p className="text-slate-400 text-sm font-mono opacity-60">BITCOIN (BTC/USDT) • 15-MINUTE DYNAMICS • Σ={stats.total} SAMPLES</p>
          </div>
          <div className="flex gap-4">
            <div className="text-right">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">System Status</p>
              <p className="text-blue-400 font-mono font-bold text-xs uppercase flex items-center justify-end gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                Live Feed Active
              </p>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <ProbabilityCard 
            label="Same Direction Continuity" 
            rate={stats.followThroughRate} 
            color="blue"
            description="Probability next candle maintains current trend vector"
          />
          <ProbabilityCard 
            label="Pivot / Reversal rate" 
            rate={stats.reversalRate} 
            color="emerald"
            description="Frequency of directional pivots at interval close"
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 mb-8">
           {/* Hourly Chart */}
           <div className="glass-card p-8">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-400" />
                Hourly Distribution
              </h3>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourlyStats}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis 
                    dataKey="hour" 
                    fontSize={10} 
                    stroke="rgba(255,255,255,0.3)" 
                    tickLine={false} 
                    axisLine={false}
                    interval={3}
                  />
                  <YAxis 
                    domain={[0, 100]} 
                    fontSize={10} 
                    stroke="rgba(255,255,255,0.3)" 
                    tickLine={false} 
                    axisLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip 
                    cursor={{fill: 'rgba(255,255,255,0.05)'}}
                    contentStyle={{ 
                      backgroundColor: '#020617', 
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      fontSize: '11px',
                      fontFamily: 'monospace'
                    }}
                  />
                  <Bar 
                    dataKey="rate" 
                    name="Follow Rate" 
                    radius={[4, 4, 0, 0]}
                  >
                    {hourlyStats.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={parseFloat(entry.rate) > 50 ? '#3b82f6' : 'rgba(255,255,255,0.1)'} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Weekly Chart */}
          <div className="glass-card p-8">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-400" />
                Weekly Breakdown
              </h3>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyStats}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis 
                    dataKey="day" 
                    fontSize={10} 
                    stroke="rgba(255,255,255,0.3)" 
                    tickLine={false} 
                    axisLine={false}
                  />
                  <YAxis 
                    domain={[0, 100]} 
                    fontSize={10} 
                    stroke="rgba(255,255,255,0.3)" 
                    tickLine={false} 
                    axisLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip 
                    cursor={{fill: 'rgba(255,255,255,0.05)'}}
                    contentStyle={{ 
                      backgroundColor: '#020617', 
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      fontSize: '11px',
                      fontFamily: 'monospace'
                    }}
                  />
                  <Bar 
                    dataKey="rate" 
                    name="Follow Rate" 
                    radius={[4, 4, 0, 0]}
                    fill="#3b82f6"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Data Table Section */}
        <div className="glass-card p-10">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-xl font-bold text-white tracking-tight">Granular Breakdown</h3>
            <div className="flex gap-2">
              <span className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-[10px] font-mono text-slate-400">SIGNALS</span>
              <span className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-[10px] font-mono text-slate-400 uppercase">{filterTrend}</span>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] text-slate-500 uppercase tracking-widest border-b border-white/10">
                  <th className="pb-4 font-bold">Timestamp</th>
                  <th className="pb-4 font-bold">Direction</th>
                  <th className="pb-4 font-bold">Next Candle</th>
                  <th className="pb-4 font-bold">Volatility</th>
                  <th className="pb-4 font-bold text-right">Trend Analysis</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {filteredData.slice(-8).reverse().map((c, i) => (
                  <tr key={i} className="border-b border-white/5 group hover:bg-white/[0.02] transition-all">
                    <td className="py-5 font-mono text-xs text-slate-400">
                      {new Date(c.openTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-5">
                      <span className={cn(
                        "px-2 py-1 rounded-lg text-[10px] font-bold",
                        c.direction === 'UP' ? "bg-blue-500/20 text-blue-400" : "bg-rose-500/20 text-rose-400"
                      )}>
                        {c.direction === 'UP' ? 'LONG' : 'SHORT'}
                      </span>
                    </td>
                    <td className="py-5">
                      <div className="flex items-center gap-3">
                        <span className={cn(
                          "font-bold",
                          c.followThrough ? "text-blue-400" : "text-emerald-400"
                        )}>
                          {c.followThrough ? "Continuation" : "Pivot"}
                        </span>
                        <ArrowRight className="w-3 h-3 text-slate-600 group-hover:text-slate-400 transition-colors" />
                        <span className={cn(
                          "opacity-40 font-mono text-xs",
                          c.nextDirection === 'UP' ? "text-blue-400" : "text-rose-400"
                        )}>
                          {c.nextDirection}
                        </span>
                      </div>
                    </td>
                    <td className="py-5 text-slate-400 font-mono text-xs">
                      {(c.volatility * 100).toFixed(2)}%
                    </td>
                    <td className="py-5 text-right">
                       <span className={cn(
                        "text-[10px] font-bold uppercase tracking-wider",
                        c.trend === 'BULLISH' ? "text-blue-400" : c.trend === 'BEARISH' ? "text-rose-400" : "text-slate-600"
                      )}>
                        {c.trend}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredData.length === 0 && (
            <div className="text-center py-20">
              <Search className="w-12 h-12 text-slate-700 mx-auto mb-4" />
              <p className="text-slate-500 italic text-sm">No data matching filters</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function ProbabilityCard({ label, rate, color, description }: { label: string, rate: number, color: 'blue' | 'emerald', description: string }) {
  const accentColor = color === 'blue' ? 'text-blue-400' : 'text-emerald-400';
  const barColor = color === 'blue' ? 'bg-blue-500' : 'bg-emerald-500';

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-card p-10 flex flex-col items-center gap-6 text-center group hover:bg-white/[0.07] transition-all duration-500"
    >
      <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-bold opacity-70 group-hover:opacity-100 transition-opacity">{label}</p>
      <div className="text-8xl font-black text-white font-mono tracking-tighter drop-shadow-[0_0_20px_rgba(59,130,246,0.2)]">
        {rate.toFixed(1)}<span className={cn("text-4xl ml-1", accentColor)}>%</span>
      </div>
      <p className="text-sm text-slate-500 max-w-[240px] leading-relaxed">{description}</p>
      <div className="w-full max-w-xs h-1.5 bg-white/5 rounded-full overflow-hidden mt-2 border border-white/5">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${rate}%` }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className={cn("h-full", barColor)} 
        />
      </div>
    </motion.div>
  );
}

