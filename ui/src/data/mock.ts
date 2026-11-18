import type { HidVerifyMode } from '../lib/hid';
import { resolveHidVerify } from '../lib/hid';

export type PropertyType = 'apartment' | 'shortlet' | 'hotel' | 'house';
export type { HidVerifyMode };

export interface Property {
  id: string;
  title: string;
  location: string;
  area: string;
  price: number;
  priceUnit: 'night' | 'month' | 'year';
  rating: number;
  reviews: number;
  beds: number;
  baths: number;
  type: PropertyType;
  verified: boolean;
  featured?: boolean;
  isNew?: boolean;
  image: string;
  images: string[];
  description: string;
  amenities: string[];
  landlord: string;
  ownershipVerified: boolean;
  documentsVerified: boolean;
  rentHistory: number[];
  /** HID verify at booking. Hotels default Off; rentals may request. */
  hidVerify?: HidVerifyMode;
}

export interface Artisan {
  id: string;
  name: string;
  category: 'Plumbing' | 'Electrical' | 'Cleaning' | 'Repairs';
  rating: number;
  jobs: number;
  priceFrom: number;
  verified: boolean;
  area: string;
  image: string;
}

export interface Booking {
  id: string;
  propertyId: string;
  propertyTitle: string;
  location: string;
  checkIn: string;
  checkOut: string;
  amount: number;
  status: 'confirmed' | 'upcoming' | 'completed' | 'cancelled';
  image: string;
}

export const USER = {
  name: 'Baron Dickson',
  phone: '+234 801 234 5678',
  email: 'baron.dickson@email.com',
  hid: 'RS-2349-8812',
  rentalScore: 82,
  verificationLevel: 'Level 3 — Fully Verified',
  avatar: 'BD',
};

