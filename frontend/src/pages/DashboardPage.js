import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { LineChart, Line, AreaChart, Area, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Activity, Zap, DollarSign, Gauge } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const MetricCard = ({ title, value, unit, trend, icon: Icon, color }) => (
  <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6 hover:border-blue-500/30 transition-all duration-300" data-testid={`metric-card-${title.toLowerCase().replace(' ', '-')}`}>
    <div className="flex items-start justify-between mb-4">
      <div className="w-12 h-12 rounded-lg bg-zinc-800/50 flex items-center justify-center">
        <Icon className={`w-6 h-6 ${color}`} />
      </div>
      {trend && (
        <span className={`text-sm font-medium ${trend > 0 ? 'text-emerald-400' : 'text-red-400'}`} style={{ fontFamily: 'JetBrains Mono, monospace' }}>
          {trend > 0 ? '+' : ''}{trend}%
        </span>
      )}
    </div>
    <div>
      <h3 className="text-zinc-400 text-sm mb-1" style={{ fontFamily: 'Manrope, sans-serif' }}>{title}</h3>
      <div className="flex items-baseline space-x-2">
        <span className="text-3xl font-bold text-white" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{value}</span>
        <span className="text-zinc-500 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>{unit}</span>
      </div>
    </div>
  </div>
);

const DashboardPage = () => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [history, setHistory] = useState([]);
  const [realtimeData, setRealtimeData] = useState([]);

  useEffect(() => {
    fetchMetrics();
    fetchHistory();
    
    // Update metrics every 2 seconds
    const interval = setInterval(() => {
      fetchMetrics();
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (metrics) {
      setRealtimeData(prev => {
        const newData = [...prev, {
          time: new Date(metrics.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          voltage: metrics.voltage,
          current: metrics.current,
          power: metrics.power,
          frequency: metrics.frequency
        }];
        return newData.slice(-20); // Keep last 20 points
      });
    }
  }, [metrics]);

  const fetchMetrics = async () => {
    try {
      const response = await axios.get(`${API}/metrics/latest`);
      setMetrics(response.data);
    } catch (error) {
      console.error('Error fetching metrics:', error);
    }
  };

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API}/metrics/history`);
      const formattedHistory = response.data.map(item => ({
        time: new Date(item.timestamp).getHours() + ':00',
        energy: item.energy_consumed,
        cost: item.cost
      }));
      setHistory(formattedHistory);
    } catch (error) {
      console.error('Error fetching history:', error);
    }
  };

  if (!metrics) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-full">
          <div className="text-zinc-400" style={{ fontFamily: 'Manrope, sans-serif' }}>Loading metrics...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-6 space-y-6" data-testid="dashboard-page">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white mb-2" style={{ fontFamily: 'Chivo, sans-serif' }}>Dashboard</h1>
          <p className="text-zinc-400" style={{ fontFamily: 'Manrope, sans-serif' }}>Real-time energy monitoring and analytics</p>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard 
            title="Voltage" 
            value={metrics.voltage} 
            unit="V" 
            icon={Activity}
            color="text-blue-400"
            trend={2.3}
          />
          <MetricCard 
            title="Current" 
            value={metrics.current} 
            unit="A" 
            icon={Zap}
            color="text-amber-400"
            trend={-1.2}
          />
          <MetricCard 
            title="Power" 
            value={metrics.power} 
            unit="kW" 
            icon={Gauge}
            color="text-emerald-400"
            trend={5.1}
          />
          <MetricCard 
            title="Cost Today" 
            value={metrics.cost} 
            unit="$" 
            icon={DollarSign}
            color="text-purple-400"
            trend={-3.4}
          />
        </div>

        {/* Real-time Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Voltage & Current Chart */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6" data-testid="voltage-current-chart">
            <h3 className="text-xl font-bold text-white mb-4" style={{ fontFamily: 'Chivo, sans-serif' }}>Live Voltage & Current</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={realtimeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="time" stroke="#71717a" style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }} />
                <YAxis stroke="#71717a" style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px', fontFamily: 'JetBrains Mono, monospace' }}
                  labelStyle={{ color: '#a1a1aa' }}
                />
                <Line type="monotone" dataKey="voltage" stroke="#3b82f6" strokeWidth={2} dot={false} isAnimationActive={true} />
                <Line type="monotone" dataKey="current" stroke="#f59e0b" strokeWidth={2} dot={false} isAnimationActive={true} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Power & Frequency Chart */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6" data-testid="power-frequency-chart">
            <h3 className="text-xl font-bold text-white mb-4" style={{ fontFamily: 'Chivo, sans-serif' }}>Live Power & Frequency</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={realtimeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="time" stroke="#71717a" style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }} />
                <YAxis stroke="#71717a" style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px', fontFamily: 'JetBrains Mono, monospace' }}
                  labelStyle={{ color: '#a1a1aa' }}
                />
                <Line type="monotone" dataKey="power" stroke="#10b981" strokeWidth={2} dot={false} isAnimationActive={true} />
                <Line type="monotone" dataKey="frequency" stroke="#a855f7" strokeWidth={2} dot={false} isAnimationActive={true} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Energy Consumption History */}
        <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6" data-testid="energy-history-chart">
          <h3 className="text-xl font-bold text-white mb-4" style={{ fontFamily: 'Chivo, sans-serif' }}>24-Hour Energy Consumption</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={history}>
              <defs>
                <linearGradient id="colorEnergy" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="time" stroke="#71717a" style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12 }} />
              <YAxis stroke="#71717a" style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12 }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px', fontFamily: 'JetBrains Mono, monospace' }}
                labelStyle={{ color: '#a1a1aa' }}
              />
              <Area type="monotone" dataKey="energy" stroke="#3b82f6" fillOpacity={1} fill="url(#colorEnergy)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* System Status */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6">
            <h4 className="text-zinc-400 text-sm mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>Power Factor</h4>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-bold text-white" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{metrics.power_factor}</span>
              <span className="text-emerald-400 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>Excellent</span>
            </div>
          </div>
          <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6">
            <h4 className="text-zinc-400 text-sm mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>Frequency</h4>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-bold text-white" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{metrics.frequency}</span>
              <span className="text-zinc-500 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>Hz</span>
            </div>
          </div>
          <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6">
            <h4 className="text-zinc-400 text-sm mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>Energy Today</h4>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-bold text-white" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{metrics.energy_consumed}</span>
              <span className="text-zinc-500 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>kWh</span>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default DashboardPage;