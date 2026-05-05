import { useState, useEffect, useRef } from 'react';
import { 
  Bell, 
  X, 
  Check, 
  Trash2, 
  ExternalLink,
  ShieldAlert,
  Zap,
  TrendingUp,
  Circle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const cn = (...inputs: any[]) => inputs.filter(Boolean).join(' ');

interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'ALERT' | 'SYSTEM' | 'TRADE' | 'STRATEGY';
  read: boolean;
  time: number;
}

export const NotificationCenter = ({ user }: { user: any }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      const data = await res.json();
      setNotifications(data);
    } catch (e) {
      console.error('Failed to fetch notifications', e);
    }
  };

  useEffect(() => {
    fetchNotifications();

    // Setup WebSocket listener for real-time notifications
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}`);

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'NOTIFICATION_NEW') {
        const newNotif = message.data;
        setNotifications(prev => [newNotif, ...prev]);
        
        // Play notification sound (optional/system dependent)
        if ('Notification' in window && Notification.permission === 'granted') {
           new Notification(newNotif.title, { body: newNotif.message });
        }
      }
    };

    return () => ws.close();
  }, []);

  const markAsRead = async (id: string) => {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: 'POST' });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (e) {
      console.error('Failed to mark read', e);
    }
  };

  const markAllAsRead = async () => {
    try {
      await fetch('/api/notifications/read-all', { method: 'POST' });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (e) {
      console.error('Failed to mark all read', e);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "relative p-2 rounded-xl transition-all",
          isOpen ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-white hover:bg-zinc-800/50"
        )}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-black animate-in fade-in zoom-in duration-300">
            {unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute right-0 mt-3 w-96 bg-zinc-900 border border-zinc-800 rounded-3xl shadow-2xl z-[100] overflow-hidden"
          >
            <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50 backdrop-blur-xl">
               <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  Notification Center
                  <span className="px-1.5 py-0.5 bg-blue-500/10 text-blue-500 text-[10px] font-mono rounded">
                    {unreadCount} UNREAD
                  </span>
               </h3>
               {unreadCount > 0 && (
                 <button 
                   onClick={markAllAsRead}
                   className="text-[10px] text-zinc-500 hover:text-white font-bold uppercase tracking-widest transition-colors"
                 >
                   Mark all read
                 </button>
               )}
            </div>

            <div className="max-h-[400px] overflow-y-auto divide-y divide-zinc-800/50 custom-scrollbar">
              {notifications.length > 0 ? (
                notifications.map((notif) => (
                  <div 
                    key={notif.id}
                    onClick={() => !notif.read && markAsRead(notif.id)}
                    className={cn(
                      "p-4 flex gap-4 hover:bg-zinc-800/50 transition-all cursor-pointer group",
                      !notif.read ? "bg-blue-600/[0.03]" : "opacity-80"
                    )}
                  >
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border",
                      notif.type === 'ALERT' ? "bg-red-500/10 text-red-500 border-red-500/20" :
                      notif.type === 'TRADE' ? "bg-green-500/10 text-green-500 border-green-500/20" :
                      "bg-blue-500/10 text-blue-500 border-blue-500/20"
                    )}>
                      {notif.type === 'ALERT' ? <ShieldAlert className="w-5 h-5" /> :
                       notif.type === 'TRADE' ? <TrendingUp className="w-5 h-5" /> :
                       <Zap className="w-5 h-5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-1">
                        <h4 className={cn("text-xs font-bold truncate pr-4", notif.read ? "text-zinc-400" : "text-white")}>
                          {notif.title}
                        </h4>
                        <span className="text-[9px] text-zinc-600 font-bold whitespace-nowrap">
                          {new Date(notif.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500 leading-relaxed line-clamp-2">
                        {notif.message}
                      </p>
                      {!notif.read && (
                        <div className="mt-2 flex items-center gap-1.5">
                           <Circle className="w-2 h-2 fill-blue-600 text-blue-600" />
                           <span className="text-[9px] font-bold text-blue-500 uppercase">New Update</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-12 text-center flex flex-col items-center gap-3">
                   <Bell className="w-8 h-8 text-zinc-800" />
                   <p className="text-xs text-zinc-600 font-bold uppercase tracking-widest leading-loose">
                      No notifications yet.<br />
                      <span className="opacity-50 text-[10px]">Your activity log is clear.</span>
                   </p>
                </div>
              )}
            </div>

            <div className="p-3 bg-zinc-950/80 border-t border-zinc-800 text-center">
               <button className="text-[9px] font-bold text-zinc-400 hover:text-white uppercase tracking-[0.2em] transition-all flex items-center gap-2 mx-auto">
                 View History Log <ExternalLink className="w-3 h-3" />
               </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