export const PROPERTIES: Property[] = [
  {
    id: 'p1',
    title: 'Lekki Phase 1 Luxury Apartment',
    location: 'Lekki Phase 1, Lagos',
    area: 'Lekki',
    price: 4500000,
    priceUnit: 'year',
    rating: 4.9,
    reviews: 128,
    beds: 3,
    baths: 3,
    type: 'apartment',
    verified: true,
    featured: true,
    image: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&q=80',
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80',
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&q=80',
    ],
    description: 'Spacious 3-bedroom apartment in the heart of Lekki Phase 1 with 24/7 power, security, and pool access. Fully verified ownership and documents.',
    amenities: ['24/7 Power', 'Security', 'Pool', 'Parking', 'WiFi', 'AC'],
    landlord: 'Adaeze Okonkwo',
    ownershipVerified: true,
    documentsVerified: true,
    rentHistory: [65, 70, 72, 78, 80, 82, 85, 88],
    hidVerify: 'optional',
  },
  {
    id: 'p2',
    title: 'Victoria Island Waterfront Flat',
    location: 'Victoria Island, Lagos',
    area: 'VI',
    price: 85000,
    priceUnit: 'night',
    rating: 4.8,
    reviews: 94,
    beds: 2,
    baths: 2,
    type: 'shortlet',
    verified: true,
    featured: true,
    image: 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800&q=80',
      'https://images.unsplash.com/photo-1554995207-c18c203602cb?w=800&q=80',
    ],
    description: 'Premium short-let overlooking the lagoon. Ideal for business travellers. Host verified.',
    amenities: ['Ocean View', 'WiFi', 'Kitchen', 'Parking', 'Gym'],
    landlord: 'Chidi Nwosu',
    ownershipVerified: true,
    documentsVerified: true,
    rentHistory: [60, 68, 75, 80, 82, 86, 90, 92],
    hidVerify: 'optional',
  },
  {
    id: 'p3',
    title: 'Eko Hotels & Suites — Deluxe Room',
    location: 'Victoria Island, Lagos',
    area: 'VI',
    price: 120000,
    priceUnit: 'night',
    rating: 4.7,
    reviews: 512,
    beds: 1,
    baths: 1,
    type: 'hotel',
    verified: true,
    featured: true,
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80',
      'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&q=80',
    ],
    description: 'Iconic Lagos hotel stay with seaside views, spa, and restaurant access. Book freely — HID only if this hotel turns verification on.',
    amenities: ['Breakfast', 'Spa', 'Pool', 'WiFi', 'Restaurant'],
    landlord: 'Eko Hotels Ltd',
    ownershipVerified: true,
    documentsVerified: true,
    rentHistory: [70, 72, 74, 76, 78, 80, 82, 84],
    hidVerify: 'off',
  },
  {
    id: 'p4',
    title: 'Ikeja GRA Family Duplex',
    location: 'Ikeja GRA, Lagos',
    area: 'Ikeja',
    price: 3200000,
    priceUnit: 'year',
    rating: 4.6,
    reviews: 67,
    beds: 4,
    baths: 4,
    type: 'house',
    verified: true,
    isNew: true,
    image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=80',
    ],
    description: 'Quiet family duplex in Ikeja GRA with private compound, generator, and borehole. Landlord may request HID before accept.',
    amenities: ['Compound', 'Generator', 'Borehole', 'Security', 'Parking'],
    landlord: 'Funke Adeyemi',
    ownershipVerified: true,
    documentsVerified: true,
    rentHistory: [55, 60, 65, 70, 74, 78, 80, 83],
    hidVerify: 'required',
  },
  {
    id: 'p5',
    title: 'Yaba Tech Hub Studio',
    location: 'Yaba, Lagos',
    area: 'Yaba',
    price: 1800000,
    priceUnit: 'year',
    rating: 4.5,
    reviews: 41,
    beds: 1,
    baths: 1,
    type: 'apartment',
    verified: true,
    image: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800&q=80',
    ],
    description: 'Compact modern studio near Yaba tech corridor. Perfect for young professionals.',
    amenities: ['WiFi', 'AC', 'Furnished', 'Security'],
    landlord: 'Tunde Bakare',
    ownershipVerified: true,
    documentsVerified: false,
    rentHistory: [50, 55, 60, 65, 68, 72, 75, 78],
    hidVerify: 'optional',
  },
  {
    id: 'p6',
    title: 'Lekki Short-Let Penthouse',
    location: 'Lekki Phase 2, Lagos',
    area: 'Lekki',
    price: 150000,
    priceUnit: 'night',
    rating: 4.9,
    reviews: 76,
    beds: 3,
    baths: 3,
    type: 'shortlet',
    verified: true,
    featured: true,
    isNew: true,
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800&q=80',
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=800&q=80',
    ],
    description: 'Rooftop penthouse with city views, smart home controls, and concierge service.',
    amenities: ['Rooftop', 'Smart Home', 'Concierge', 'Pool', 'Parking'],
    landlord: 'Ngozi Eze',
    ownershipVerified: true,
    documentsVerified: true,
    rentHistory: [72, 75, 78, 82, 85, 88, 90, 93],
    hidVerify: 'optional',
  },
  {
    id: 'p7',
    title: 'Radisson Blu Anchorage — Club Room',
    location: 'Victoria Island, Lagos',
    area: 'VI',
    price: 95000,
    priceUnit: 'night',
    rating: 4.6,
    reviews: 340,
    beds: 1,
    baths: 1,
    type: 'hotel',
    verified: true,
    image: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800&q=80',
    ],
    description: 'Business-class hotel room with club lounge access and harbour views. No HID required to book.',
    amenities: ['Club Lounge', 'Breakfast', 'WiFi', 'Gym'],
    landlord: 'Radisson Blu',
    ownershipVerified: true,
    documentsVerified: true,
    rentHistory: [68, 70, 72, 74, 76, 78, 80, 81],
    hidVerify: 'off',
  },
  {
    id: 'p8',
    title: 'Surulere Compact 2-Bed',
    location: 'Surulere, Lagos',
    area: 'Surulere',
    price: 1200000,
    priceUnit: 'year',
    rating: 4.2,
    reviews: 28,
    beds: 2,
    baths: 2,
    type: 'apartment',
    verified: false,
    image: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800&q=80',
    ],
    description: 'Affordable 2-bed flat near National Stadium. Pending full document verification.',
    amenities: ['Water', 'Parking', 'Security'],
    landlord: 'Ibrahim Musa',
    ownershipVerified: false,
    documentsVerified: false,
    rentHistory: [40, 42, 45, 48, 50, 52, 55, 58],
    hidVerify: 'off',
  },
];

