'use client';

import Image from 'next/image';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Book, 
  Upload, 
  MessageSquare, 
  Settings, 
  LogOut, 
  Search, 
  FileText, 
  CheckCircle, 
  AlertCircle,
  ChevronRight,
  User as UserIcon,
  Database,
  Download,
  Plus,
  Clock,
  BarChart3,
  ListTodo,
  History,
  Trash2,
  Calendar,
  Filter,
  ArrowLeft,
  Loader2,
  X,
  ZoomIn,
  ZoomOut,
  Image as ImageOff,
  Circle
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { GoogleGenAI, Type } from "@google/genai";
import { SHINA_OCR_SYSTEM_INSTRUCTION, SHINAAI_ASSISTANT_INSTRUCTION } from "@/lib/gemini";
import { normalizeText, suggestCorrection, validateGrammar, calculateDiff } from "@/lib/shina-logic.ts";

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const SidebarItem = ({ icon: Icon, label, active, onClick }: any) => (
  <button
    onClick={onClick}
    className={cn(
      "flex items-center gap-3 px-4 py-3 w-full rounded-xl transition-all duration-200",
      active 
        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
        : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
    )}
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </button>
);

const Card = ({ children, className }: any) => (
  <div className={cn("bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm", className)}>
    {children}
  </div>
);

const Badge = ({ children, variant = 'default' }: any) => {
  const variants: any = {
    default: "bg-slate-800 text-slate-400",
    emerald: "bg-emerald-500/10 text-emerald-400",
    amber: "bg-amber-500/10 text-amber-400",
    red: "bg-red-500/10 text-red-400",
    blue: "bg-blue-500/10 text-blue-400",
  };
  return (
    <span className={cn("px-2 py-0.5 rounded text-[10px] uppercase font-bold", variants[variant])}>
      {children}
    </span>
  );
};

const ConfidenceHighlighter = ({ text, words, chars }: { text: string, words?: any[], chars?: any[] }) => {
  if (!words || words.length === 0) return <span dir="rtl">{text}</span>;

  return (
    <div className="flex flex-wrap gap-x-2 gap-y-1" dir="rtl">
      {words.map((word, wIdx) => {
        const color = word.confidence > 0.9 ? 'text-emerald-400' : word.confidence > 0.7 ? 'text-amber-400' : 'text-red-400 underline decoration-wavy';
        return (
          <span key={wIdx} className={cn("cursor-help transition-colors", color)} title={`Confidence: ${Math.round(word.confidence * 100)}%`}>
            {word.text}
          </span>
        );
      })}
    </div>
  );
};

const ProgressBar = ({ progress, status }: any) => (
  <div className="w-full">
    <div className="flex justify-between items-center mb-1">
      <span className="text-[10px] text-slate-500 uppercase font-bold">{status}</span>
      <span className="text-[10px] text-slate-500 font-bold">{Math.round(progress)}%</span>
    </div>
    <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
      <motion.div 
        initial={{ width: 0 }}
        animate={{ width: `${progress}%` }}
        className="h-full bg-emerald-500"
      />
    </div>
  </div>
);

const Modal = ({ isOpen, onClose, title, children }: any) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between p-6 border-b border-slate-800">
            <h3 className="text-xl font-bold text-white">{title}</h3>
            <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
              <X size={20} />
            </button>
          </div>
          <div className="p-6">
            {children}
          </div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

// --- Pages ---

