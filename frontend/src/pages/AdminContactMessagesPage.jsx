import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../hooks/useAuth';
import { contactService } from '../services/marketplaceService';
import { formatDate } from '../utils/formatters';

export default function AdminContactMessagesPage() {
  const { showToast } = useToast();
  const [filters, setFilters] = useState({ q: '', date_from: '', date_to: '' });
  const [applied, setApplied] = useState(filters);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ messages: [], pagination: { pages: 0, total: 0 } });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await contactService.listAdmin({ ...applied, page, per_page: 10 }));
    } catch {
      showToast('Could not load contact messages.', 'error');
    } finally {
      setLoading(false);
    }
  }, [applied, page, showToast]);
  useEffect(() => { load(); }, [load]);

  const applyFilters = (event) => {
    event.preventDefault();
    setPage(1);
    setApplied({ ...filters });
  };

  return (
    <section className="ea-section-cream py-5 min-vh-100">
      <div className="container">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
          <div><span className="ea-eyebrow">Administrative Command</span><h1 className="ea-section-title mb-0">Contact Messages</h1></div>
          <Link className="btn btn-outline-dark-luxury btn-sm" to="/dashboard/admin">Back to Admin Console</Link>
        </div>
        <form className="ea-surface p-3 mb-3" onSubmit={applyFilters}><div className="row g-2 align-items-end">
          <div className="col-12 col-lg-6"><label className="form-label" htmlFor="contact-search">Search</label><input id="contact-search" className="form-control" placeholder="Name, email, subject or message" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} /></div>
          <div className="col-6 col-lg-2"><label className="form-label" htmlFor="contact-from">From</label><input id="contact-from" type="date" className="form-control" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} /></div>
          <div className="col-6 col-lg-2"><label className="form-label" htmlFor="contact-to">To</label><input id="contact-to" type="date" className="form-control" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} /></div>
          <div className="col-12 col-lg-2"><button className="btn btn-gold w-100" type="submit">Search messages</button></div>
        </div></form>
        <div className="ea-surface p-3 p-md-4">
          {loading ? <p role="status">Loading messages…</p> : data.messages.length === 0 ? <p className="mb-0">No contact messages match these filters.</p> : <>
            <p className="small text-muted-luxury">{data.pagination.total} message(s)</p>
            <div className="d-flex flex-column gap-3">{data.messages.map((message) => <article className="border rounded p-3" key={message.id}>
              <div className="d-flex justify-content-between gap-3 flex-wrap"><h2 className="h5 mb-1">{message.subject}</h2><small className="text-muted-luxury">{formatDate(message.created_at)}</small></div>
              <p className="small mt-2 mb-2"><strong>{message.name}</strong> · <a href={`mailto:${message.email}`}>{message.email}</a> · <a href={`tel:${message.phone}`}>{message.phone}</a></p>
              <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{message.message}</p>
            </article>)}</div>
            <div className="d-flex justify-content-between align-items-center mt-3"><button className="btn btn-sm btn-outline-dark" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button><span>Page {data.pagination.page} of {Math.max(data.pagination.pages, 1)}</span><button className="btn btn-sm btn-outline-dark" disabled={page >= data.pagination.pages} onClick={() => setPage((current) => current + 1)}>Next</button></div>
          </>}
        </div>
      </div>
    </section>
  );
}
