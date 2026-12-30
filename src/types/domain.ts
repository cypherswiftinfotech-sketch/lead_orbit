export interface UserProfile {
  id: string;
  slug?: string | null;
  name: string;
  email: string;
  companyName: string | null;
  role: string;
  isAdmin?: boolean;
  market: string;
  city: string;
  phone?: string | null;
  address?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  headline?: string | null;
  website?: string | null;
  showPhonePublic?: boolean;
  showEmailPublic?: boolean;
  isPublicProfileActive?: boolean;
  verificationDocType?: string | null;
  verificationDocUrl?: string | null;
  verificationStatus?: string;
  verificationNote?: string | null;
}

export interface ServiceListingItem {
  id: string;
  slug?: string | null;
  ownerId: string;
  title: string;
  companyName: string;
  segment: string;
  audience: string;
  market: string;
  city: string;
  state: string | null;
  address?: string | null;
  postalCode?: string | null;
  serviceAreas?: string | null;
  businessHours?: string | null;
  yearsInBusiness?: number | null;
  profileScore?: number;
  keywords: string;
  description: string;
  priceRange: string;
  responseTime: string;
  contactPhone: string | null;
  contactEmail: string | null;
  website: string | null;
  imageUrl?: string | null;
  isVerified: boolean;
  isFeatured?: boolean;
  viewCount?: number;
  packagesJson?: string | null;
  warrantyBadge?: string | null;
  galleryUrlsJson?: string | null;
  avgResponseMinutes?: number | null;
  rating: number;
  reviewCount: number;
  _rankBreakdown?: {
    total: number;
    relevance: number;
    distance: number;
    prominence: number;
    completeness: number;
  };
  owner: { id: string; slug?: string | null; name: string; companyName: string | null };
  _count: { enquiries: number };
}

export interface EventItem {
  id: string;
  organizerId: string;
  title: string;
  mode: string;
  market: string;
  city: string;
  venueOrLink: string;
  category: string;
  keywords: string;
  description: string;
  startAt: string;
  endAt: string;
  capacity: number;
  ticketPrice: number;
  currency: string;
  organizer: { id: string; name: string; companyName: string | null };
  _count: { registrations: number };
}

export interface ResaleOfferItem {
  id: string;
  resellerId: string;
  title: string;
  makerName: string;
  offerType: string;
  audience: string;
  market: string;
  city: string;
  keywords: string;
  description: string;
  priceLabel: string;
  commissionOrMargin: string | null;
  reseller: { id: string; name: string; companyName: string | null };
  _count: { enquiries: number };
}

export interface ReferralHopItem {
  id: string;
  fromUserId: string;
  toUserId: string | null;
  toName: string;
  toEmail: string;
  note: string | null;
  createdAt: string;
}

export interface ReferralItem {
  id: string;
  title: string;
  requirement: string;
  segment: string;
  market: string;
  city: string;
  keywords: string;
  creatorId: string;
  assigneeId: string | null;
  rewardType: string;
  rewardValue: string;
  status: string;
  creator: { id: string; name: string; companyName: string | null };
  assignee: { id: string; name: string; companyName: string | null } | null;
  hops: ReferralHopItem[];
}

export interface DirectoryBusinessItem {
  id: string;
  source: string;
  externalId: string;
  name: string;
  slug: string | null;
  categorySlug: string;
  subCategory: string | null;
  audience: string;
  market: string;
  city: string;
  area: string | null;
  address: string | null;
  phone: string | null;
  website: string | null;
  email: string | null;
  lat: number | null;
  lng: number | null;
  openingHours: string | null;
  claimStatus: string;
  claimedByUserId: string | null;
  convertedListingId: string | null;
}

export interface SearchResponse {
  listings: ServiceListingItem[];
  events: EventItem[];
  resales: ResaleOfferItem[];
  referrals: ReferralItem[];
  directoryBusinesses?: DirectoryBusinessItem[];
  counts: {
    listings: number;
    events: number;
    resales: number;
    referrals: number;
    directoryBusinesses?: number;
    total: number;
  };
}
