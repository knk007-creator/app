import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { Zap, Loader2 } from 'lucide-react';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const { login, register, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
        toast.success('Login successful!');
      } else {
        await register(email, password);
        toast.success('Account created successfully!');
      }
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full grid lg:grid-cols-2" data-testid="login-page">
      {/* Left Side - Hero Image */}
      <div 
        className="hidden lg:block relative overflow-hidden"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1513013389593-d6aef47d5b5e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzh8MHwxfHNlYXJjaHwxfHxzbWFydCUyMGNpdHklMjBuaWdodCUyMGFlcmlhbHxlbnwwfHx8fDE3Njg0NDMzMjd8MA&ixlib=rb-4.1.0&q=85)',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/80 via-black/50 to-black/80" />
        <div className="relative h-full flex flex-col justify-center px-12">
          <div className="space-y-6">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-lg bg-blue-500/20 backdrop-blur-sm border border-blue-500/30 flex items-center justify-center">
                <Zap className="w-7 h-7 text-blue-400" />
              </div>
              <h1 className="text-4xl font-black text-white" style={{ fontFamily: 'Chivo, sans-serif' }}>
                GridPulse EMS
              </h1>
            </div>
            <p className="text-xl text-zinc-300 max-w-md" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Enterprise-grade energy management system with real-time monitoring and AI-powered analytics.
            </p>
            <div className="flex space-x-8 pt-4">
              <div>
                <div className="text-3xl font-bold text-blue-400" style={{ fontFamily: 'JetBrains Mono, monospace' }}>99.9%</div>
                <div className="text-sm text-zinc-400">Uptime</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-emerald-400" style={{ fontFamily: 'JetBrains Mono, monospace' }}>24/7</div>
                <div className="text-sm text-zinc-400">Monitoring</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-amber-400" style={{ fontFamily: 'JetBrains Mono, monospace' }}>30%</div>
                <div className="text-sm text-zinc-400">Cost Savings</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex items-center justify-center p-8 bg-zinc-950">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center space-x-3 mb-8">
            <div className="w-10 h-10 rounded-lg bg-blue-500/20 backdrop-blur-sm border border-blue-500/30 flex items-center justify-center">
              <Zap className="w-6 h-6 text-blue-400" />
            </div>
            <h1 className="text-3xl font-black text-white" style={{ fontFamily: 'Chivo, sans-serif' }}>
              GridPulse EMS
            </h1>
          </div>

          <div>
            <h2 className="text-3xl font-bold text-white mb-2" style={{ fontFamily: 'Chivo, sans-serif' }}>
              {isLogin ? 'Welcome back' : 'Create account'}
            </h2>
            <p className="text-zinc-400" style={{ fontFamily: 'Manrope, sans-serif' }}>
              {isLogin ? 'Sign in to your account to continue' : 'Sign up to get started with GridPulse'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6" data-testid="login-form">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="email-input"
                className="w-full px-4 py-3 bg-zinc-900/50 border border-zinc-800 rounded-lg text-zinc-100 placeholder:text-zinc-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 focus:outline-none transition-colors"
                placeholder="you@example.com"
                style={{ fontFamily: 'Manrope, sans-serif' }}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                data-testid="password-input"
                className="w-full px-4 py-3 bg-zinc-900/50 border border-zinc-800 rounded-lg text-zinc-100 placeholder:text-zinc-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 focus:outline-none transition-colors"
                placeholder="Enter your password"
                style={{ fontFamily: 'Manrope, sans-serif' }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              data-testid="submit-button"
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              style={{ fontFamily: 'Manrope, sans-serif' }}
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <span>{isLogin ? 'Sign In' : 'Sign Up'}</span>
              )}
            </button>
          </form>

          <div className="text-center">
            <button
              onClick={() => setIsLogin(!isLogin)}
              data-testid="toggle-auth-mode"
              className="text-zinc-400 hover:text-blue-400 transition-colors"
              style={{ fontFamily: 'Manrope, sans-serif' }}
            >
              {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;