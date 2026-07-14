export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  avatarUrl?: string;
  isActive: boolean;
  userType?: 'ORGANIZATION' | 'CONTRACTOR';
  roles: { id: string; role: UserRoleType }[];
  contractorUsers?: { id: string; userId: string; vendorId: string; isManager: boolean; vendor: Vendor }[];
  createdAt: string;
}

export type UserRoleType =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'MANAGER'
  | 'FIELD_ENGINEER'
  | 'VIEWER';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  description?: string;
  status: TicketStatus;
  priority: Priority;
  contractId: string;
  vendorId?: string;
  siteLocationId?: string;
  assignedFieldEngineerId?: string;
  failureType?: FailureType;
  failureTimestamp?: string;
  slaProfileId?: string;
  slaStatus: SlaStatus;
  isSlaPaused: boolean;
  pauseReason?: string;
  totalPauseDuration: number;
  resolutionTime?: string;
  rootCause?: string;
  correctiveAction?: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  contract?: any;
  vendor?: any;
  siteLocation?: any;
  assignedFieldEngineer?: any;
  createdBy?: any;
  instruments?: any[];
  slaTimers?: SlaTimer[];
  siteVisits?: any[];
  proofEvidences?: any[];
  slaEventLogs?: any[];
  ticketPenalties?: any[];
  _count?: {
    siteVisits: number;
    proofEvidences: number;
    slaTimers: number;
  };
}

export type TicketStatus =
  | 'NEW'
  | 'ASSIGNED'
  | 'SITE_VISIT_STARTED'
  | 'UNDER_RECTIFICATION'
  | 'WAITING'
  | 'RESOLVED'
  | 'VERIFIED'
  | 'CLOSED';

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type FailureType =
  | 'DEVICE_FAILURE'
  | 'COMMUNICATION_FAILURE'
  | 'POWER_FAILURE'
  | 'OTHER';
export type SlaStatus = 'ON_TRACK' | 'WARNING' | 'BREACHED';

export interface SlaTimer {
  id: string;
  ticketId: string;
  slaDimension: string;
  targetHours: number;
  elapsedHours: number;
  remainingHours: number;
  status: 'ON_TRACK' | 'WARNING' | 'BREACHED';
  isPaused: boolean;
  startedAt: string;
  pausedAt?: string;
  lastUpdatedAt: string;
}

export interface Vendor {
  id: string;
  vendorCode: string;
  vendorName: string;
  vendorType: 'CONTRACTOR' | 'OEM' | 'SUPPLIER';
  status: 'ACTIVE' | 'INACTIVE' | 'BLACKLISTED';
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  panNumber?: string;
  gstNumber?: string;
  bankAccount?: string;
  ifscCode?: string;
  createdAt: string;
  updatedAt: string;
  contractorUsers?: { id: string; userId: string; isManager: boolean; user: User }[];
  _count?: { contracts: number; tickets: number };
}

export interface Contract {
  id: string;
  contractNumber: string;
  contractName: string;
  vendorId: string;
  tenderTypeId: string;
  startDate: string;
  endDate: string;
  contractValue?: number;
  status: 'DRAFT' | 'ACTIVE' | 'EXPIRED' | 'TERMINATED';
  slaProfileId?: string;
  workingHoursProfileId?: string;
  maxPenaltyCapPercent: number;
  description?: string;
  vendor?: Vendor;
  tenderType?: any;
  slaProfile?: any;
  workingHoursProfile?: any;
  sites?: any[];
  instruments?: any[];
  penaltyRules?: any[];
  contractUsers?: { id: string; userId: string; user: User }[];
  vendorShares?: { id: string; vendorId: string; sharePercent: number; isPrimary: boolean; vendor?: Vendor }[];
  _count?: { tickets: number; penaltyCalculations: number };
}

export interface SiteLocation {
  id: string;
  siteCode: string;
  siteName: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  latitude: number;
  longitude: number;
  geoFenceRadius: number;
  contactPerson?: string;
  phone?: string;
  isActive: boolean;
  createdAt: string;
  _count?: { instruments: number; tickets: number };
}

export interface Instrument {
  id: string;
  instrumentCode: string;
  instrumentName: string;
  instrumentType: string;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  siteLocationId: string;
  installationDate?: string;
  warrantyExpiry?: string;
  equipmentCost?: number;
  status: string;
  siteLocation?: SiteLocation;
}

export interface TenderType {
  id: string;
  tenderCode: string;
  tenderName: string;
  description?: string;
  isActive: boolean;
}

export interface SLAProfile {
  id: string;
  profileName: string;
  description?: string;
  isActive: boolean;
  dimensions?: SLADimension[];
  _count?: { contracts: number };
}

export interface SLADimension {
  id: string;
  profileId: string;
  dimensionName: string;
  targetHours: number;
  calculationType: 'CALENDAR_HOURS' | 'WORKING_HOURS';
  warningPercent: number;
  sortOrder: number;
  isActive: boolean;
}

export interface PenaltyCalculation {
  id: string;
  penaltyNumber: string;
  ticketId: string;
  contractId: string;
  vendorId: string;
  billingCycle: string;
  calculationDate: string;
  status: 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'WAIVED' | 'REJECTED';
  totalPenaltyAmount: number;
  penaltyCapAmount: number;
  cappedPenaltyAmount: number;
  waiverAmount: number;
  finalPenaltyAmount: number;
  reviewedById?: string;
  reviewDate?: string;
  waiverReason?: string;
  remarks?: string;
  ticket?: Ticket;
  contract?: Contract;
  reviewedBy?: User;
  items?: PenaltyItem[];
  _count?: { items: number };
}

export interface PenaltyItem {
  id: string;
  penaltyCalculationId: string;
  penaltyCategory: string;
  description: string;
  calculationDetails?: any;
  quantity: number;
  rate: number;
  amount: number;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  channel: string;
  isRead: boolean;
  link?: string;
  metadata?: any;
  createdAt: string;
  readAt?: string;
}

export interface DashboardStats {
  kpis: {
    activeTickets: number;
    slaBreaches: number;
    pendingPenalties: number;
    fieldEngineersOnSite: number;
  };
  tickets: {
    new: number;
    assigned: number;
    inProgress: number;
    waiting: number;
    resolvedToday: number;
    closedThisMonth: number;
  };
  sla: {
    onTrack: number;
    warning: number;
    breached: number;
  };
  overview: {
    totalVendors: number;
    activeContracts: number;
    penaltiesThisMonth: number;
  };
  byPriority: { priority: string; count: number }[];
  byStatus: { status: string; count: number }[];
  recentTickets: Ticket[];
}

export interface SiteVisit {
  id: string;
  ticketId: string;
  engineerId: string;
  checkInTime?: string;
  checkOutTime?: string;
  checkInLat?: number;
  checkInLng?: number;
  checkOutLat?: number;
  checkOutLng?: number;
  isWithinGeofence?: boolean;
  geoOverrideReason?: string;
  workPerformed?: string;
  partsUsed?: string;
  nextAction?: string;
  remarks?: string;
  createdAt: string;
  ticket?: Ticket;
  engineer?: User;
  proofEvidences?: any[];
  _count?: { proofEvidences: number };
}
