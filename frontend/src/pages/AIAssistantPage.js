import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { PaperPlaneRight, Robot } from '@phosphor-icons/react';

const API = process.env.REACT_APP_BACKEND_URL;

export default function AIAssistantPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadHistory = async () => {
    try {
      const res = await axios.get(`${API}/api/chat/history`, { withCredentials: true });
      setMessages(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setHistoryLoaded(true);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = { role: 'user', content: input, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await axios.post(`${API}/api/chat`, { message: input }, { withCredentials: true });
      const aiMsg = { role: 'assistant', content: res.data.response, created_at: new Date().toISOString() };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      const errMsg = { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.', created_at: new Date().toISOString() };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  const suggestedPrompts = [
    "What's the best parlay strategy for tonight's NBA games?",
    "Analyze the spread for Chiefs vs Bills",
    "Which MLB underdogs have value today?",
    "Explain bankroll management for parlays"
  ];

  return (
    <div data-testid="ai-assistant-page" className="h-[calc(100vh-120px)] flex flex-col">
      <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight mb-4">AI ASSISTANT</h1>

      {/* Chat Area */}
      <div className="flex-1 bg-[#141414] border border-[#262626] flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 space-y-4" data-testid="chat-messages">
          {messages.length === 0 && historyLoaded && (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <Robot size={48} className="text-[#007AFF] mb-4" weight="duotone" />
              <h3 className="text-xl font-bold uppercase mb-2">BETTING ANALYST AI</h3>
              <p className="text-[#A1A1AA] text-sm max-w-md mb-6">
                Powered by GPT-5.2. Ask about odds, matchups, strategies, or get help building parlays.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-lg w-full">
                {suggestedPrompts.map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => setInput(prompt)}
                    data-testid={`suggested-prompt-${idx}`}
                    className="text-left bg-[#0A0A0A] border border-[#262626] hover:border-[#007AFF] transition-all p-3 text-xs text-[#A1A1AA] hover:text-white"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`} data-testid={`chat-message-${idx}`}>
              <div className={`max-w-[80%] ${
                msg.role === 'user'
                  ? 'bg-[#007AFF] text-white p-3'
                  : 'bg-[#0A0A0A] border border-[#262626] p-3'
              }`}>
                {msg.role === 'assistant' && (
                  <div className="flex items-center gap-2 mb-1">
                    <Robot size={14} className="text-[#00FF66]" weight="bold" />
                    <span className="text-xs text-[#00FF66] font-mono font-bold">ANALYST</span>
                  </div>
                )}
                <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-[#0A0A0A] border border-[#262626] p-3">
                <div className="flex items-center gap-2">
                  <Robot size={14} className="text-[#00FF66]" weight="bold" />
                  <span className="text-xs text-[#00FF66] font-mono font-bold">ANALYST</span>
                </div>
                <p className="text-sm text-[#A1A1AA] terminal-cursor mt-1">Analyzing</p>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={sendMessage} className="border-t border-[#262626] p-4 flex gap-3" data-testid="chat-input-form">
          <input
            data-testid="chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about odds, matchups, or strategies..."
            className="flex-1 bg-[#0A0A0A] border border-[#262626] text-white px-4 py-3 focus:ring-1 focus:ring-[#007AFF] focus:border-[#007AFF] rounded-none transition-all placeholder:text-[#A1A1AA] outline-none text-sm"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            data-testid="chat-send-button"
            className="bg-[#007AFF] text-white px-4 py-3 hover:bg-[#3395FF] transition-colors disabled:opacity-50"
          >
            <PaperPlaneRight size={20} weight="bold" />
          </button>
        </form>
      </div>
    </div>
  );
}
