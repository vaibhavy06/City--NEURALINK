import { useState, useRef, useEffect } from 'react';
import { useApp } from '../store/AppContext';
import { askAssistant } from '../services/api';
import { Mic, MicOff, Volume2, VolumeX, Send, Bot, User, Square } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

type VoiceState = 'IDLE' | 'LISTENING' | 'PROCESSING' | 'SPEAKING' | 'INTERRUPTED' | 'ERROR';

export function VoicePage() {
  const { selectedRegion } = useApp();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceState>('IDLE');
  const [muted, setMuted] = useState(false);
  const [continuousMode, setContinuousMode] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Check speech recognition support
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setSpeechSupported(!!SR);
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const speak = (text: string) => {
    if (muted || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.1;
    utterance.lang = 'en-IN';
    // Try to find a female voice
    const voices = window.speechSynthesis.getVoices();
    const femaleVoice = voices.find(v => v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('zira') || v.name.toLowerCase().includes('samantha'));
    if (femaleVoice) utterance.voice = femaleVoice;
    utterance.onstart = () => setVoiceState('SPEAKING');
    utterance.onend = () => setVoiceState(continuousMode ? 'LISTENING' : 'IDLE');
    window.speechSynthesis.speak(utterance);
  };

  const startListening = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;

    recognitionRef.current = new SR();
    recognitionRef.current.continuous = continuousMode;
    recognitionRef.current.interimResults = true;
    recognitionRef.current.lang = 'en-IN';

    recognitionRef.current.onstart = () => setVoiceState('LISTENING');
    recognitionRef.current.onresult = (event: any) => {
      const transcript = Array.from(event.results).map((r: any) => r[0].transcript).join('');
      setInput(transcript);
    };
    recognitionRef.current.onend = () => {
      if (input.trim()) {
        handleSend(input);
      }
      if (!continuousMode) setVoiceState('IDLE');
    };
    recognitionRef.current.onerror = () => setVoiceState('ERROR');

    recognitionRef.current.start();
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setVoiceState('IDLE');
  };

  const handleSend = async (query?: string) => {
    const q = query || input.trim();
    if (!q || loading) return;

    setInput('');
    setLoading(true);
    setVoiceState('PROCESSING');

    const userMsg: Message = { role: 'user', content: q, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);

    try {
      const response = await askAssistant(q, selectedRegion);
      const assistantMsg: Message = { role: 'assistant', content: response.answer, timestamp: new Date() };
      setMessages(prev => [...prev, assistantMsg]);
      speak(response.answer);
    } catch (e) {
      const errorMsg: Message = { role: 'assistant', content: 'I encountered an error. Please try again.', timestamp: new Date() };
      setMessages(prev => [...prev, errorMsg]);
      setVoiceState('ERROR');
    } finally {
      setLoading(false);
    }
  };

  const stateColors: Record<VoiceState, string> = {
    IDLE: 'border-spider-border',
    LISTENING: 'border-spider-info animate-pulse',
    PROCESSING: 'border-spider-orange animate-pulse',
    SPEAKING: 'border-spider-crimson animate-pulse',
    INTERRUPTED: 'border-spider-warning',
    ERROR: 'border-spider-error',
  };

  const stateLabels: Record<VoiceState, string> = {
    IDLE: 'READY',
    LISTENING: 'LISTENING',
    PROCESSING: 'THINKING',
    SPEAKING: 'SPEAKING',
    INTERRUPTED: 'INTERRUPTED',
    ERROR: 'ERROR',
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-spider-border bg-spider-surface">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-spider-crimson/20 rounded-full flex items-center justify-center">
            <Bot className="w-5 h-5 text-spider-crimson" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-spider-text tracking-wider">RNA VOICE</h1>
            <p className="text-[10px] text-spider-text-muted">Your Intelligence Companion</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMuted(!muted)}
            className={`p-2 rounded-sm border transition-colors ${muted ? 'border-spider-error/50 text-spider-error' : 'border-spider-border text-spider-text-dim hover:text-spider-text'}`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setContinuousMode(!continuousMode)}
            className={`px-3 py-1.5 text-xs font-mono rounded-sm border transition-colors ${
              continuousMode ? 'bg-spider-crimson/20 border-spider-crimson/40 text-spider-crimson' : 'bg-spider-bg border-spider-border text-spider-text-dim'
            }`}
          >
            {continuousMode ? 'CONTINUOUS ON' : 'CONTINUOUS OFF'}
          </button>
        </div>
      </div>

      {/* Voice orb */}
      <div className="flex-1 flex flex-col items-center justify-center p-8">
        {/* Orb */}
        <div className={`relative w-48 h-48 rounded-full border-2 ${stateColors[voiceState]} flex items-center justify-center mb-6 transition-all duration-500`}>
          <div className={`absolute inset-0 rounded-full ${voiceState === 'SPEAKING' ? 'bg-spider-crimson/10 animate-pulse' : voiceState === 'LISTENING' ? 'bg-spider-info/10 animate-pulse' : 'bg-spider-surface-2/30'}`} />
          <div className={`w-24 h-24 rounded-full ${voiceState === 'SPEAKING' ? 'bg-spider-crimson/20' : voiceState === 'LISTENING' ? 'bg-spider-info/20' : 'bg-spider-surface-2'} flex items-center justify-center`}>
            {voiceState === 'LISTENING' ? (
              <Mic className="w-10 h-10 text-spider-info" />
            ) : voiceState === 'SPEAKING' ? (
              <Volume2 className="w-10 h-10 text-spider-crimson" />
            ) : (
              <Bot className="w-10 h-10 text-spider-text-dim" />
            )}
          </div>
          {/* Waveform rings */}
          {(voiceState === 'SPEAKING' || voiceState === 'LISTENING') && (
            <>
              <div className="absolute inset-4 rounded-full border border-spider-crimson/20 animate-ping" />
              <div className="absolute inset-8 rounded-full border border-spider-crimson/10 animate-ping" style={{ animationDelay: '0.5s' }} />
            </>
          )}
        </div>

        {/* State label */}
        <p className={`text-xs font-mono font-semibold mb-2 ${
          voiceState === 'LISTENING' ? 'text-spider-info' :
          voiceState === 'SPEAKING' ? 'text-spider-crimson' :
          voiceState === 'PROCESSING' ? 'text-spider-orange' :
          voiceState === 'ERROR' ? 'text-spider-error' : 'text-spider-text-muted'
        }`}>
          {stateLabels[voiceState]}
        </p>

        {/* Controls */}
        <div className="flex items-center gap-4 mb-8">
          {voiceState === 'LISTENING' || voiceState === 'SPEAKING' ? (
            <button
              onClick={() => { stopListening(); window.speechSynthesis.cancel(); setVoiceState('INTERRUPTED'); }}
              className="flex items-center gap-2 px-4 py-2 bg-spider-error/20 border border-spider-error/40 text-spider-error text-xs font-mono rounded-sm hover:bg-spider-error/30"
            >
              <Square className="w-3.5 h-3.5" /> INTERRUPT
            </button>
          ) : (
            <button
              onClick={startListening}
              disabled={!speechSupported}
              className="flex items-center gap-2 px-6 py-3 bg-spider-crimson/20 border border-spider-crimson/40 text-spider-crimson text-xs font-mono rounded-sm hover:bg-spider-crimson/30 transition-colors disabled:opacity-50"
            >
              <Mic className="w-4 h-4" />
              {speechSupported ? 'TAP TO SPEAK' : 'VOICE NOT SUPPORTED'}
            </button>
          )}
        </div>

        {!speechSupported && (
          <p className="text-xs text-spider-warning mb-4">Voice input not supported in this browser. Use Chrome or Edge for best experience.</p>
        )}

        {/* Text input fallback */}
        <div className="w-full max-w-lg">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Or type your question..."
              className="flex-1 px-4 py-3 bg-spider-bg border border-spider-border rounded-sm text-sm text-spider-text placeholder:text-spider-text-muted focus:outline-none focus:border-spider-crimson/50"
            />
            <button
              onClick={() => handleSend()}
              disabled={loading || !input.trim()}
              className="px-4 py-3 bg-spider-crimson/20 border border-spider-crimson/40 text-spider-crimson rounded-sm hover:bg-spider-crimson/30 transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Conversation transcript */}
      <div className="h-64 border-t border-spider-border bg-spider-surface overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-spider-text-muted">Start a conversation with RNA Voice</p>
            <p className="text-xs text-spider-text-muted mt-1">Try: "What's happening in Kanpur today?"</p>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-full bg-spider-crimson/20 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-spider-crimson" />
                  </div>
                )}
                <div className={`max-w-[80%] px-4 py-2 rounded-sm text-sm ${
                  msg.role === 'user'
                    ? 'bg-spider-crimson/20 text-spider-text border border-spider-crimson/30'
                    : 'bg-spider-bg text-spider-text-dim border border-spider-border'
                }`}>
                  {msg.content}
                </div>
                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-spider-surface-3 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4 text-spider-text-dim" />
                  </div>
                )}
              </motion.div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>
    </div>
  );
}
