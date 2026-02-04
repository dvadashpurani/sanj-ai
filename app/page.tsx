'use client';

import { useState, useEffect } from 'react';
import { Send, Upload, Volume2, Loader2, Edit2, Trash2, X, Save, Lock, FileText, Mic } from 'lucide-react';

export default function Home() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLogin, setShowLogin] = useState(false);

  // Chat State
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'bot', content: string }[]>([]);
  const [loading, setLoading] = useState(false);

  // FAQ State
  const [faqs, setFaqs] = useState<{ _id: string, question: string, answer: string }[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ question: '', answer: '' });

  // Voice & Language State
  const [language, setLanguage] = useState('en');
  const [isListening, setIsListening] = useState(false);

  // Login Form
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Admin Panel State
  const [adminTab, setAdminTab] = useState<'faqs' | 'analytics'>('faqs');
  const [analyticsData, setAnalyticsData] = useState<any>(null); // Quick 'any' for speed, can define interface later

  useEffect(() => {
    if (adminTab === 'analytics' && isAdmin) {
      fetch('/api/analytics')
        .then(res => res.json())
        .then(data => setAnalyticsData(data))
        .catch(err => console.error(err));
    }
  }, [adminTab, isAdmin]);

  // 1. Check Auth & Load Data
  useEffect(() => {
    checkAuth();
    fetch('/api/faqs')
      .then(res => res.json())
      .then(data => { if (Array.isArray(data)) setFaqs(data); });

    // Initial Greeting
    setMessages([{ role: 'bot', content: 'Hello! I am your AI Assistant. Ask me anything about the knowledge base.' }]);
  }, []);

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      setIsAdmin(data.isLoggedIn);
    } catch (e) {
      console.error("Auth check failed", e);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });

    if (res.ok) {
      setIsAdmin(true);
      setShowLogin(false);
      setUsername('');
      setPassword('');
    } else {
      setLoginError('Invalid credentials');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setIsAdmin(false);
  };

  // TTS
  const speak = (text: string) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language; // Set language for TTS
    window.speechSynthesis.speak(utterance);
  };

  // STT (Voice Input)
  const startListening = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert("Browser does not support voice input. Please use Chrome.");
      return;
    }
    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.lang = language; // Set language for STT
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsListening(true);

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setQuery(transcript);
      setIsListening(false);
      // Optional: Auto-send after voice? Let's let user review first.
      // handleSend(); 
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
    };

    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  // Auto-Speak Effect
  useEffect(() => {
    if (messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.role === 'bot' && lastMsg.content !== "Thinking...") {
        speak(lastMsg.content);
      }
    }
  }, [messages]);

  // Handle Upload
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, category: 'General' | 'FAQ') => {
    if (!e.target.files?.[0]) return;
    const file = e.target.files[0];
    const formData = new FormData();
    formData.append('file', file);
    formData.append('category', category);

    setMessages(prev => [...prev, { role: 'bot', content: `Uploading ${category} file...` }]);

    try {
      const res = await fetch('/api/ingest', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setMessages(prev => [...prev, { role: 'bot', content: `✅ Success! Processed ${data.count} items.` }]);

      if (category === 'FAQ') {
        const f = await fetch('/api/faqs').then(r => r.json());
        if (Array.isArray(f)) setFaqs(f);
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: 'bot', content: `❌ Error: ${(err as Error).message}` }]);
    }
  };

  const handleSend = async () => {
    if (!query.trim()) return;
    const newMsg = { role: 'user' as const, content: query };
    setMessages(prev => [...prev, newMsg]);
    setQuery('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, language }) // Pass language
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'bot', content: data.answer || "I don't know." }]);
      // Auto-speak? Maybe annoying. Let user click.
    } catch (err) {
      setMessages(prev => [...prev, { role: 'bot', content: "Connection Error." }]);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Admin Actions (Edit/Delete)
  const handleDelete = async (id: string) => {
    if (!confirm("Delete this question?")) return;
    await fetch(`/api/questions?id=${id}`, { method: 'DELETE' });
    setFaqs(prev => prev.filter(f => f._id !== id));
  };
  const saveEdit = async () => {
    await fetch('/api/questions', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: editingId, ...editForm })
    });
    setFaqs(prev => prev.map(f => f._id === editingId ? { ...f, ...editForm } : f));
    setEditingId(null);
  };

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 font-sans overflow-hidden">

      {/* Login Modal */}
      {showLogin && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <form onSubmit={handleLogin} className="bg-white p-6 rounded-xl shadow-2xl w-80 space-y-4">
            <h2 className="text-xl font-bold text-gray-800">Admin Login</h2>
            {loginError && <p className="text-red-500 text-sm">{loginError}</p>}
            <input className="w-full border p-2 rounded" placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} />
            <input className="w-full border p-2 rounded" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowLogin(false)} className="text-gray-500 text-sm">Cancel</button>
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Login</button>
            </div>
          </form>
        </div>
      )}

      {/* Left Panel: Chat */}
      <div className="flex-1 flex flex-col border-r border-gray-200 bg-white">
        <header className="p-4 border-b border-gray-100 flex justify-between items-center bg-white">
          <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            AI Assistant
          </h1>
          <div>
            {isAdmin ? (
              <button onClick={handleLogout} className="text-red-500 hover:text-red-700 text-sm font-medium">Logout</button>
            ) : (
              <button onClick={() => setShowLogin(true)} className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-4 py-1.5 rounded-full text-sm font-medium hover:shadow-lg transition-transform hover:scale-105">
                Admin Sign In
              </button>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] p-3 rounded-2xl flex items-start gap-2 ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-gray-100 text-gray-800 rounded-bl-none'}`}>
                <div dangerouslySetInnerHTML={{ __html: msg.content.replace(/\n/g, '<br/>') }} />
                {msg.role === 'bot' && (
                  <button onClick={() => speak(msg.content)} className="mt-1 opacity-50 hover:opacity-100 transition">
                    <Volume2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
          {loading && <div className="p-4 text-gray-400 flex gap-2"><Loader2 className="animate-spin" size={20} /> Thinking...</div>}
        </div>

        <div className="p-4 border-t border-gray-100 bg-white">
          {/* Language Selector */}
          <div className="mb-2 flex justify-end">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="text-xs border border-gray-300 rounded p-1 text-gray-600 focus:outline-none focus:border-blue-500"
            >
              <option value="en">English (default)</option>
              <option value="es">Spanish (Español)</option>
              <option value="fr">French (Français)</option>
              <option value="hi">Hindi (हिन्दी)</option>
              <option value="gu">Gujarati (ગુજરાતી)</option>
              <option value="de">German (Deutsch)</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={startListening} className={`p-3 rounded-xl transition ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'}`}>
              <Mic size={20} />
            </button>
            <input
              className="flex-1 bg-gray-100 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              placeholder="Ask a question..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            />
            <button onClick={handleSend} className="bg-blue-600 text-white p-3 rounded-xl hover:bg-blue-700 transition">
              <Send size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Right Panel: FAQ & Admin */}
      <div className="w-[350px] lg:w-[400px] flex flex-col bg-gray-50 border-l border-gray-200 hidden md:flex">
        <div className="p-4 border-b border-gray-200 bg-white flex justify-between items-center">
          <h2 className="font-semibold text-gray-700">Admin Panel</h2>
          <div className="flex gap-2 text-xs">
            <button onClick={() => setAdminTab('faqs')} className={`px-2 py-1 rounded ${adminTab === 'faqs' ? 'bg-blue-100 text-blue-700' : 'text-gray-500'}`}>FAQs</button>
            <button onClick={() => setAdminTab('analytics')} className={`px-2 py-1 rounded ${adminTab === 'analytics' ? 'bg-blue-100 text-blue-700' : 'text-gray-500'}`}>Analytics</button>
          </div>
        </div>

        {adminTab === 'faqs' ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {faqs.map((faq) => (
              <div key={faq._id} className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow group">
                {editingId === faq._id ? (
                  <div className="space-y-2">
                    <input className="w-full border p-1 rounded text-sm" value={editForm.question} onChange={e => setEditForm({ ...editForm, question: e.target.value })} />
                    <textarea className="w-full border p-1 rounded text-xs h-20" value={editForm.answer} onChange={e => setEditForm({ ...editForm, answer: e.target.value })} />
                    <div className="flex gap-2">
                      <button onClick={saveEdit} className="bg-green-600 text-white px-2 py-1 rounded text-xs flex items-center gap-1"><Save size={12} /> Save</button>
                      <button onClick={() => setEditingId(null)} className="bg-gray-400 text-white px-2 py-1 rounded text-xs flex items-center gap-1"><X size={12} /> Cancel</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between items-start">
                      <h3 className="font-medium text-blue-600 text-sm mb-1">{faq.question}</h3>
                      {isAdmin && (
                        <div className="flex gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => { setEditingId(faq._id); setEditForm({ question: faq.question, answer: faq.answer }); }} className="text-gray-400 hover:text-blue-600"><Edit2 size={12} /></button>
                          <button onClick={() => handleDelete(faq._id)} className="text-gray-400 hover:text-red-600"><Trash2 size={12} /></button>
                        </div>
                      )}
                    </div>
                    <p className="text-gray-500 text-xs line-clamp-3">{faq.answer}</p>
                  </>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {analyticsData ? (
              <>
                <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                  <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2"><div className="w-2 h-2 bg-green-500 rounded-full"></div> Top Questions</h3>
                  <div className="space-y-2">
                    {analyticsData.topQuestions.map((q: any, i: number) => (
                      <div key={i} className="flex justify-between text-xs border-b border-gray-50 pb-1 last:border-0">
                        <span className="text-gray-600 truncate flex-1 mr-2">{q._id}</span>
                        <span className="font-mono bg-gray-100 px-1.5 rounded text-gray-500">{q.count}</span>
                      </div>
                    ))}
                    {analyticsData.topQuestions.length === 0 && <p className="text-xs text-gray-400 italic">No data yet.</p>}
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                  <h3 className="text-sm font-bold text-gray-700 mb-3">Recent Activity</h3>
                  <div className="space-y-3">
                    {analyticsData.history.map((h: any, i: number) => (
                      <div key={i} className="text-xs border-l-2 pl-3 py-1 space-y-0.5 border-blue-100">
                        <div className="flex justify-between text-gray-400 text-[10px]">
                          <span>{h.role.toUpperCase()}</span>
                          <span>{new Date(h.createdAt).toLocaleTimeString()}</span>
                        </div>
                        <p className="text-gray-800">{h.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-40 text-gray-400 text-xs">Loading analytics...</div>
            )}
          </div>
        )}

        {isAdmin ? (
          <div className="p-4 border-t border-gray-200 bg-white space-y-3">
            <h3 className="text-xs font-bold text-gray-400 uppercase">Admin Actions</h3>
            <label className="flex items-center gap-2 justify-center w-full p-2 border-2 border-dashed border-blue-200 rounded-lg cursor-pointer hover:border-blue-500 hover:text-blue-600 text-sm text-gray-500 bg-blue-50 transition-colors">
              <Upload size={16} /> <span>Upload Knowledge</span> <input type="file" accept=".docx" className="hidden" onChange={(e) => handleUpload(e, 'General')} />
            </label>
            <label className="flex items-center gap-2 justify-center w-full p-2 border-2 border-dashed border-green-200 rounded-lg cursor-pointer hover:border-green-500 hover:text-green-600 text-sm text-gray-500 bg-green-50 transition-colors">
              <FileText size={16} /> <span>Upload FAQ</span> <input type="file" accept=".docx" className="hidden" onChange={(e) => handleUpload(e, 'FAQ')} />
            </label>
          </div>
        ) : (
          <div className="p-4 border-t border-gray-200 bg-gray-50 text-center">
            <p className="text-xs text-gray-400 flex items-center justify-center gap-1"><Lock size={12} /> Admin Access Locked</p>
          </div>
        )}
      </div>
    </div>
  );
}
