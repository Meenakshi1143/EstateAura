import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import NotificationBell from '../components/NotificationBell';
import NotificationsPage from '../pages/NotificationsPage';
import ConfirmDialog from '../components/ConfirmDialog';
import { notificationService } from '../services/marketplaceService';

vi.mock('../services/marketplaceService', () => ({
  notificationService: {
    list: vi.fn(),
    unreadCount: vi.fn(),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
  },
}));

const wrap = (ui) => render(
  <MemoryRouter>
    <ToastProvider>{ui}</ToastProvider>
  </MemoryRouter>
);

describe('notifications', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows the unread count on the bell', async () => {
    notificationService.unreadCount.mockResolvedValue({ unread_count: 3 });
    wrap(<NotificationBell />);
    expect(await screen.findByText('3')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Notifications, 3 unread' })).toHaveAttribute('href', '/notifications');
  });

  it('lists notifications and marks one and then all as read', async () => {
    notificationService.list.mockResolvedValue({
      unread_count: 2,
      notifications: [
        { id: 2, kind: 'REJECTED', property_id: 9, title: 'Property rejected', is_read: false, created_at: new Date().toISOString(),
          message: 'Your property submission was rejected. Please review the rejection reason and update your listing.' },
        { id: 1, kind: 'APPROVED', property_id: 8, title: 'Property approved', is_read: false, created_at: new Date().toISOString(),
          message: 'Your property has been approved! Your listing is now visible to all users on EstateAura.' },
      ],
    });
    notificationService.markRead.mockResolvedValue({ unread_count: 1 });
    notificationService.markAllRead.mockResolvedValue({ unread_count: 0 });
    wrap(<NotificationsPage />);

    expect(await screen.findByText('Property rejected')).toBeInTheDocument();
    expect(screen.getByText('2 unread')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Fix and resubmit' })).toHaveAttribute('href', '/properties/9/edit');

    fireEvent.click(screen.getAllByRole('button', { name: 'Mark as read' })[0]);
    await waitFor(() => expect(screen.getByText('1 unread')).toBeInTheDocument());
    expect(notificationService.markRead).toHaveBeenCalledWith(2);

    fireEvent.click(screen.getByRole('button', { name: 'Mark all as read' }));
    await waitFor(() => expect(screen.getByText('You are all caught up.')).toBeInTheDocument());
  });

  it('requires a reason before a rejection can be confirmed', () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog open title="Reject this listing?" withReason reasonLabel="Reason" confirmLabel="Reject"
        onConfirm={onConfirm} onCancel={() => {}} />
    );
    const reject = screen.getByRole('button', { name: 'Reject' });
    expect(reject).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'Photos are blurry' } });
    fireEvent.click(reject);
    expect(onConfirm).toHaveBeenCalledWith('Photos are blurry');
  });
});
