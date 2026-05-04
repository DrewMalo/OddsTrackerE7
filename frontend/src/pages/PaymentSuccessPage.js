import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Check } from '@phosphor-icons/react';

const API = process.env.REACT_APP_BACKEND_URL;

export default function PaymentSuccessPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { checkAuth } = useAuth();
  const [status, setStatus] = useState('checking');
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    if (sessionId) {
      pollStatus(0);
    }
  }, [sessionId]);

  const pollStatus = async (attempt) => {
    if (attempt >= 5) {
      setStatus('timeout');
      return;
    }
    try {
      const res = await axios.get(`${API}/api/checkout/status/${sessionId}`, { withCredentials: true });
      if (res.data.payment_status === 'paid') {
        setStatus('success');
        await checkAuth(); // Refresh user data
      } else if (res.data.status === 'expired') {
        setStatus('expired');
      } else {
        setTimeout(() => pollStatus(attempt + 1), 2000);
      }
    } catch {
      setTimeout(() => pollStatus(attempt + 1), 2000);
    }
  };

  return (
    <div data-testid="payment-success-page" className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center">
        {status === 'checking' && (
          <>
            <div className="w-12 h-12 border-2 border-[#007AFF] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-lg font-bold">Verifying payment...</p>
          </>
        )}
        {status === 'success' && (
          <>
            <div className="w-16 h-16 bg-[#00FF66]/20 border-2 border-[#00FF66] rounded-full flex items-center justify-center mx-auto mb-4">
              <Check size={32} className="text-[#00FF66]" weight="bold" />
            </div>
            <h2 className="text-2xl font-black uppercase mb-2">PAYMENT SUCCESSFUL</h2>
            <p className="text-[#A1A1AA] mb-6">Your subscription has been upgraded!</p>
            <button
              onClick={() => navigate('/dashboard')}
              data-testid="go-to-dashboard"
              className="bg-[#007AFF] text-white font-bold uppercase tracking-wide hover:bg-[#3395FF] transition-colors px-8 py-3"
            >
              Go to Dashboard
            </button>
          </>
        )}
        {(status === 'timeout' || status === 'expired') && (
          <>
            <h2 className="text-2xl font-black uppercase mb-2">PAYMENT STATUS</h2>
            <p className="text-[#A1A1AA] mb-6">Unable to confirm payment. If you were charged, it will reflect shortly.</p>
            <button onClick={() => navigate('/dashboard')} className="bg-[#007AFF] text-white font-bold uppercase px-8 py-3">
              Go to Dashboard
            </button>
          </>
        )}
      </div>
    </div>
  );
}
