import { computeListingStrength, suggestDescription, suggestTitle } from '../components/PropertyForm';

const base = {
  title: '',
  property_type: 'Villa',
  listing_type: 'Buy',
  price: '',
  city: 'Visakhapatnam',
  locality: 'Rushikonda',
  address: '',
  bedrooms: 4,
  bathrooms: 4,
  area_sqft: '4200',
  furnishing: 'Furnished',
  description: '',
  owner_name: '',
  owner_phone: '',
  owner_email: '',
  amenities: [],
};

describe('Listing Studio helpers', () => {
  it('suggests a readable title from the details', () => {
    expect(suggestTitle(base)).toBe('Furnished 4 BHK Villa for Sale in Rushikonda, Visakhapatnam');
    expect(suggestTitle({ ...base, property_type: 'Plot', listing_type: 'Rent' })).toBe('Plot for Rent in Rushikonda, Visakhapatnam');
  });

  it('drafts a description that mentions the place and size', () => {
    const text = suggestDescription({ ...base, amenities: ['Swimming Pool'] });
    expect(text).toContain('Rushikonda, Visakhapatnam');
    expect(text).toContain('4,200 sq.ft.');
    expect(text).toContain('swimming pool');
    expect(text).not.toContain('..');
  });

  it('scores an empty listing low and a complete one at 100', () => {
    expect(computeListingStrength(base, 0).score).toBe(0);
    const full = {
      ...base,
      title: 'Furnished 4 BHK Villa for Sale',
      price: '78500000',
      address: 'Villa 7, Beach Road',
      description: 'x'.repeat(130),
      amenities: ['A', 'B', 'C'],
      owner_name: 'Priya',
      owner_phone: '+91 98765 43210',
      owner_email: 'priya@example.com',
    };
    const result = computeListingStrength(full, 5);
    expect(result.score).toBe(100);
    expect(result.level).toBe('Aura Ready');
  });
});

describe('marketplace status helpers', () => {
  it('labels and styles listing and enquiry statuses', async () => {
    const { statusLabel, statusClass, PROPERTY_AGES } = await import('../utils/formatters');
    expect(statusLabel('APPROVED')).toBe('Approved');
    expect(statusLabel('SOLD')).toBe('Sold');
    expect(statusLabel('IN_PROGRESS')).toBe('In progress');
    expect(statusClass('RENTED')).toBe('ea-status-pill ea-status-rented');
    expect(PROPERTY_AGES).toContain('Under Construction');
  });
});
