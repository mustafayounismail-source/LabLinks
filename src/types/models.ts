import type { Timestamp } from 'firebase/firestore';

export const ADMIN_EMAIL = 'mustafayounismail@gmail.com';

export type UserRole = 'clinic' | 'lab' | 'admin';

export type LabImageKey = 'hero' | 'desk' | 'crown' | 'qc' | 'none';

export type AppTab =
  | 'overview'
  | 'labs'
  | 'market'
  | 'jobs'
  | 'orders'
  | 'messages'
  | 'notifications'
  | 'admin';

export type OrderStatus =
  | 'submitted'
  | 'accepted'
  | 'in_fabrication'
  | 'quality_check'
  | 'dispatched'
  | 'delivered'
  | 'cancelled';

export type RestorationType =
  | 'Zirconia Crown'
  | 'E-max Veneer'
  | 'PFM Bridge'
  | 'Implant Abutment'
  | 'Partial Denture'
  | 'Night Guard'
  | 'Orthodontic Aligner'
  | 'Full Arch Prosthesis';

export type ArchOption = 'Upper' | 'Lower' | 'Both';
export type PriorityOption = 'Standard' | 'Urgent';

export type NotificationType =
  | 'order_created'
  | 'order_status'
  | 'new_message'
  | 'lab_verified'
  | 'system';