export const ARTISANS: Artisan[] = [
  {
    id: 'a1',
    name: 'Kunle Plumbing Co.',
    category: 'Plumbing',
    rating: 4.9,
    jobs: 312,
    priceFrom: 15000,
    verified: true,
    area: 'Lekki',
    image: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=400&q=80',
  },
  {
    id: 'a2',
    name: 'SparkRight Electricals',
    category: 'Electrical',
    rating: 4.8,
    jobs: 245,
    priceFrom: 20000,
    verified: true,
    area: 'VI',
    image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=400&q=80',
  },
  {
    id: 'a3',
    name: 'CleanQueens Lagos',
    category: 'Cleaning',
    rating: 4.7,
    jobs: 520,
    priceFrom: 12000,
    verified: true,
    area: 'Ikeja',
    image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400&q=80',
  },
  {
    id: 'a4',
    name: 'FixIt Fast Repairs',
    category: 'Repairs',
    rating: 4.6,
    jobs: 189,
    priceFrom: 10000,
    verified: true,
    area: 'Yaba',
    image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400&q=80',
  },
  {
    id: 'a5',
    name: 'AquaFlow Experts',
    category: 'Plumbing',
    rating: 4.5,
    jobs: 98,
    priceFrom: 18000,
    verified: true,
    area: 'Lekki',
    image: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=400&q=80',
  },
  {
    id: 'a6',
    name: 'WattWise Electric',
    category: 'Electrical',
    rating: 4.4,
    jobs: 156,
    priceFrom: 25000,
    verified: false,
    area: 'Surulere',
    image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80',
  },
];

export const BOOKINGS: Booking[] = [
  {
    id: 'b1',
    propertyId: 'p2',
    propertyTitle: 'Victoria Island Waterfront Flat',
    location: 'Victoria Island, Lagos',
    checkIn: '2026-10-05',
    checkOut: '2026-10-08',
    amount: 255000,
    status: 'upcoming',
    image: 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=400&q=80',
  },
  {
    id: 'b2',
    propertyId: 'p3',
    propertyTitle: 'Eko Hotels & Suites — Deluxe Room',
    location: 'Victoria Island, Lagos',
    checkIn: '2026-09-12',
    checkOut: '2026-09-14',
    amount: 240000,
    status: 'completed',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400&q=80',
  },
  {
    id: 'b3',
    propertyId: 'p1',
    propertyTitle: 'Lekki Phase 1 Luxury Apartment',
    location: 'Lekki Phase 1, Lagos',
    checkIn: '2026-01-01',
    checkOut: '2026-12-31',
    amount: 4500000,
    status: 'confirmed',
    image: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=400&q=80',
  },
];

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export function priceLabel(p: Property): string {
  const unit = p.priceUnit === 'night' ? '/night' : p.priceUnit === 'month' ? '/mo' : '/yr';
  return `${formatNaira(p.price)}${unit}`;
}

export function getProperty(id: string): Property | undefined {
  return PROPERTIES.find((p) => p.id === id);
}

export function getPropertyHidVerify(p: Property): HidVerifyMode {
  return resolveHidVerify(p.type, p.hidVerify);
}
