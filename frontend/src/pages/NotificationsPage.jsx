import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, CheckCircle2, Inbox, XCircle } from 'lucide-react';
import { useToast } from '../hooks/useAuth';
import { notificationService } from '../services/marketplaceService';
import { timeAgo } from '../utils/formatters';

const ICONS = { APPROVED: CheckCircle2, REJECTED: XCircle, ENQUIRY: Inbox };

function announce(count) {
  window.dispatchEvent(new CustomEvent('ea-notifications-changed', { detail: count }));
}

export default function NotificationsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await notificationService.list();
      setItems(res.notifications || []);
      setUnread(res.unread_count || 0);
    } catch {
      showToast('Could not load notifications.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (note) => {
    if (note.is_read) return;
    try {
      const res = await notificationService.markRead(note.id);
      setItems((prev) => prev.map((n) => (n.id === note.id ? { ...n, is_read: true } : n)));
      setUnread(res.unread_count);
      announce(res.unread_count);
    } catch {
      showToast('Could not update the notification.', 'error');
    }
  };

  const markAll = async () => {
    try {
      await notificationService.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnread(0);
      announce(0);
    } catch {
      showToast('Could not update notifications.', 'error');
    }
  };

  return (
    <div className="ea-section-cream py-4 py-md-5 min-vh-100">
      <div className="container" style={{ maxWidth: 820 }}>
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
          <div>
            <span className="ea-eyebrow">Notifications</span>
            <h1 className="ea-section-title mb-0">Your updates</h1>
            <p className="text-muted-luxury small mb-0">{unread > 0 ? `${unread} unread` : 'You are all caught up.'}</p>
          </div>
          <button type="button" className="btn btn-outline-dark-luxury btn-sm d-inline-flex align-items-center gap-2" onClick={markAll} disabled={unread === 0}>
            <CheckCheck size={15} /> Mark all as read
          </button>
        </div>

        {loading ? (
          <div className="text-center py-5"><div className="spinner-border text-warning" role="status" /></div>
        ) : items.length === 0 ? (
          <div className="ea-surface p-5 text-center text-muted-luxury">
            <Bell size={28} className="mb-2" />
            <p className="mb-0">No notifications yet. You will hear from us here when an admin reviews your listing or someone sends an enquiry.</p>
          </div>
        ) : (
          <ul className="list-unstyled ea-surface mb-0">
            {items.map((note) => {
              const Icon = ICONS[note.kind] || Bell;
              return (
                <li key={note.id} className={`ea-note ${note.is_read ? '' : 'is-unread'}`}>
                  <span className={`ea-note-icon ea-note-${String(note.kind).toLowerCase()}`}><Icon size={18} /></span>
                  <div className="flex-grow-1 min-w-0">
                    <div className="d-flex flex-wrap justify-content-between gap-2">
                      <strong className="text-navy">{note.title}</strong>
                      <small className="text-muted-luxury">{timeAgo(note.created_at)}</small>
                    </div>
                    <p className="small mb-2">{note.message}</p>
                    <div className="d-flex flex-wrap gap-2">
                      {note.property_id && (
                        <Link
                          to={note.kind === 'REJECTED' ? `/properties/${note.property_id}/edit` : note.kind === 'ENQUIRY' ? '/dashboard/user' : `/properties/${note.property_id}`}
                          className="btn btn-sm btn-gold"
                          onClick={() => markRead(note)}
                        >
                          {note.kind === 'REJECTED' ? 'Fix and resubmit' : note.kind === 'ENQUIRY' ? 'View enquiry' : 'View listing'}
                        </Link>
                      )}
                      {!note.is_read && (
                        <button type="button" className="btn btn-sm btn-outline-dark-luxury" onClick={() => markRead(note)}>
                          Mark as read
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