export interface Region {
  id: string;
  name: string;
  country: string;
  code: string;
  coverageNotes: string;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  regionId: string;
  regionName: string;
  organizationId: string;
  organizationName: string;
  phone: string;
  whatsapp?: string;
  onboarded: boolean;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DentalLab {
  id: string;
  ownerUid: string;
  name: string;
  regionId: string;
  regionName: string;
  city: string;
  licenseNumber: string;
  specialties: string[];
  turnaroundDays: number;
  startingPrice: number;
  currency: string;
  description: string;
  imageKey: LabImageKey;
  isVerified: boolean;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DentalClinic {
  id: string;
  ownerUid: string;
  name: string;
  dentistName: string;
  regionId: string;
  regionName: string;
  city: string;
  licenseNumber: string;
  practiceType: string;
  isVerified: boolean;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface LabOrder {
  id: string;
  orderNumber: string;
  clinicUid: string;
  clinicName: string;
  dentistName: string;
  labId: string;
  labOwnerUid: string;
  labName: string;
  regionId: string;
  regionName: string;
  patientRef: string;
  restorationType: RestorationType;
  material: string;
  shade: string;
  arch: ArchOption;
  teeth: string[];
  units: number;
  priority: PriorityOption;
  dueDate: string;
  estimatedPrice: number;
  notes: string;
  labNotes: string;
  status: OrderStatus;
  trackingCode: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface OrderEvent {
  id?: string;
  orderId: string;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
  status: OrderStatus;
  message: string;
  createdAt?: Timestamp | null;
}

export interface Conversation {
  id: string;
  clinicUid: string;
  clinicName: string;
  labId: string;
  labOwnerUid: string;
  labName: string;
  regionName: string;
  orderId: string;
  orderNumber: string;
  lastMessage: string;
  lastSenderUid: string;
  lastMessageAt?: Timestamp | null;
  clinicUnread: number;
  labUnread: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ChatMessage {
  id?: string;
  conversationId: string;
  senderUid: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  orderRef: string;
  createdAt?: Timestamp | null;
}

export interface AppNotification {
  id: string;
  recipientUid: string;
  senderUid: string;
  type: NotificationType;
  title: string;
  body: string;
  linkTab: AppTab;
  targetId: string;
  isRead: boolean;
  createdAt?: Timestamp | null;
}

export interface LabPriceItem {
  id: string;
  labId: string;
  restorationType: RestorationType;
  price: number;
  currency: string;
  turnaroundDays: number;
  material: string;
  notes: string;
  available: boolean;
  updatedAt?: Timestamp | null;
}

export interface LabGalleryPhoto {
  id: string;
  labId: string;
  ownerUid: string;
  title: string;
  caption: string;
  category: RestorationType;
  imageUrl: string;
  createdAt?: Timestamp | null;
}

export type MarketSection = 'clinic_equipment' | 'lab_equipment';
export type MarketCondition = 'new' | 'like_new' | 'good' | 'fair' | 'for_parts';
export type MarketListingStatus = 'active' | 'sold' | 'hidden';
export type MarketReportReason =
  | 'prohibited_item'
  | 'misleading'
  | 'scam_fraud'
  | 'wrong_category'
  | 'duplicate'
  | 'other';
export type MarketReportStatus = 'open' | 'reviewed' | 'dismissed' | 'removed';

export interface MarketListing {
  id: string;
  ownerUid: string;
  ownerName: string;
  ownerRole: UserRole;
  section: MarketSection;
  title: string;
  category: string;
  brand: string;
  condition: MarketCondition;
  price: number;
  currency: string;
  location: string;
  description: string;
  phone: string;
  whatsapp: string;
  photos: string[];
  status: MarketListingStatus;
  policyAccepted: boolean;
  moderationNote: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface MarketFavorite {
  listingId: string;
  ownerUid: string;
  createdAt?: Timestamp | null;
}

export interface MarketReport {
  id: string;
  listingId: string;
  listingTitle: string;
  listingOwnerUid: string;
  reporterUid: string;
  reporterName: string;
  reason: MarketReportReason;
  details: string;
  status: MarketReportStatus;
  adminNote: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const MARKET_CLINIC_CATEGORIES = [
  'Dental Chairs & Units',
  'Handpieces & Micromotors',
  'X-Ray & Imaging',
  'Scalers & Curing Lights',
  'Sterilization & Autoclaves',
  'Compressors & Suction',
  'Endodontic Equipment',
  'Clinic Instruments & Devices',
] as const;

export const MARKET_LAB_CATEGORIES = [
  'CAD/CAM & Milling',
  '3D Printers & Scanners',
  'Ceramic & Sintering Furnaces',
  'Model Trimmers & Vibrators',
  'Vacuum Mixers & Sandblasters',
  'Lab Motors & Handpieces',
  'Casting & Thermoforming',
  'Articulators & Lab Tools',
] as const;

export const MARKET_CONDITIONS: MarketCondition[] = [
  'new',
  'like_new',
  'good',
  'fair',
  'for_parts',
];

export const MARKET_REPORT_REASONS: MarketReportReason[] = [
  'prohibited_item',
  'misleading',
  'scam_fraud',
  'wrong_category',
  'duplicate',
  'other',
];

export const MARKET_PROHIBITED_TERMS = [
  'lidocaine',
  'articaine',
  'anesthetic',
  'anaesthetic',
  'antibiotic',
  'amoxicillin',
  'medication',
  'prescription drug',
  'patient record',
  'patient file',
  'patient data',
  'medical waste',
  'sharps waste',
  'mercury waste',
  'botox',
  'filler',
  'مخدر',
  'ليدوكائين',
  'أدوية',
  'دواء',
  'مضاد حيوي',
  'سجل مريض',
  'ملفات مرضى',
  'بيانات مرضى',
  'نفايات طبية',
  'فيلر',
  'بوتوكس',
];

export function findProhibitedMarketTerm(text: string): string | null {
  const lower = text.toLowerCase();
  for (const term of MARKET_PROHIBITED_TERMS) {
    if (lower.includes(term.toLowerCase())) {
      return term;
    }
  }
  return null;
}

export function sanitizeTelHref(raw: string): string {
  const cleaned = raw.replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : '';
}

export function sanitizeWhatsAppHref(raw: string, message?: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${query}`;
}

export const LAB_IMAGE_MAP: Record<Exclude<LabImageKey, 'none'>, string> = {
  hero: '/src/assets/images/hero_dental_lab_1797781096806.jpg',
  desk: '/src/assets/images/dental_clinic_desk_1797781098114.jpg',
  crown: '/src/assets/images/zirconia_crown_craft_1797781098044.jpg',
  qc: '/src/assets/images/lab_technician_qc_1797781097142.jpg',
};

export const RESTORATION_TYPES: RestorationType[] = [
  'Zirconia Crown',
  'E-max Veneer',
  'PFM Bridge',
  'Implant Abutment',
  'Partial Denture',
  'Night Guard',
  'Orthodontic Aligner',
  'Full Arch Prosthesis',
];

export const RESTORATION_DEFAULTS: Record<
  RestorationType,
  { material: string; priceMultiplier: number }
> = {
  'Zirconia Crown': { material: 'Multilayer Zirconia', priceMultiplier: 1.0 },
  'E-max Veneer': { material: 'Lithium Disilicate (E-max)', priceMultiplier: 1.15 },
  'PFM Bridge': { material: 'Porcelain Fused to Metal', priceMultiplier: 0.95 },
  'Implant Abutment': { material: 'Custom Titanium Base', priceMultiplier: 1.35 },
  'Partial Denture': { material: 'Cobalt-Chrome / Acrylic', priceMultiplier: 1.2 },
  'Night Guard': { material: 'Dual-Laminate PMMA', priceMultiplier: 0.65 },
  'Orthodontic Aligner': { material: 'Medical PETG Clear Sheet', priceMultiplier: 0.85 },
  'Full Arch Prosthesis': { material: 'Monolithic Hybrid Zirconia', priceMultiplier: 4.5 },
};

export const LAB_SPECIALTIES = [
  'Zirconia & Ceramics',
  'Veneers & Esthetics',
  'Implants & Abutments',
  'Fixed Bridges',
  'Removable Prosthetics',
  'Orthodontics',
  'CAD/CAM Milling',
  'Night Guards & Splints',
];

export const VITA_SHADES = [
  'BL1', 'BL2', 'BL3',
  'A1', 'A2', 'A3', 'A3.5', 'A4',
  'B1', 'B2', 'B3', 'B4',
  'C1', 'C2', 'C3', 'C4',
  'D2', 'D3', 'D4',
];

export const ORDER_FLOW_STEPS: OrderStatus[] = [
  'submitted',
  'accepted',
  'in_fabrication',
  'quality_check',
  'dispatched',
  'delivered',
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; textClass: string; barClass: string; next?: OrderStatus }
> = {
  submitted: {
    label: 'Submitted',
    textClass: 'text-slate-700',
    barClass: 'bg-slate-500',
    next: 'accepted',
  },
  accepted: {
    label: 'Accepted',
    textClass: 'text-sky-700',
    barClass: 'bg-sky-600',
    next: 'in_fabrication',
  },
  in_fabrication: {
    label: 'In fabrication',
    textClass: 'text-teal-700',
    barClass: 'bg-teal-600',
    next: 'quality_check',
  },
  quality_check: {
    label: 'Quality check',
    textClass: 'text-amber-700',
    barClass: 'bg-amber-600',
    next: 'dispatched',
  },
  dispatched: {
    label: 'Dispatched',
    textClass: 'text-indigo-700',
    barClass: 'bg-indigo-600',
    next: 'delivered',
  },
  delivered: {
    label: 'Delivered',
    textClass: 'text-emerald-700',
    barClass: 'bg-emerald-600',
  },
  cancelled: {
    label: 'Cancelled',
    textClass: 'text-rose-700',
    barClass: 'bg-rose-600',
  },
};

export const FDI_UPPER_TEETH = [
  '18', '17', '16', '15', '14', '13', '12', '11',
  '21', '22', '23', '24', '25', '26', '27', '28',
];

export const FDI_LOWER_TEETH = [
  '48', '47', '46', '45', '44', '43', '42', '41',
  '31', '32', '33', '34', '35', '36', '37', '38',
];

export function formatTimestamp(ts?: Timestamp | null): string {
  if (!ts) return 'Just now';
  try {
    const d = ts.toDate();
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return 'Just now';
  }
}

export function formatRelativeTime(ts?: Timestamp | null): string {
  if (!ts) return 'Now';
  try {
    const diffMs = Date.now() - ts.toDate().getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return formatTimestamp(ts);
  } catch {
    return 'Now';
  }
}

export function formatMoney(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `$${Math.round(amount)}`;
  }
}

export function slugId(prefix: string, raw?: string): string {
  const clean = (raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  const rand = Math.random().toString(36).slice(2, 8);
  const base = clean ? `${prefix}_${clean}_${rand}` : `${prefix}_${Date.now().toString(36)}_${rand}`;
  return base.slice(0, 120);
}

export function priceItemIdForType(type: RestorationType): string {
  return `prc_${type
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')}`;
}

export type JobPostType = 'offering' | 'seeking';
export type JobEmploymentType = 'full_time' | 'part_time' | 'freelance' | 'internship';
export type JobExperienceLevel = 'entry' | '1_3_years' | '3_5_years' | '5_plus_years';
export type JobPostStatus = 'open' | 'closed';

export const JOB_ROLE_CATEGORIES = [
  'General Dentist',
  'Specialist Dentist',
  'Dental Assistant',
  'Clinic Receptionist',
  'CAD/CAM Designer',
  'Ceramic Technician',
  'Dental Technician',
  'Ortho Technician',
  'Lab Manager',
  'Sales & Delivery',
  'Other',
] as const;

export const JOB_EMPLOYMENT_TYPES: JobEmploymentType[] = [
  'full_time',
  'part_time',
  'freelance',
  'internship',
];

export const JOB_EXPERIENCE_LEVELS: JobExperienceLevel[] = [
  'entry',
  '1_3_years',
  '3_5_years',
  '5_plus_years',
];

export interface JobPost {
  id: string;
  ownerUid: string;
  ownerName: string;
  ownerRole: UserRole;
  type: JobPostType;
  title: string;
  roleCategory: string;
  employmentType: JobEmploymentType;
  experience: JobExperienceLevel;
  location: string;
  salary: string;
  description: string;
  phone: string;
  whatsapp: string;
  email: string;
  status: JobPostStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export function sanitizeMailtoHref(raw: string): string | null {
  const trimmed = (raw || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return null;
  return `mailto:${encodeURIComponent(trimmed)}`;
}

