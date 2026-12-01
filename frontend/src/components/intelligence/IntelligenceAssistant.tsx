import { useState, useRef, useEffect } from 'react';
import { useApp } from '../../store/AppContext';
import { askAssistant } from '../../services/api';
import type { AssistantResponse } from '../../types';
import { Bot, Send, User, ExternalLink, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  sources?: AssistantResponse['sources'];
  isAiGenerated?: boolean;
  fallbackUsed?: boolean;
  timestamp: Date;
}

const suggestedQueries = [
  'What happened in Kanpur today?',
  'Summarize verified public safety reports',
  'What cyber advisories were published recently?',
  'What fraud warnings have been published?',
  'Summarize the current regional situation',
];

export function IntelligenceAssistant() {
  const { selectedRegion } = useApp();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (query?: string) => {
    const q = query || input.trim();
    if (!q || loading) return;

    setInput('');
    setLoading(true);

    const userMsg: Message = { role: 'user', content: q, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);

    try {
      const response = await askAssistant(q, selectedRegion);
      const assistantMsg: Message = {
        role: 'assistant',
        content: response.answer,
        sources: response.sources,
        isAiGenerated: response.is_ai_generated,
        fallbackUsed: response.fallback_used,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (e) {
      const errorMsg: Message = {
        role: 'assistant',
        content: 'Sorry, I encountered an error processing your query. Please try again.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="panel rounded-sm border border-spider-border overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-spider-border bg-spider-surface-2/50">
        <Bot className="w-4 h-4 text-spider-crimson" />
        <span className="text-xs font-mono font-semibold text-spider-text uppercase tracking-wider">Intelligence Assistant</span>
        <Sparkles className="w-3 h-3 text-spider-orange ml-auto" />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-[200px] max-h-[400px]">
        {messages.length === 0 ? (
          <div className="space-y-3">
            <p className="text-xs text-spider-text-muted text-center py-2">
              Ask me about incidents, cyber threats, or regional intelligence.
            </p>
            <div className="space-y-1.5">
              {suggestedQueries.map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(q)}
                  className="w-full text-left px-3 py-2 text-xs text-spider-text-dim bg-spider-bg border border-spider-border rounded-sm hover:border-spider-crimson/30 hover:text-spider-text transition-colors"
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
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-6 h-6 rounded-sm bg-spider-crimson/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-3.5 h-3.5 text-spider-crimson" />
                </div>
              )}
              <div className={`max-w-[85%] ${msg.role === 'user' ? 'order-first' : ''}`}>
                <div className={`px-3 py-2 rounded-sm text-xs leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-spider-crimson/20 text-spider-text border border-spider-crimson/30'
                    : 'bg-spider-bg text-spider-text-dim border border-spider-border'
                }`}>
                  {msg.content}
                </div>
                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <p className="text-[9px] text-spider-text-muted uppercase">Sources:</p>
                    {msg.sources.slice(0, 3).map((src, j) => (
                      <div key={j} className="flex items-center gap-1 text-[10px] text-spider-text-muted">
                        <ExternalLink className="w-2.5 h-2.5" />
                        <span>{src.source}</span>
                        {src.url && (
                          <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-spider-info hover:underline">
                            link
                          </a>
                        )}
                        {src.is_simulated && <span className="simulated-badge ml-1">SIM</span>}
                      </div>
                    ))}
                  </div>
                )}
                {msg.isAiGenerated && (
                  <p className="text-[9px] text-spider-success mt-1">AI-generated response</p>
                )}
                {msg.fallbackUsed && (
                  <p className="text-[9px] text-spider-warning mt-1">Template-based response (AI provider not configured)</p>
                )}
              </div>
              {msg.role === 'user' && (
                <div className="w-6 h-6 rounded-sm bg-spider-surface-3 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-3.5 h-3.5 text-spider-text-dim" />
                </div>
              )}
            </motion.div>
          ))
        )}
        {loading && (
          <div className="flex gap-2">
            <div className="w-6 h-6 rounded-sm bg-spider-crimson/20 flex items-center justify-center">
              <Bot className="w-3.5 h-3.5 text-spider-crimson" />
            </div>
            <div className="px-3 py-2 bg-spider-bg border border-spider-border rounded-sm">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-spider-crimson rounded-full animate-bounce" />
                <div className="w-1.5 h-1.5 bg-spider-crimson rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                <div className="w-1.5 h-1.5 bg-spider-crimson rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-spider-border">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask about incidents, cyber threats, or regional intel..."
            className="flex-1 px-3 py-2 bg-spider-bg border border-spider-border rounded-sm text-xs text-spider-text placeholder:text-spider-text-muted focus:outline-none focus:border-spider-crimson/50"
          />
          <button
            onClick={() => handleSend()}
            disabled={loading || !input.trim()}
            className="px-3 py-2 bg-spider-crimson/20 border border-spider-crimson/40 text-spider-crimson rounded-sm hover:bg-spider-crimson/30 transition-colors disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
