import { useApp } from '../../store/AppContext';
import type { Page } from '../../types';
import {
  Radar, AlertTriangle, Shield, Video, BarChart3,
  FileText, Database, Settings, Menu, X, Mic, Lightbulb, MessageSquare
} from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const navItems: { id: Page; label: string; icon: any }[] = [
  { id: 'radar', label: 'Radar', icon: Radar },
  { id: 'incidents', label: 'Incidents', icon: AlertTriangle },
  { id: 'cyber', label: 'Cyber Intel', icon: Shield },
  { id: 'video', label: 'Video Intel', icon: Video },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'voice', label: 'Voice', icon: Mic },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'brainstorm', label: 'Brainstorm', icon: Lightbulb },
  { id: 'sources', label: 'Sources', icon: Database },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function NavigationRail() {
  const { currentPage, setCurrentPage, reducedMotion } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: Page) => {
    setCurrentPage(page);
    setMobileOpen(false);
  };

  const NavContent = () => (
    <div className="flex flex-col items-center gap-1 py-3">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = currentPage === item.id;
        return (
          <button
            key={item.id}
            onClick={() => handleNav(item.id)}
            className={`
              w-12 h-12 flex flex-col items-center justify-center rounded-sm transition-all duration-200
              ${isActive
                ? 'bg-spider-crimson/20 border border-spider-crimson/50 text-spider-crimson'
                : 'text-spider-text-muted hover:text-spider-text-dim hover:bg-spider-surface-2 border border-transparent'
              }
            `}
            title={item.label}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[9px] mt-0.5 tracking-wider uppercase">{item.label.split(' ')[0]}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      {/* Desktop NavRail */}
      <nav className="hidden md:flex w-16 bg-spider-surface border-r border-spider-border flex-col shrink-0 z-40">
        <NavContent />
      </nav>

      {/* Mobile: floating menu button */}
      <button
        className="md:hidden fixed bottom-20 left-4 z-50 w-12 h-12 bg-spider-surface border border-spider-border rounded-sm flex items-center justify-center"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="w-5 h-5 text-spider-text" /> : <Menu className="w-5 h-5 text-spider-text" />}
      </button>

      {/* Mobile: bottom nav overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-spider-surface border-t border-spider-border"
          >
            <div className="flex justify-around py-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`flex flex-col items-center gap-1 px-3 py-2 rounded-sm ${
                      isActive ? 'text-spider-crimson' : 'text-spider-text-muted'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[9px] uppercase tracking-wider">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
