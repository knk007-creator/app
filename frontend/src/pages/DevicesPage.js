import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from '../components/Layout';
import { Server, Power, Battery, Sun } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const DeviceCard = ({ device }) => {
  const getIcon = (type) => {
    switch (type) {
      case 'Generator': return Sun;
      case 'Storage': return Battery;
      case 'Consumer': return Power;
      default: return Server;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'text-emerald-400';
      case 'charging': return 'text-blue-400';
      case 'warning': return 'text-amber-400';
      default: return 'text-zinc-400';
    }
  };

  const Icon = getIcon(device.type);
  const isProducer = device.power_consumption < 0;

  return (
    <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6 hover:border-blue-500/30 transition-all duration-300" data-testid={`device-card-${device.id}`}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-lg bg-zinc-800/50 flex items-center justify-center">
            <Icon className={getStatusColor(device.status)} />
          </div>
          <div>
            <h3 className="text-white font-bold" style={{ fontFamily: 'Chivo, sans-serif' }}>{device.name}</h3>
            <p className="text-sm text-zinc-400" style={{ fontFamily: 'Manrope, sans-serif' }}>{device.type}</p>
          </div>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(device.status)} bg-zinc-800/50`} style={{ fontFamily: 'Manrope, sans-serif' }}>
          {device.status}
        </span>
      </div>
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-zinc-400 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>Power</span>
          <span className={`font-bold ${isProducer ? 'text-emerald-400' : 'text-amber-400'}`} style={{ fontFamily: 'JetBrains Mono, monospace' }}>
            {isProducer ? '+' : ''}{Math.abs(device.power_consumption).toFixed(0)} W
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-zinc-400 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>Last Updated</span>
          <span className="text-zinc-300 text-sm" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
            {new Date(device.last_updated).toLocaleTimeString()}
          </span>
        </div>
      </div>
    </div>
  );
};

const DevicesPage = () => {
  const [devices, setDevices] = useState([]);

  useEffect(() => {
    fetchDevices();
    const interval = setInterval(fetchDevices, 3000);
    return () => clearInterval(interval);
  }, []);

  const fetchDevices = async () => {
    try {
      const response = await axios.get(`${API}/devices`);
      setDevices(response.data);
    } catch (error) {
      console.error('Error fetching devices:', error);
    }
  };

  const totalProduction = devices
    .filter(d => d.power_consumption < 0)
    .reduce((sum, d) => sum + Math.abs(d.power_consumption), 0);

  const totalConsumption = devices
    .filter(d => d.power_consumption > 0)
    .reduce((sum, d) => sum + d.power_consumption, 0);

  const netPower = totalProduction - totalConsumption;

  return (
    <Layout>
      <div className="p-6 space-y-6" data-testid="devices-page">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2" style={{ fontFamily: 'Chivo, sans-serif' }}>Device Management</h1>
          <p className="text-zinc-400" style={{ fontFamily: 'Manrope, sans-serif' }}>Monitor and control connected devices</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6">
            <h4 className="text-zinc-400 text-sm mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>Total Production</h4>
            <div className="flex items-baseline space-x-2">
              <span className="text-3xl font-bold text-emerald-400" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{totalProduction.toFixed(0)}</span>
              <span className="text-zinc-500 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>W</span>
            </div>
          </div>
          <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6">
            <h4 className="text-zinc-400 text-sm mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>Total Consumption</h4>
            <div className="flex items-baseline space-x-2">
              <span className="text-3xl font-bold text-amber-400" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{totalConsumption.toFixed(0)}</span>
              <span className="text-zinc-500 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>W</span>
            </div>
          </div>
          <div className="bg-zinc-900/50 border border-white/5 rounded-lg p-6">
            <h4 className="text-zinc-400 text-sm mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>Net Power</h4>
            <div className="flex items-baseline space-x-2">
              <span className={`text-3xl font-bold ${netPower >= 0 ? 'text-emerald-400' : 'text-red-400'}`} style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                {netPower >= 0 ? '+' : ''}{netPower.toFixed(0)}
              </span>
              <span className="text-zinc-500 text-sm" style={{ fontFamily: 'Manrope, sans-serif' }}>W</span>
            </div>
          </div>
        </div>

        {/* Device Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {devices.map(device => (
            <DeviceCard key={device.id} device={device} />
          ))}
        </div>
      </div>
    </Layout>
  );
};

export default DevicesPage;