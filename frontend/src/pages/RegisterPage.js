import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(email, password, name);
      navigate('/dashboard');
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" data-testid="register-page">
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1765301657537-1b0ea5325867?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NTZ8MHwxfHNlYXJjaHwxfHxiYXNrZXRiYWxsJTIwY291cnQlMjBhY3Rpb24lMjBkYXJrfGVufDB8fHx8MTc3NzkyMjExNHww&ixlib=rb-4.1.0&q=85"
          alt="Sports"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/60" />
        <div className="relative z-10 flex flex-col justify-end p-12">
          <h2 className="text-5xl font-black uppercase tracking-tighter text-white">PARLAY PRO</h2>
          <p className="text-[#A1A1AA] mt-2 text-lg">AI-Powered Sports Betting Analytics</p>
        </div>
      </div>
      
      <div className="flex-1 flex items-center justify-center p-8 bg-[#0A0A0A]">
        <div className="w-full max-w-md">
          <h1 className="text-4xl font-black uppercase tracking-tighter mb-2" data-testid="register-heading">CREATE ACCOUNT</h1>
          <p className="text-[#A1A1AA] mb-8">Join the winning side. Start free, upgrade anytime.</p>
          
          {error && (
            <div className="bg-[#FF3B30]/10 border border-[#FF3B30]/30 text-[#FF3B30] px-4 py-3 mb-6 text-sm" data-testid="register-error">
              {error}
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-xs uppercase tracking-[0.2em] font-bold text-[#A1A1AA] block mb-2">Name</label>
              <input
                data-testid="register-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#0A0A0A] border border-[#262626] text-white px-4 py-3 focus:ring-1 focus:ring-[#007AFF] focus:border-[#007AFF] rounded-none transition-all placeholder:text-[#A1A1AA] outline-none"
                placeholder="Your name"
                required
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-[0.2em] font-bold text-[#A1A1AA] block mb-2">Email</label>
              <input
                data-testid="register-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#0A0A0A] border border-[#262626] text-white px-4 py-3 focus:ring-1 focus:ring-[#007AFF] focus:border-[#007AFF] rounded-none transition-all placeholder:text-[#A1A1AA] outline-none"
                placeholder="you@example.com"
                required
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-[0.2em] font-bold text-[#A1A1AA] block mb-2">Password</label>
              <input
                data-testid="register-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#0A0A0A] border border-[#262626] text-white px-4 py-3 focus:ring-1 focus:ring-[#007AFF] focus:border-[#007AFF] rounded-none transition-all placeholder:text-[#A1A1AA] outline-none"
                placeholder="Min 6 characters"
                required
                minLength={6}
              />
            </div>
            <button
              data-testid="register-submit-button"
              type="submit"
              disabled={loading}
              className="w-full bg-[#007AFF] text-white font-bold uppercase tracking-wide hover:bg-[#3395FF] transition-colors rounded-none px-6 py-3 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Account'}
            </button>
          </form>
          
          <p className="text-[#A1A1AA] mt-6 text-center text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-[#007AFF] hover:text-[#3395FF] transition-colors" data-testid="login-link">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
