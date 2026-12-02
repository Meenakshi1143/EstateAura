import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../hooks/useAuth';
import { adminService } from '../services/marketplaceService';
import { formatDate } from '../utils/formatters';

const STATUSES = ['NEW', 'CONTACTED', 'IN_PROGRESS', 'CLOSED'];

export default function AdminEnquiriesPage() {
  const { showToast } = useToast();
  const [filters, setFilters] = useState({ q: '', status: '', date_from: '', date_to: '' });
  const [applied, setApplied] = useState(filters);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ enquiries: [], pagination: { pages: 0, total: 0 } });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await adminService.getEnquiries({ ...applied, page, per_page: 10 }));
    } catch {
      showToast('Could not load enquiries.', 'error');
    } finally {
      setLoading(false);
    }
  }, [applied, page, showToast]);
  useEffect(() => { load(); }, [load]);

  const updateStatus = async (id, status) => {
    try {
      await adminService.updateEnquiryStatus(id, status);
      showToast('Enquiry status updated.');
      load();
    } catch {
      showToast('Could not update enquiry status.', 'error');
    }
  };

  const applyFilters = (event) => {
    event.preventDefault();
    setPage(1);
    setApplied({ ...filters });
  };

  return (
    <section className="ea-section-cream py-5 min-vh-100">
      <div className="container">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
          <div><span className="ea-eyebrow">Administrative Command</span><h1 className="ea-section-title mb-0">Property Enquiries</h1></div>
          <Link className="btn btn-outline-dark-luxury btn-sm" to="/dashboard/admin">Back to Admin Console</Link>
        </div>
        <form className="ea-surface p-3 mb-3" onSubmit={applyFilters}>
          <div className="row g-2 align-items-end">
            <div className="col-12 col-lg-4"><label className="form-label" htmlFor="enquiry-search">Search</label><input id="enquiry-search" className="form-control" placeholder="Name, email, property or message" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} /></div>
            <div className="col-6 col-lg-2"><label className="form-label" htmlFor="enquiry-status">Status</label><select id="enquiry-status" className="form-select" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}><option value="">All statuses</option>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></div>
            <div className="col-6 col-lg-2"><label className="form-label" htmlFor="enquiry-from">From</label><input id="enquiry-from" type="date" className="form-control" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} /></div>
            <div className="col-6 col-lg-2"><label className="form-label" htmlFor="enquiry-to">To</label><input id="enquiry-to" type="date" className="form-control" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} /></div>
            <div className="col-6 col-lg-2"><button className="btn btn-gold w-100" type="submit">Search enquiries</button></div>
          </div>
        </form>
        <div className="ea-surface p-3 p-md-4">
          {loading ? <p role="status">Loading enquiries…</p> : data.enquiries.length === 0 ? <p className="mb-0">No enquiries match these filters.</p> : <>
            <p className="small text-muted-luxury">{data.pagination.total} enquiry/enquiries</p>
            <div className="d-flex flex-column gap-3">{data.enquiries.map((item) => <article className="border rounded p-3" key={item.id}>
              <div className="d-flex justify-content-between gap-3 flex-wrap"><div><h2 className="h5 mb-1">{item.property_title || 'Property listing'}</h2><div className="small text-muted-luxury">{item.property_city || '—'} · {formatDate(item.created_at)}</div><span className={`badge mt-2 ${item.status === 'CLOSED' ? 'text-bg-secondary' : item.status === 'CONTACTED' ? 'text-bg-info' : item.status === 'IN_PROGRESS' ? 'text-bg-warning' : 'text-bg-primary'}`}>{item.status.replaceAll('_', ' ')}</span></div><label className="small">Update status <select aria-label={`Status for enquiry ${item.id}`} className="form-select form-select-sm mt-1" value={item.status} onChange={(e) => updateStatus(item.id, e.target.value)}>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label></div>
              <p className="small mt-3 mb-1"><strong>{item.name}</strong> · <a href={`mailto:${item.email}`}>{item.email}</a> · <a href={`tel:${item.phone}`}>{item.phone}</a></p>
              <p className="mb-0">{item.message}</p>
            </article>)}</div>
            <div className="d-flex justify-content-between align-items-center mt-3"><button className="btn btn-sm btn-outline-dark" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button><span>Page {data.pagination.page} of {Math.max(data.pagination.pages, 1)}</span><button className="btn btn-sm btn-outline-dark" disabled={page >= data.pagination.pages} onClick={() => setPage((current) => current + 1)}>Next</button></div>
          </>}
        </div>
      </div>
    </section>
  );
}
