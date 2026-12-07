const BACKEND_ORIGIN = import.meta.env.VITE_BACKEND_URL ||
  (import.meta.env.DEV
    ? 'http://127.0.0.1:5000'
    : typeof window !== 'undefined'
      ? window.location.origin
      : '');

/**
 * Format a numeric INR price into readable Indian Rupee notation (Lakhs / Crores)
 * plus exact comma-separated INR when needed.
 */
export function formatINR(amount, listingType = 'Buy') {
  const num = Number(amount || 0);
  if (!Number.isFinite(num) || num <= 0) return 'Price on Request';

  let formatted;
  if (num >= 10000000) {
    formatted = `₹${(num / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  } else if (num >= 100000) {
    formatted = `₹${(num / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  } else {
    formatted = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(num);
  }

  return listingType === 'Rent' ? `${formatted}/mo` : formatted;
}

export function formatExactINR(amount) {
  const num = Number(amount || 0);
  if (!Number.isFinite(num) || num <= 0) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatArea(sqft) {
  const num = Number(sqft || 0);
  if (!num) return 'N/A';
  return `${new Intl.NumberFormat('en-IN').format(num)} sq.ft.`;
}

export function resolveImageUrl(imagePath) {
  if (!imagePath) return '/placeholder-property.svg';
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://') || imagePath.startsWith('data:')) {
    return imagePath;
  }
  if (imagePath.startsWith('/uploads/')) {
    return `${BACKEND_ORIGIN}${imagePath}`;
  }
  if (imagePath.startsWith('uploads/')) {
    return `${BACKEND_ORIGIN}/${imagePath}`;
  }
  return `${BACKEND_ORIGIN}/uploads/properties/${imagePath}`;
}

export function formatDate(isoStr) {
  if (!isoStr) return '';
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return isoStr;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export const PROPERTY_TYPES = ['Apartment', 'Villa', 'Independent House', 'Plot', 'Commercial'];
export const LISTING_TYPES = ['Buy', 'Rent'];
export const FURNISHING_OPTIONS = ['Furnished', 'Semi-Furnished', 'Unfurnished'];
export const PROPERTY_AGES = ['Under Construction', 'New (0-1 years)', '1-5 years', '5-10 years', '10+ years'];
export const ENQUIRY_STATUSES = ['NEW', 'CONTACTED', 'IN_PROGRESS', 'CLOSED'];
export const POPULAR_CITIES = [
  'Visakhapatnam',
  'Hyderabad',
  'Vijayawada',
  'Bengaluru',
  'Chennai',
  'Pune',
];

const STATUS_LABELS = {
  APPROVED: 'Approved',
  PENDING: 'Pending',
  REJECTED: 'Rejected',
  SOLD: 'Sold',
  RENTED: 'Rented',
  NEW: 'New',
  CONTACTED: 'Contacted',
  IN_PROGRESS: 'In progress',
  CLOSED: 'Closed',
};

export function statusLabel(status) {
  return STATUS_LABELS[status] || status || '';
}

export function statusClass(status) {
  return `ea-status-pill ea-status-${String(status || '').toLowerCase()}`;
}

export function timeAgo(isoStr) {
  if (!isoStr) return '';
  const then = new Date(isoStr).getTime();
  if (Number.isNaN(then)) return '';
  const days = Math.floor((Date.now() - then) / 86400000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days} days ago`;
  return formatDate(isoStr);
}
