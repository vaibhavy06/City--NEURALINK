import { useState } from 'react';
import { useApp } from '../store/AppContext';
import { askAssistant } from '../services/api';
import { Lightbulb, Plus, Save, Clock, FileText, Brain, Trash2, Bot, Send } from 'lucide-react';
import { motion } from 'framer-motion';

interface BrainstormNote {
  id: number;
  title: string;
  content: string;
  timestamp: Date;
  type: 'hypothesis' | 'observation' | 'question' | 'timeline';
}

export function BrainstormPage() {
  const { selectedRegion } = useApp();
  const [notes, setNotes] = useState<BrainstormNote[]>([]);
  const [input, setInput] = useState('');
  const [noteType, setNoteType] = useState<'hypothesis' | 'observation' | 'question' | 'timeline'>('observation');
  const [aiResponse, setAiResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionActive, setSessionActive] = useState(false);

  const addNote = () => {
    if (!input.trim()) return;
    const note: BrainstormNote = {
      id: Date.now(),
      title: input.slice(0, 60),
      content: input,
      timestamp: new Date(),
      type: noteType,
    };
    setNotes(prev => [...prev, note]);
    setInput('');
  };

  const askRNA = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setSessionActive(true);
    try {
      const context = notes.length > 0
        ? `Brainstorming session notes:\n${notes.map(n => `[${n.type.toUpperCase()}] ${n.content}`).join('\n')}\n\nUser input: ${input}`
        : input;
      const response = await askAssistant(context, selectedRegion);
      setAiResponse(response.answer);
    } catch (e) {
      setAiResponse('I encountered an error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const typeColors: Record<string, string> = {
    hypothesis: 'border-purple-500/50 text-purple-400',
    observation: 'border-spider-info/50 text-spider-info',
    question: 'border-spider-orange/50 text-spider-orange',
    timeline: 'border-spider-success/50 text-spider-success',
  };

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Left: Notes board */}
      <div className="w-96 border-r border-spider-border bg-spider-surface flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-spider-border">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-spider-orange" />
            <span className="text-xs font-mono font-semibold text-spider-text uppercase">Brainstorm Board</span>
          </div>
          <span className="text-[10px] text-spider-text-muted">{notes.length} notes</span>
        </div>

        {/* Add note */}
        <div className="p-3 border-b border-spider-border">
          <div className="flex gap-2 mb-2">
            <select
              value={noteType}
              onChange={(e) => setNoteType(e.target.value as any)}
              className="bg-spider-bg border border-spider-border rounded-sm text-xs text-spider-text-dim px-2 py-1.5"
            >
              <option value="observation">Observation</option>
              <option value="hypothesis">Hypothesis</option>
              <option value="question">Question</option>
              <option value="timeline">Timeline</option>
            </select>
            <button
              onClick={addNote}
              disabled={!input.trim()}
              className="px-3 py-1.5 bg-spider-crimson/20 border border-spider-crimson/40 text-spider-crimson text-xs font-mono rounded-sm hover:bg-spider-crimson/30 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addNote()}
            placeholder="Add a note or observation..."
            className="w-full px-3 py-2 bg-spider-bg border border-spider-border rounded-sm text-xs text-spider-text placeholder:text-spider-text-muted focus:outline-none focus:border-spider-crimson/50"
          />
        </div>

        {/* Notes list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {notes.length === 0 ? (
            <div className="text-center py-8 text-spider-text-muted text-xs">
              <Brain className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p>No notes yet. Start brainstorming!</p>
            </div>
          ) : (
            notes.map(note => (
              <motion.div
                key={note.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={`p-3 bg-spider-bg border rounded-sm ${typeColors[note.type]}`}
              >
                <div className="flex items-start justify-between mb-1">
                  <span className="text-[9px] font-mono uppercase">{note.type}</span>
                  <button
                    onClick={() => setNotes(prev => prev.filter(n => n.id !== note.id))}
                    className="text-spider-text-muted hover:text-spider-error"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-xs text-spider-text">{note.content}</p>
                <p className="text-[9px] text-spider-text-muted mt-1 flex items-center gap-1">
                  <Clock className="w-2.5 h-2.5" />
                  {note.timestamp.toLocaleTimeString('en-IN', { hour12: false })}
                </p>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Right: AI brainstorming partner */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-spider-border bg-spider-surface">
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-spider-crimson" />
            <span className="text-xs font-mono font-semibold text-spider-text uppercase">RNA Brainstorm Partner</span>
          </div>
          {sessionActive && (
            <span className="text-[10px] text-spider-success font-mono">SESSION ACTIVE</span>
          )}
        </div>

        {/* AI response area */}
        <div className="flex-1 overflow-y-auto p-4">
          {aiResponse ? (
            <div className="panel rounded-sm border border-spider-border p-4">
              <div className="flex items-center gap-2 mb-3">
                <Bot className="w-4 h-4 text-spider-crimson" />
                <span className="text-xs font-mono text-spider-text uppercase">RNA Response</span>
              </div>
              <p className="text-sm text-spider-text-dim leading-relaxed whitespace-pre-wrap">{aiResponse}</p>
            </div>
          ) : (
            <div className="text-center py-12 text-spider-text-muted">
              <Brain className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Start a brainstorming session with RNA</p>
              <p className="text-xs mt-1">Ask questions, explore hypotheses, or analyze patterns together.</p>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="p-4 border-t border-spider-border">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && askRNA()}
              placeholder="Ask RNA to help you think..."
              className="flex-1 px-4 py-3 bg-spider-bg border border-spider-border rounded-sm text-sm text-spider-text placeholder:text-spider-text-muted focus:outline-none focus:border-spider-crimson/50"
            />
            <button
              onClick={askRNA}
              disabled={loading || !input.trim()}
              className="px-4 py-3 bg-spider-crimson/20 border border-spider-crimson/40 text-spider-crimson rounded-sm hover:bg-spider-crimson/30 transition-colors disabled:opacity-50"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-spider-crimson/30 border-t-spider-crimson rounded-full animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
