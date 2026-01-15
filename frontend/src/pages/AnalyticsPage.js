import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from '../components/Layout';
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const COLORS = ['#3b82f6', '#f59e0b', '#10b981', '#a855f7', '#f43f5e'];

const AnalyticsPage = () => {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchHistory();
  }, []);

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

  const totalEnergy = history.reduce((sum, item) => sum + item.energy, 0);
  const totalCost = history.reduce((sum, item) => sum + item.cost, 0);
  const avgEnergy = totalEnergy / history.length || 0;

  const peakHours = history.slice().sort((a, b) => b.energy - a.energy).slice(0, 5);

  const distributionData = [
    { name: 'HVAC', value: 35 },
    { name: 'Lighting', value: 20 },
    { name: 'Equipment', value: 25 },
    { name: 'Other', value: 20 }
  ];

  return (
    <Layout>
      <div className="p-6 space-y-6" data-testid="analytics-page">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2" style={{ fontFamily: 'Chivo, sans-serif' }}>Energy Analytics</h1>
          <p className="text-zinc-400" style={{ fontFamily: 'Manrope, sans-serif' }}>Detailed consumption insights and cost analysis</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-zinc-400 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>Total Energy</h4>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-bold text-white" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{totalEnergy.toFixed(0)}</span>
              <span className="text-zinc-500 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>kWh</span>
            </div>
          </div>
          <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-zinc-400 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>Total Cost</h4>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-bold text-white" style={{ fontFamily: 'JetBrains Mono, monospace' }}>${totalCost.toFixed(2)}</span>
            </div>
          </div>
          <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-zinc-400 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>Avg Hourly</h4>
              <TrendingDown className="w-4 h-4 text-blue-400" />
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-bold text-white" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{avgEnergy.toFixed(1)}</span>
              <span className="text-zinc-500 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>kWh</span>
            </div>
          </div>
          <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-zinc-400 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>Rate</h4>
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-bold text-white" style={{ fontFamily: 'JetBrains Mono, monospace' }}>$0.12</span>
              <span className="text-zinc-500 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>/kWh</span>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cost Analysis */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6">
            <h3 className="text-xl font-bold text-white mb-4" style={{ fontFamily: 'Chivo, sans-serif' }}>Hourly Cost Analysis</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="time" stroke="#71717a" style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }} />
                <YAxis stroke="#71717a" style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px', fontFamily: 'JetBrains Mono, monospace' }}
                  labelStyle={{ color: '#a1a1aa' }}
                />
                <Bar dataKey="cost" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Energy Distribution */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6">
            <h3 className="text-xl font-bold text-white mb-4" style={{ fontFamily: 'Chivo, sans-serif' }}>Energy Distribution</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={distributionData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {distributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px', fontFamily: 'JetBrains Mono, monospace' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Peak Hours */}
        <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6">
          <h3 className="text-xl font-bold text-white mb-4" style={{ fontFamily: 'Chivo, sans-serif' }}>Peak Consumption Hours</h3>
          <div className="space-y-3">
            {peakHours.map((hour, index) => (
              <div key={index} className="flex items-center justify-between p-4 bg-zinc-800/30 rounded-lg">
                <div className="flex items-center space-x-4">
                  <span className="text-2xl font-bold text-blue-400" style={{ fontFamily: 'JetBrains Mono, monospace' }}>#{index + 1}</span>
                  <div>
                    <p className="text-white font-medium" style={{ fontFamily: 'Manrope, sans-serif' }}>{hour.time}</p>
                    <p className="text-zinc-400 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>Peak hour</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-white font-bold" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{hour.energy.toFixed(1)} kWh</p>
                  <p className="text-zinc-400 text-sm" style={{ fontFamily: 'JetBrains Mono, monospace' }}>${hour.cost.toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default AnalyticsPage;