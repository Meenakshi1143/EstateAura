import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { notificationService } from '../services/marketplaceService';

// Unread count is refreshed on every page change and every 60 seconds.
export default function NotificationBell({ onClick }) {
  const location = useLocation();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let mounted = true;
    const load = () =>
      notificationService
        .unreadCount()
        .then((res) => mounted && setUnread(res.unread_count || 0))
        .catch(() => {});
    load();
    const timer = setInterval(load, 60000);
    const onChange = (e) => mounted && setUnread(e.detail ?? 0);
    window.addEventListener('ea-notifications-changed', onChange);
    return () => {
      mounted = false;
      clearInterval(timer);
      window.removeEventListener('ea-notifications-changed', onChange);
    };
  }, [location.pathname]);

  const label = unread > 0 ? `Notifications, ${unread} unread` : 'Notifications';
  return (
    <Link to="/notifications" className="ea-bell" aria-label={label} title={label} onClick={onClick}>
      <Bell size={18} />
      {unread > 0 && <span className="ea-bell-count">{unread > 99 ? '99+' : unread}</span>}
      <span className="d-lg-none ms-2">Notifications</span>
    </Link>
  );
}
