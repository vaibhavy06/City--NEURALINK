import { useState, useEffect } from 'react';
import { fetchNotificationHistory } from '../../services/api';
import type { NotificationHistory } from '../../types';
import { Bell, Check, X, Clock, Mail, MessageSquare, Monitor } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function NotificationCenter() {
  const [notifications, setNotifications] = useState<NotificationHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      const data = await fetchNotificationHistory();
      setNotifications(data);
    } catch (e) {
      console.error('Failed to load notifications:', e);
    } finally {
      setLoading(false);
    }
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'browser': return <Monitor className="w-3.5 h-3.5" />;
      case 'telegram': return <MessageSquare className="w-3.5 h-3.5" />;
      case 'email': return <Mail className="w-3.5 h-3.5" />;
      default: return <Bell className="w-3.5 h-3.5" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'sent': return 'text-spider-success';
      case 'pending': return 'text-spider-warning';
      case 'failed': return 'text-spider-error';
      case 'suppressed': return 'text-spider-text-muted';
      default: return 'text-spider-text-muted';
    }
  };

  const pendingCount = notifications.filter(n => n.status === 'pending').length;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 hover:bg-spider-surface-2 rounded-sm transition-colors"
      >
        <Bell className="w-4.5 h-4.5 text-spider-text-dim" />
        {pendingCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-spider-crimson rounded-full text-[9px] flex items-center justify-center font-bold">
            {pendingCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute right-0 top-full mt-2 w-80 max-h-96 bg-spider-surface border border-spider-border rounded-sm shadow-xl z-50 overflow-hidden"
            >
              <div className="flex items-center justify-between px-3 py-2 border-b border-spider-border">
                <span className="text-xs font-mono font-semibold text-spider-text uppercase">Notifications</span>
                <span className="text-[10px] text-spider-text-muted">{pendingCount} pending</span>
              </div>
              <div className="overflow-y-auto max-h-80">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-5 h-5 border-2 border-spider-crimson/30 border-t-spider-crimson rounded-full animate-spin" />
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="text-center py-8 text-spider-text-muted text-xs">
                    No notifications yet.
                  </div>
                ) : (
                  notifications.slice(0, 20).map((notif) => (
                    <div key={notif.id} className="px-3 py-2 border-b border-spider-border/50 hover:bg-spider-surface-2/50">
                      <div className="flex items-start gap-2">
                        <div className={`mt-0.5 ${getStatusColor(notif.status)}`}>
                          {getChannelIcon(notif.channel)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-spider-text truncate">{notif.title}</p>
                          {notif.body && (
                            <p className="text-[10px] text-spider-text-muted mt-0.5 line-clamp-2">{notif.body}</p>
                          )}
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-[9px] font-mono ${getStatusColor(notif.status)}`}>
                              {notif.status.toUpperCase()}
                            </span>
                            <span className="text-[9px] text-spider-text-muted">
                              {notif.created_at ? new Date(notif.created_at).toLocaleString('en-IN') : ''}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
