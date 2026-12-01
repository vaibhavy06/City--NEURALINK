import { useState, useRef, useEffect } from 'react';
import { useApp } from '../store/AppContext';
import { MessageSquare, Plus, Send, Bot, User, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';

interface Message {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

interface Conversation {
  id: number;
  title: string;
  mode: string;
  message_count: number;
}

const MODES = [
  { id: 'companion', label: 'Companion', icon: '💬' },
  { id: 'city', label: 'City Intel', icon: '🗺️' },
  { id: 'study', label: 'Study', icon: '📚' },
  { id: 'emotional', label: 'Support', icon: '❤️' },
  { id: 'brainstorm', label: 'Brainstorm', icon: '💡' },
  { id: 'research', label: 'Research', icon: '🔬' },
];

export function ChatPage() {
  const { selectedRegion } = useApp();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState('companion');
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      const res = await fetch('/api/v1/conversations');
      const data = await res.json();
      setConversations(data);
    } catch (e) {
      console.error('Failed to load conversations:', e);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMsg: Message = { role: 'user', content: input, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/v1/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          conversation_id: conversationId,
          mode: mode,
        }),
      });
      const data = await res.json();

      setConversationId(data.conversation_id);
      const assistantMsg: Message = {
        role: 'assistant',
        content: data.message,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, assistantMsg]);
      loadConversations();
    } catch (e) {
      const errorMsg: Message = {
        role: 'assistant',
        content: 'I encountered an error. Please try again.',
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const loadConversation = async (convId: number) => {
    try {
      const res = await fetch(`/api/v1/conversations/${convId}`);
      const data = await res.json();
      setConversationId(convId);
      setMessages(data.messages.map((m: any) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        timestamp: m.created_at,
      })));
      setShowHistory(false);
    } catch (e) {
      console.error('Failed to load conversation:', e);
    }
  };

  const newConversation = () => {
    setMessages([]);
    setConversationId(null);
    setInput('');
    setShowHistory(false);
  };

  const deleteConversation = async (convId: number) => {
    try {
      await fetch(`/api/v1/conversations/${convId}`, { method: 'DELETE' });
      loadConversations();
      if (conversationId === convId) {
        newConversation();
      }
    } catch (e) {
      console.error('Failed to delete conversation:', e);
    }
  };

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Sidebar */}
      <div className="w-64 border-r border-spider-border bg-spider-surface flex flex-col">
        <div className="p-3 border-b border-spider-border">
          <button
            onClick={newConversation}
            className="w-full flex items-center gap-2 px-3 py-2 bg-spider-crimson/20 border border-spider-crimson/40 text-spider-crimson text-xs font-mono rounded-sm hover:bg-spider-crimson/30"
          >
            <Plus className="w-3.5 h-3.5" /> New Chat
          </button>
        </div>

        {/* Mode selector */}
        <div className="p-3 border-b border-spider-border">
          <p className="text-[10px] text-spider-text-muted uppercase mb-2">Mode</p>
          <div className="grid grid-cols-2 gap-1">
            {MODES.map(m => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`px-2 py-1.5 text-[10px] font-mono rounded-sm border transition-colors ${
                  mode === m.id
                    ? 'bg-spider-crimson/20 border-spider-crimson/40 text-spider-crimson'
                    : 'bg-spider-bg border-spider-border text-spider-text-dim hover:border-spider-crimson/30'
                }`}
              >
                {m.icon} {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Conversation history */}
        <div className="flex-1 overflow-y-auto p-2">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] text-spider-text-muted uppercase">History</span>
            <button onClick={() => setShowHistory(!showHistory)} className="text-[10px] text-spider-crimson">
              {showHistory ? 'Hide' : 'Show'}
            </button>
          </div>
          {showHistory && conversations.map(conv => (
            <div key={conv.id} className="flex items-center justify-between p-2 hover:bg-spider-surface-2 rounded-sm group">
              <button
                onClick={() => loadConversation(conv.id)}
                className={`flex-1 text-left text-xs truncate ${conversationId === conv.id ? 'text-spider-crimson' : 'text-spider-text-dim'}`}
              >
                {conv.title}
              </button>
              <button
                onClick={() => deleteConversation(conv.id)}
                className="opacity-0 group-hover:opacity-100 text-spider-text-muted hover:text-spider-error transition-opacity"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-spider-border bg-spider-surface">
          <div className="flex items-center gap-3">
            <MessageSquare className="w-5 h-5 text-spider-crimson" />
            <div>
              <h1 className="text-sm font-bold text-spider-text tracking-wider">RNA COMPANION</h1>
              <p className="text-[10px] text-spider-text-muted">Universal AI Assistant</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-spider-text-muted font-mono">{MODES.find(m => m.id === mode)?.label}</span>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <Bot className="w-16 h-16 mx-auto mb-4 text-spider-crimson/30" />
              <h2 className="text-lg font-semibold text-spider-text mb-2">RNA Companion</h2>
              <p className="text-sm text-spider-text-muted max-w-md mx-auto">
                I'm your universal AI companion. I can help with city intelligence, studying, brainstorming, emotional support, or just chat. What would you like to talk about?
              </p>
              <div className="flex flex-wrap justify-center gap-2 mt-6">
                {['What happened in Kanpur today?', 'Help me study DSA', 'Let\'s brainstorm an idea', 'I need to talk about something'].map((q, i) => (
                  <button
                    key={i}
                    onClick={() => setInput(q)}
                    className="px-3 py-1.5 bg-spider-surface-2 border border-spider-border text-spider-text-dim text-xs rounded-sm hover:border-spider-crimson/30 hover:text-spider-text transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-full bg-spider-crimson/20 flex items-center justify-center shrink-0 mt-1">
                    <Bot className="w-4 h-4 text-spider-crimson" />
                  </div>
                )}
                <div className={`max-w-[80%] px-4 py-3 rounded-sm text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-spider-crimson/20 text-spider-text border border-spider-crimson/30'
                    : 'bg-spider-bg text-spider-text-dim border border-spider-border'
                }`}>
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-spider-surface-3 flex items-center justify-center shrink-0 mt-1">
                    <User className="w-4 h-4 text-spider-text-dim" />
                  </div>
                )}
              </motion.div>
            ))
          )}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-spider-crimson/20 flex items-center justify-center">
                <Bot className="w-4 h-4 text-spider-crimson" />
              </div>
              <div className="px-4 py-3 bg-spider-bg border border-spider-border rounded-sm">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-spider-crimson rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-spider-crimson rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <div className="w-2 h-2 bg-spider-crimson rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-4 border-t border-spider-border bg-spider-surface">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={`Message RNA (${MODES.find(m => m.id === mode)?.label})...`}
              className="flex-1 px-4 py-3 bg-spider-bg border border-spider-border rounded-sm text-sm text-spider-text placeholder:text-spider-text-muted focus:outline-none focus:border-spider-crimson/50"
            />
            <button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              className="px-4 py-3 bg-spider-crimson/20 border border-spider-crimson/40 text-spider-crimson rounded-sm hover:bg-spider-crimson/30 transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