const LoginPage = ({ onLogin }: any) => {
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({ firstName: '', lastName: '', username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
    const body = isRegister 
      ? formData 
      : { zmail: formData.username.includes('#') ? formData.username : `${formData.username}#zmail.com`, password: formData.password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      localStorage.setItem('shina_token', data.token);
      localStorage.setItem('shina_user', JSON.stringify(data.user));
      onLogin(data.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050505] p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white tracking-tighter mb-2">SHINAAI</h1>
          <p className="text-slate-400">Shina Language OCR & Knowledge Platform</p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="First Name"
                  className="bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                  value={formData.firstName}
                  onChange={e => setFormData({...formData, firstName: e.target.value})}
                  required
                />
                <input
                  type="text"
                  placeholder="Last Name"
                  className="bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                  value={formData.lastName}
                  onChange={e => setFormData({...formData, lastName: e.target.value})}
                  required
                />
              </div>
            )}
            <div className="relative">
              <input
                type="text"
                placeholder={isRegister ? "Username" : "Username#zmail.com"}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                value={formData.username}
                onChange={e => setFormData({...formData, username: e.target.value})}
                required
              />
              {isRegister && <span className="absolute right-4 top-2 text-slate-500 text-sm">#zmail.com</span>}
            </div>
            <input
              type="password"
              placeholder="Password"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
              value={formData.password}
              onChange={e => setFormData({...formData, password: e.target.value})}
              required
            />
            {error && <p className="text-red-400 text-sm">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? "Processing..." : (isRegister ? "Create Account" : "Sign In")}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button 
              onClick={() => setIsRegister(!isRegister)}
              className="text-slate-400 hover:text-emerald-400 text-sm"
            >
              {isRegister ? "Already have an account? Sign in" : "Don't have an account? Register"}
            </button>
          </div>
        </Card>
      </motion.div>
    </div>
  );
};

const Dashboard = ({ user }: any) => {
  const [activeTab, setActiveTab] = useState('chat');
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [knowledge, setKnowledge] = useState<any[]>([]);
  const [selectedPage, setSelectedPage] = useState<any>(null);
  const [pageLines, setPageLines] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'medium', dueDate: '' });
  const [uploadFiles, setUploadFiles] = useState<any[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [lineHistory, setLineHistory] = useState<any[]>([]);
  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);
  const [rawDb, setRawDb] = useState<any>(null);

  useEffect(() => {
    if (activeTab === 'db') {
      fetch('/api/export?format=json')
        .then(res => res.json())
        .then(data => setKnowledge(data));
    }
    if (activeTab === 'chat' || activeTab === 'stats') {
      fetch('/api/stats/overview')
        .then(res => res.json())
        .then(data => setStats(data));
    }
    if (activeTab === 'admin') {
      fetch('/api/admin/db')
        .then(res => res.json())
        .then(data => setRawDb(data.tables));
    }
    fetch(`/api/tasks?userId=${user.zmail}`)
      .then(res => res.json())
      .then(data => setTasks(data));
  }, [activeTab, user.zmail]);

  // Debounced Autosave for OCR Review
  useEffect(() => {
    const timer = setTimeout(() => {
      pageLines.forEach(line => {
        if (line.draftText && line.draftText !== line.textCorrected) {
          fetch('/api/ocr/line/history', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lineId: line.id, draftText: line.draftText, userId: user.zmail }),
          });
        }
      });
    }, 2000);
    return () => clearTimeout(timer);
  }, [pageLines, user.zmail]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const message = input.trim();
    if (!message) return;

    const userMsg = { role: 'user', text: message };
    setChatMessages([...chatMessages, userMsg]);
    setInput('');
    setLoading(true);

    try {
      // 1. Get RAG context from backend
      const contextRes = await fetch('/api/chat/context', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });
      const { context } = await contextRes.json();

      // 2. Call Gemini on CLIENT SIDE
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY! });
      const prompt = `
Context from Shina Knowledge Base:
${context || "No specific matches found in the knowledge base."}

User Question: ${message}
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          systemInstruction: SHINAAI_ASSISTANT_INSTRUCTION,
        }
      });

      const aiResponse = response.text || "I'm sorry, I couldn't process that.";
      setChatMessages(prev => [...prev, { role: 'ai', text: aiResponse }]);

      // 3. Save chat to DB
      await fetch('/api/chat/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, response: aiResponse, userId: user.zmail }),
      });

    } catch (err: any) {
      console.error(err);
      setChatMessages(prev => [...prev, { role: 'ai', text: "Error: " + (err.message || "Something went wrong.") }]);
      
      // Handle API Key issues
      if (err.message?.includes('API key not valid') || err.message?.includes('Requested entity was not found')) {
        if (window.aistudio) {
           await window.aistudio.openSelectKey();
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReviewPage = async (pageId: string) => {
    setSelectedPage(pageId);
    setActiveTab('review');
    const res = await fetch(`/api/ocr/correct?pageId=${pageId}`);
    const data = await res.json();
    setPageLines(data.map((l: any) => ({ ...l, draftText: l.textCorrected })));
  };

  const handleUpdateLine = async (lineId: string, text: string, verified: boolean) => {
    const line = pageLines.find(l => l.id === lineId);
    if (!line) return;

    // 1. Normalize text
    const normalized = normalizeText(text);

    // 2. Calculate diffs for discrepancy detection
    const diffs = calculateDiff(line.textOriginal, normalized);

    const res = await fetch('/api/ocr/correct', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-user-id': user.zmail
      },
      body: JSON.stringify({ 
        lineId, 
        textCorrected: normalized, 
        verified,
        diffs 
      }),
    });
    if (res.ok) {
      setPageLines(prev => prev.map(l => l.id === lineId ? { 
        ...l, 
        textCorrected: normalized, 
        draftText: normalized,
        verified,
        diffs
      } : l));
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newTask, userId: user.zmail }),
    });
    if (res.ok) {
      const task = await res.json();
      setTasks([task, ...tasks]);
      setIsTaskModalOpen(false);
      setNewTask({ title: '', description: '', priority: 'medium', dueDate: '' });
    }
  };

  const handleUpdateTaskStatus = async (id: string, status: string) => {
    const res = await fetch('/api/tasks', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setTasks(tasks.map(t => t.id === id ? { ...t, status } : t));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const newUploads = files.map(file => ({
      id: Math.random().toString(36).substring(7),
      name: file.name,
      size: (file.size / 1024 / 1024).toFixed(2) + ' MB',
      progress: 0,
      status: 'uploading',
      pageId: null as string | null
    }));
    
    setUploadFiles(prev => [...prev, ...newUploads]);

    // Process each file in parallel
    files.forEach(async (file, i) => {
      const uploadId = newUploads[i].id;

      try {
        // 1. Create document entry
        const uploadRes = await fetch('/api/upload/documents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            files: [{ name: file.name, size: file.size }],
            userId: user.zmail 
          }),
        });
        const uploadData = await uploadRes.json();
        const docId = uploadData.results[0].id;

        setUploadFiles(prev => prev.map(u => u.id === uploadId ? { ...u, progress: 20, status: 'processing' } : u));

        // 2. Read file as base64
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve) => {
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
        const base64Image = await base64Promise;
        const base64Data = base64Image.split(',')[1];
        const mimeTypeMatch = base64Image.match(/^data:(image\/[a-zA-Z+]+);base64,/);
        const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : 'image/jpeg';

        setUploadFiles(prev => prev.map(u => u.id === uploadId ? { ...u, progress: 40 } : u));

        // 3. Call Gemini OCR on CLIENT SIDE
        const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY! });
        const response = await ai.models.generateContent({
          model: "gemini-3.1-pro-preview",
          contents: [
            {
              parts: [
                { text: SHINA_OCR_SYSTEM_INSTRUCTION },
                {
                  inlineData: {
                    mimeType: mimeType,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          config: {
            temperature: 0,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                lines: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING },
                      language: { type: Type.STRING, enum: ["shina", "urdu", "mixed"] },
                      confidence_line: { type: Type.NUMBER },
                      words: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            text: { type: Type.STRING },
                            confidence: { type: Type.NUMBER },
                            characters: {
                              type: Type.ARRAY,
                              items: {
                                type: Type.OBJECT,
                                properties: {
                                  char: { type: Type.STRING },
                                  confidence: { type: Type.NUMBER }
                                },
                                required: ["char", "confidence"]
                              }
                            }
                          },
                          required: ["text", "confidence", "characters"]
                        }
                      }
                    },
                    required: ["text", "language", "confidence_line", "words"]
                  }
                }
              },
              required: ["lines"]
            }
          }
        });

        if (!response.text) throw new Error('OCR failed: No text generated');
        const result = JSON.parse(response.text);

        setUploadFiles(prev => prev.map(u => u.id === uploadId ? { ...u, progress: 80 } : u));

        // 4. Save results to DB
        const saveRes = await fetch('/api/ocr/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            result,
            documentId: docId,
            pageNumber: 1
          }),
        });

        const saveData = await saveRes.json();
        if (!saveRes.ok) throw new Error(saveData.error || 'Failed to save results');
        
        setUploadFiles(prev => prev.map(u => u.id === uploadId ? { 
          ...u, 
          progress: 100, 
          status: 'done',
          pageId: saveData.pageId
        } : u));

      } catch (err: any) {
        console.error('Processing failed for', file.name, err);
        setUploadFiles(prev => prev.map(u => u.id === uploadId ? { ...u, status: 'error' } : u));
        
        // Handle API Key issues
        if (err.message?.includes('API key not valid') || err.message?.includes('Requested entity was not found')) {
          if (window.aistudio) {
             await window.aistudio.openSelectKey();
          }
        }
      }
    });
  };

  const fetchHistory = async (lineId: string) => {
    setSelectedLineId(lineId);
    setIsHistoryOpen(true);
    const res = await fetch(`/api/ocr/line/history?lineId=${lineId}`);
    const data = await res.json();
    setLineHistory(data);
  };

  const handleRevert = async (text: string) => {
    if (selectedLineId) {
      await handleUpdateLine(selectedLineId, text, false);
      setIsHistoryOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-slate-200 flex">
      {/* Sidebar */}
      <div className="w-64 border-r border-slate-800 p-6 flex flex-col gap-8">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tighter mb-1">SHINAAI</h2>
          <p className="text-xs text-slate-500 uppercase tracking-widest">Knowledge Engine</p>
        </div>

        <nav className="flex-1 flex flex-col gap-2">
          <SidebarItem icon={MessageSquare} label="AI Assistant" active={activeTab === 'chat'} onClick={() => setActiveTab('chat')} />
          <SidebarItem icon={BarChart3} label="Statistics" active={activeTab === 'stats'} onClick={() => setActiveTab('stats')} />
          <SidebarItem icon={Book} label="Library" active={activeTab === 'library'} onClick={() => setActiveTab('library')} />
          <SidebarItem icon={Upload} label="OCR Upload" active={activeTab === 'upload'} onClick={() => setActiveTab('upload')} />
          <SidebarItem icon={Database} label="Knowledge DB" active={activeTab === 'db'} onClick={() => setActiveTab('db')} />
          <SidebarItem icon={ListTodo} label="Tasks" active={activeTab === 'tasks'} onClick={() => setActiveTab('tasks')} />
          <SidebarItem icon={Settings} label="Admin Panel" active={activeTab === 'admin'} onClick={() => setActiveTab('admin')} />
        </nav>

        <div className="pt-6 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
              <UserIcon size={20} />
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-white truncate">{user.firstName} {user.lastName}</p>
              <p className="text-xs text-slate-500 truncate">{user.zmail}</p>
            </div>
          </div>
          <button 
            onClick={() => { localStorage.clear(); window.location.reload(); }}
            className="flex items-center gap-3 px-4 py-2 w-full text-slate-500 hover:text-red-400 transition-colors"
          >
            <LogOut size={18} />
            <span className="text-sm font-medium">Logout</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-16 border-b border-slate-800 flex items-center justify-between px-8 bg-slate-950/50 backdrop-blur-md">
          <h3 className="font-bold text-lg text-white">
            {activeTab === 'chat' && "SHINAAI Assistant"}
            {activeTab === 'stats' && "Extraction Analytics"}
            {activeTab === 'library' && "Document Library"}
            {activeTab === 'upload' && "OCR Extraction"}
            {activeTab === 'db' && "Knowledge Explorer"}
            {activeTab === 'tasks' && "Task Management"}
            {activeTab === 'admin' && "Administration"}
            {activeTab === 'review' && "OCR Review Editor"}
          </h3>
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input 
                type="text" 
                placeholder="Search knowledge..." 
                className="bg-slate-900 border border-slate-800 rounded-full pl-10 pr-4 py-1.5 text-sm focus:outline-none focus:border-emerald-500 w-64"
              />
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            {activeTab === 'chat' && (
              <motion.div 
                key="chat"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8 h-full"
              >
                <div className="lg:col-span-2 flex flex-col h-full">
                  <div className="flex-1 space-y-6 mb-8 overflow-y-auto pr-2">
                    {chatMessages.length === 0 && (
                      <div className="h-full flex flex-col items-center justify-center text-center opacity-50">
                        <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mb-4">
                          <MessageSquare size={32} />
                        </div>
                        <h4 className="text-xl font-bold mb-2">Welcome to SHINAAI</h4>
                        <p className="max-w-xs">Ask me anything about Shina grammar, vocabulary, or literature.</p>
                      </div>
                    )}
                    {chatMessages.map((msg, i) => (
                      <div key={i} className={cn("flex", msg.role === 'user' ? "justify-end" : "justify-start")}>
                        <div className={cn(
                          "max-w-[80%] p-4 rounded-2xl",
                          msg.role === 'user' 
                            ? "bg-emerald-600 text-white rounded-tr-none" 
                            : "bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none"
                        )}>
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        </div>
                      </div>
                    ))}
                    {loading && (
                      <div className="flex justify-start">
                        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl rounded-tl-none">
                          <Loader2 className="animate-spin text-emerald-500" size={20} />
                        </div>
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleSendMessage} className="relative mt-auto">
                    <input 
                      type="text" 
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      placeholder="Type your question in Shina or Urdu..."
                      className="w-full bg-slate-900 border border-slate-800 rounded-2xl px-6 py-4 pr-16 text-white focus:outline-none focus:border-emerald-500 shadow-2xl"
                    />
                    <button 
                      type="submit"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white hover:bg-emerald-500 transition-colors"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </form>
                </div>

                <div className="space-y-6">
                  <Card>
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-bold text-white flex items-center gap-2">
                        <ListTodo size={18} className="text-emerald-500" /> My Tasks
                      </h4>
                      <button onClick={() => setIsTaskModalOpen(true)} className="text-emerald-400 hover:text-emerald-300">
                        <Plus size={18} />
                      </button>
                    </div>
                    <div className="space-y-3">
                      {tasks.slice(0, 4).map(task => (
                        <div key={task.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-sm font-bold text-white truncate">{task.title}</p>
                            <Badge variant={task.priority === 'high' ? 'red' : task.priority === 'medium' ? 'amber' : 'default'}>
                              {task.priority}
                            </Badge>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-slate-500 flex items-center gap-1">
                              <Calendar size={10} /> {task.dueDate || 'No date'}
                            </span>
                            <select 
                              value={task.status}
                              onChange={(e) => handleUpdateTaskStatus(task.id, e.target.value)}
                              className="bg-transparent text-[10px] text-emerald-400 font-bold uppercase focus:outline-none"
                            >
                              <option value="todo">Todo</option>
                              <option value="in_progress">Doing</option>
                              <option value="done">Done</option>
                            </select>
                          </div>
                        </div>
                      ))}
                      {tasks.length === 0 && <p className="text-xs text-slate-500 italic text-center py-4">No tasks yet.</p>}
                    </div>
                  </Card>

                  <Card>
                    <h4 className="font-bold text-white mb-4 flex items-center gap-2">
                      <BarChart3 size={18} className="text-emerald-500" /> Quick Stats
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Accuracy</p>
                        <p className="text-xl font-bold text-emerald-400">{stats?.accuracy_rate?.toFixed(1)}%</p>
                      </div>
                      <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Confidence</p>
                        <p className="text-xl font-bold text-blue-400">{Math.round((stats?.avg_confidence || 0) * 100)}%</p>
                      </div>
                    </div>
                  </Card>
                </div>
              </motion.div>
            )}

            {activeTab === 'stats' && (
              <motion.div 
                key="stats"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-6xl mx-auto space-y-8"
              >
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <Card className="flex flex-col items-center text-center">
                    <FileText className="text-emerald-500 mb-2" size={32} />
                    <p className="text-3xl font-bold text-white">{stats?.total_documents}</p>
                    <p className="text-xs text-slate-500 uppercase font-bold">Documents</p>
                  </Card>
                  <Card className="flex flex-col items-center text-center">
                    <Book className="text-blue-500 mb-2" size={32} />
                    <p className="text-3xl font-bold text-white">{stats?.total_pages}</p>
                    <p className="text-xs text-slate-500 uppercase font-bold">Pages</p>
                  </Card>
                  <Card className="flex flex-col items-center text-center">
                    <Database className="text-amber-500 mb-2" size={32} />
                    <p className="text-3xl font-bold text-white">{stats?.total_lines}</p>
                    <p className="text-xs text-slate-500 uppercase font-bold">Lines</p>
                  </Card>
                  <Card className="flex flex-col items-center text-center">
                    <CheckCircle className="text-emerald-400 mb-2" size={32} />
                    <p className="text-3xl font-bold text-white">{stats?.verified_lines}</p>
                    <p className="text-xs text-slate-500 uppercase font-bold">Verified</p>
                  </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <Card>
                    <h4 className="font-bold text-white mb-6">Extraction Over Time</h4>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={stats?.charts?.extractionOverTime}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="date" stroke="#64748b" fontSize={10} />
                          <YAxis stroke="#64748b" fontSize={10} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b' }}
                            itemStyle={{ color: '#10b981' }}
                          />
                          <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981' }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                  <Card>
                    <h4 className="font-bold text-white mb-6">Language Distribution</h4>
                    <div className="h-64 flex items-center justify-center">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={stats?.charts?.languageDistribution}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="count"
                            nameKey="lang"
                          >
                            <Cell fill="#10b981" />
                            <Cell fill="#3b82f6" />
                            <Cell fill="#f59e0b" />
                          </Pie>
                          <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </div>
              </motion.div>
            )}

            {activeTab === 'upload' && (
              <motion.div 
                key="upload"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-4xl mx-auto"
              >
                <Card className="mb-8 p-0 overflow-hidden">
                  <div className="p-12 text-center border-b border-slate-800 relative">
                    <input 
                      type="file" 
                      multiple 
                      onChange={handleFileUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <Upload className="mx-auto mb-4 text-emerald-500" size={48} />
                    <h4 className="text-xl font-bold text-white mb-2">Drag & Drop Shina Books</h4>
                    <p className="text-slate-500 mb-6">Support multiple PDF, JPG, PNG files</p>
                    <button className="bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3 rounded-xl font-bold transition-colors">
                      Select Files
                    </button>
                  </div>
                  {uploadFiles.length > 0 && (
                    <div className="p-6 space-y-4 bg-slate-950/50">
                      {uploadFiles.map(file => (
                        <div key={file.id} className="flex items-center gap-4 p-3 bg-slate-900 border border-slate-800 rounded-xl">
                          <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center text-slate-500">
                            <FileText size={20} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center mb-1">
                              <p className="text-sm font-bold text-white truncate">{file.name}</p>
                              <span className="text-[10px] text-slate-500">{file.size}</span>
                            </div>
                            <ProgressBar progress={file.progress} status={file.status} />
                          </div>
                          {file.status === 'done' && (
                            <div className="flex items-center gap-2">
                              <button 
                                onClick={() => handleReviewPage(file.pageId)}
                                className="text-emerald-400 text-xs font-bold hover:underline"
                              >
                                Review
                              </button>
                              <CheckCircle className="text-emerald-500" size={20} />
                            </div>
                          )}
                          {file.status === 'error' && (
                            <div className="flex items-center gap-2 text-red-500" title="Click to see error">
                              <AlertCircle size={20} />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </motion.div>
            )}

            {activeTab === 'review' && (
              <motion.div 
                key="review"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8"
              >
                <div className="space-y-4 sticky top-8 h-fit">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-white flex items-center gap-2">
                      <ImageOff size={18} className="text-emerald-500" />
                      Visual Verification
                    </h4>
                    <div className="flex gap-2">
                      <button className="p-2 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 transition-colors">
                        <ZoomIn size={16} />
                      </button>
                      <button className="p-2 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 transition-colors">
                        <ZoomOut size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="aspect-[3/4] bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden relative group">
                    <Image 
                      src="https://picsum.photos/800/1200" 
                      alt="Page segment" 
                      fill
                      className="object-contain opacity-80 group-hover:opacity-100 transition-opacity"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 pointer-events-none border-2 border-emerald-500/30 m-8 rounded-lg shadow-[0_0_0_9999px_rgba(0,0,0,0.4)]" />
                  </div>
                  <Card className="p-4 bg-emerald-500/5 border-emerald-500/20">
                    <p className="text-xs text-emerald-400 font-bold uppercase mb-1">Linguistic Tip</p>
                    <p className="text-xs text-slate-400">Shina verbs often end in <span className="text-white font-mono">"نوٗ"</span> (noo) or <span className="text-white font-mono">"نی"</span> (nee). Check for missing diacritics on these endings.</p>
                  </Card>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-white">OCR Correction Editor</h4>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 text-xs text-slate-500 cursor-pointer">
                        <input type="checkbox" className="rounded border-slate-800 bg-slate-950 text-emerald-600" />
                        Show low-confidence only
                      </label>
                      <button 
                        onClick={() => setActiveTab('library')}
                        className="text-xs text-slate-500 hover:text-white"
                      >
                        Back to Library
                      </button>
                    </div>
                  </div>
                  
                  <div className="space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto pr-2 custom-scrollbar">
                    {pageLines.map((line) => (
                      <Card key={line.id} className={cn("p-4 transition-all", line.confidence < 0.7 ? "border-red-500/30 bg-red-500/5" : "hover:border-slate-700")}>
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex gap-2 items-center">
                            <Badge variant={line.language === 'shina' ? 'emerald' : 'default'}>
                              {line.language}
                            </Badge>
                            <span className={cn("text-[10px] font-bold uppercase", line.confidence > 0.9 ? "text-emerald-500" : line.confidence > 0.7 ? "text-amber-500" : "text-red-500")}>
                              {Math.round(line.confidence * 100)}% Confidence
                            </span>
                          </div>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => fetchHistory(line.id)}
                              className="text-slate-500 hover:text-white transition-colors"
                              title="View History"
                            >
                              <History size={14} />
                            </button>
                            {line.verified ? (
                              <CheckCircle size={16} className="text-emerald-500" />
                            ) : (
                              <button 
                                onClick={() => handleUpdateLine(line.id, line.draftText || line.textCorrected, true)}
                                className="text-slate-500 hover:text-emerald-500 transition-colors"
                                title="Verify Line"
                              >
                                <Circle size={16} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                            <p className="text-xs text-slate-500 mb-1 uppercase font-bold tracking-widest">Raw OCR Output</p>
                            <ConfidenceHighlighter text={line.textOriginal} words={line.confidence_words} />
                          </div>

                          <div className="relative">
                            <textarea 
                              dir="rtl"
                              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-4 py-3 text-white text-xl font-medium focus:outline-none focus:border-emerald-500 transition-all resize-none"
                              value={line.draftText || line.textCorrected}
                              onChange={(e) => handleUpdateLine(line.id, e.target.value, false)}
                              rows={2}
                            />
                            {line.draftText && line.draftText !== line.textCorrected && (
                              <div className="absolute top-2 left-2">
                                <span className="flex h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                              </div>
                            )}
                          </div>

                          {/* Grammar & Lexicon Suggestions */}
                          {(() => {
                            const validation = validateGrammar(line.draftText || line.textCorrected);
                            if (!validation.isValid) {
                              return (
                                <div className="flex items-center gap-2 p-2 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                                  <AlertCircle size={14} className="text-amber-500" />
                                  <p className="text-[10px] text-amber-400">
                                    Grammar Alert: Did you mean <button onClick={() => handleUpdateLine(line.id, validation.suggestion!, false)} className="font-bold underline">{validation.suggestion}</button>?
                                  </p>
                                </div>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'db' && (
              <motion.div 
                key="db"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-6xl mx-auto"
              >
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h4 className="text-2xl font-bold text-white mb-1">Knowledge Explorer</h4>
                    <p className="text-slate-500">Browse and manage verified Shina linguistic data.</p>
                  </div>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => setActiveTab('admin')}
                      className="flex items-center gap-2 bg-emerald-600/10 border border-emerald-500/20 px-4 py-2 rounded-lg text-sm text-emerald-400 hover:bg-emerald-600/20 transition-colors"
                    >
                      <Database size={16} /> View Raw Database
                    </button>
                    <button 
                      onClick={() => window.open('/api/export?format=csv')}
                      className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-4 py-2 rounded-lg text-sm hover:bg-slate-800 transition-colors"
                    >
                      <Download size={16} /> Export CSV
                    </button>
                    <button 
                      onClick={() => window.open('/api/export?format=json')}
                      className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-4 py-2 rounded-lg text-sm hover:bg-slate-800 transition-colors"
                    >
                      <Download size={16} /> Export JSON
                    </button>
                  </div>
                </div>

                <Card className="overflow-hidden p-0">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-950 border-b border-slate-800">
                        <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-slate-500">Text (Corrected)</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-slate-500">Language</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-slate-500">Confidence</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-slate-500">Status</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-slate-500">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {knowledge.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-6 py-12 text-center text-slate-500 italic">No verified data in the knowledge base yet.</td>
                        </tr>
                      )}
                      {knowledge.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="px-6 py-4 font-medium text-white" dir="rtl">{item.textCorrected}</td>
                          <td className="px-6 py-4">
                            <span className="bg-slate-800 text-slate-400 px-2 py-1 rounded text-[10px] uppercase font-bold">
                              {item.language}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-400">{Math.round(item.confidence * 100)}%</td>
                          <td className="px-6 py-4">
                            {item.verified ? (
                              <span className="text-emerald-400 flex items-center gap-1 text-xs font-bold">
                                <CheckCircle size={14} /> Verified
                              </span>
                            ) : (
                              <span className="text-amber-400 flex items-center gap-1 text-xs font-bold">
                                <AlertCircle size={14} /> Pending
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <button className="text-slate-500 hover:text-white transition-colors">
                              <Settings size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
              </motion.div>
            )}

            {activeTab === 'library' && (
              <motion.div 
                key="library"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-6"
              >
                {[1, 2, 3, 4, 5].map(i => (
                  <Card key={i} className="group hover:border-emerald-500/30 transition-all cursor-pointer">
                    <div className="aspect-[3/4] bg-slate-950 rounded-lg mb-4 flex items-center justify-center overflow-hidden relative">
                      <Book size={48} className="text-slate-800 group-hover:scale-110 transition-transform" />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 to-transparent opacity-60" />
                    </div>
                    <h4 className="font-bold text-white mb-1">Shina Grammar Vol {i}</h4>
                    <p className="text-xs text-slate-500 mb-4">By Dr. Muhammad Shafi</p>
                    <div className="flex items-center justify-between text-xs">
                      <span className="bg-emerald-500/10 text-emerald-400 px-2 py-1 rounded">Verified</span>
                      <span className="text-slate-500">128 Pages</span>
                    </div>
                  </Card>
                ))}
                <button className="border-2 border-dashed border-slate-800 rounded-2xl flex flex-col items-center justify-center gap-3 text-slate-500 hover:border-emerald-500/50 hover:text-emerald-400 transition-all min-h-[300px]">
                  <Plus size={32} />
                  <span className="font-bold">Add New Book</span>
                </button>
              </motion.div>
            )}
            {activeTab === 'tasks' && (
              <motion.div 
                key="tasks"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-6xl mx-auto"
              >
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h4 className="text-2xl font-bold text-white mb-1">Task Management</h4>
                    <p className="text-slate-500">Track and manage your extraction and correction tasks.</p>
                  </div>
                  <button 
                    onClick={() => setIsTaskModalOpen(true)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-colors"
                  >
                    <Plus size={20} /> New Task
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {['todo', 'in_progress', 'done'].map(status => (
                    <div key={status} className="space-y-4">
                      <div className="flex items-center justify-between px-2">
                        <h5 className="text-xs font-bold uppercase tracking-widest text-slate-500">
                          {status.replace('_', ' ')} ({tasks.filter(t => t.status === status).length})
                        </h5>
                      </div>
                      <div className="space-y-4">
                        {tasks.filter(t => t.status === status).map(task => (
                          <Card key={task.id} className="p-4 hover:border-emerald-500/30 transition-all">
                            <div className="flex items-center justify-between mb-2">
                              <Badge variant={task.priority === 'high' ? 'red' : task.priority === 'medium' ? 'amber' : 'default'}>
                                {task.priority}
                              </Badge>
                              <span className="text-[10px] text-slate-500">{task.dueDate}</span>
                            </div>
                            <h6 className="font-bold text-white mb-1">{task.title}</h6>
                            <p className="text-xs text-slate-500 mb-4 line-clamp-2">{task.description}</p>
                            <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                              <div className="flex gap-2">
                                <button className="text-slate-500 hover:text-white"><Settings size={14} /></button>
                                <button className="text-slate-500 hover:text-red-400"><Trash2 size={14} /></button>
                              </div>
                              <select 
                                value={task.status}
                                onChange={(e) => handleUpdateTaskStatus(task.id, e.target.value)}
                                className="bg-transparent text-[10px] text-emerald-400 font-bold uppercase focus:outline-none"
                              >
                                <option value="todo">Todo</option>
                                <option value="in_progress">Doing</option>
                                <option value="done">Done</option>
                              </select>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
            {activeTab === 'admin' && (
              <motion.div 
                key="admin"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-6xl mx-auto"
              >
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h4 className="text-2xl font-bold text-white mb-1">Administration</h4>
                    <p className="text-slate-500">System health and raw database explorer.</p>
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <Card className="p-6">
                      <p className="text-xs font-bold text-slate-500 uppercase mb-2">Total Tables</p>
                      <p className="text-3xl font-bold text-white">{rawDb ? Object.keys(rawDb).length : 0}</p>
                    </Card>
                    <Card className="p-6">
                      <p className="text-xs font-bold text-slate-500 uppercase mb-2">Storage Path</p>
                      <p className="text-sm font-mono text-emerald-400">/data/*.json</p>
                    </Card>
                  </div>

                  <div className="space-y-4">
                    <h5 className="text-lg font-bold text-white">Raw Database Tables</h5>
                    {rawDb && Object.entries(rawDb).map(([tableName, data]: [string, any]) => (
                      <Card key={tableName} className="overflow-hidden p-0">
                        <div className="bg-slate-950 px-6 py-3 border-b border-slate-800 flex justify-between items-center">
                          <h6 className="font-bold text-white flex items-center gap-2">
                            <Database size={16} className="text-emerald-500" />
                            {tableName}.json
                          </h6>
                          <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded uppercase font-bold">
                            {Array.isArray(data) ? `${data.length} records` : 'Object'}
                          </span>
                        </div>
                        <div className="p-4 max-h-[400px] overflow-auto bg-black/20">
                          <pre className="text-[10px] font-mono text-slate-400 whitespace-pre-wrap">
                            {JSON.stringify(data, null, 2)}
                          </pre>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Modals */}
        <Modal isOpen={isTaskModalOpen} onClose={() => setIsTaskModalOpen(false)} title="Create New Task">
          <form onSubmit={handleCreateTask} className="space-y-4">
            <input 
              type="text" 
              placeholder="Task Title"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
              value={newTask.title}
              onChange={e => setNewTask({...newTask, title: e.target.value})}
              required
            />
            <textarea 
              placeholder="Description"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
              value={newTask.description}
              onChange={e => setNewTask({...newTask, description: e.target.value})}
              rows={3}
            />
            <div className="grid grid-cols-2 gap-4">
              <select 
                className="bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                value={newTask.priority}
                onChange={e => setNewTask({...newTask, priority: e.target.value})}
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
              </select>
              <input 
                type="date" 
                className="bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                value={newTask.dueDate}
                onChange={e => setNewTask({...newTask, dueDate: e.target.value})}
              />
            </div>
            <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition-colors">
              Create Task
            </button>
          </form>
        </Modal>

        <Modal isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} title="Correction History">
          <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2">
            {lineHistory.length === 0 && <p className="text-slate-500 italic text-center py-8">No history for this line.</p>}
            {lineHistory.map((entry, i) => (
              <div key={entry.id} className="relative pl-6 border-l border-slate-800 pb-6 last:pb-0">
                <div className="absolute left-[-5px] top-0 w-2.5 h-2.5 bg-emerald-500 rounded-full" />
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] text-slate-500 font-bold uppercase">{new Date(entry.editedAt).toLocaleString()}</span>
                  <span className="text-[10px] text-emerald-400 font-bold uppercase">By {entry.editedBy}</span>
                </div>
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg">
                  <p className="text-sm text-white mb-2" dir="rtl">{entry.newText}</p>
                  <button 
                    onClick={() => handleRevert(entry.newText)}
                    className="text-[10px] text-slate-500 hover:text-emerald-400 font-bold uppercase flex items-center gap-1"
                  >
                    <ArrowLeft size={10} /> Revert to this version
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Modal>
      </main>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('shina_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      setTimeout(() => {
        setUser(parsed);
        setLoading(false);
      }, 0);
    } else {
      setTimeout(() => {
        setLoading(false);
      }, 0);
    }
  }, []);

  if (loading) return null;

  return (
    <>
      {!user ? (
        <LoginPage onLogin={setUser} />
      ) : (
        <Dashboard user={user} />
      )}
    </>
  );
}
