import apiClient from './api';
import {
  LoginRequest,
  LoginResponse,
  User,
  PaginatedResponse,
  Ticket,
  Vendor,
  Contract,
  SiteLocation,
  Instrument,
  TenderType,
  SLAProfile,
  PenaltyCalculation,
  Notification,
  DashboardStats,
  SiteVisit,
} from '@/types';

export const authApi = {
  login: (data: LoginRequest) => apiClient.post<LoginResponse>('/auth/login', data),
  refresh: (refreshToken: string) => apiClient.post('/auth/refresh', { refreshToken }),
  logout: (refreshToken: string) => apiClient.post('/auth/logout', { refreshToken }),
  me: () => apiClient.get<User>('/users/me'),
};

export const usersApi = {
  list: (params?: any) => apiClient.get<PaginatedResponse<User>>('/users', { params }),
  get: (id: string) => apiClient.get<User>(`/users/${id}`),
  create: (data: any) => apiClient.post<User>('/users', data),
  update: (id: string, data: any) => apiClient.put<User>(`/users/${id}`, data),
  getPendingTickets: (id: string) => apiClient.get<any[]>(`/users/${id}/pending-tickets`),
  switchContractor: (id: string, data: { newVendorId: string; reassignTicketsToUserId?: string }) => 
    apiClient.put(`/users/${id}/switch-contractor`, data),
  delete: (id: string) => apiClient.delete(`/users/${id}`),
};

export const vendorsApi = {
  list: (params?: any) => apiClient.get<PaginatedResponse<Vendor>>('/vendors', { params }),
  get: (id: string) => apiClient.get<Vendor>(`/vendors/${id}`),
  create: (data: any) => apiClient.post<Vendor>('/vendors', data),
  update: (id: string, data: any) => apiClient.put<Vendor>(`/vendors/${id}`, data),
  updateStatus: (id: string, status: string) => apiClient.patch(`/vendors/${id}/status`, { status }),
  getUsers: (id: string) => apiClient.get(`/vendors/${id}/users`),
  assignUser: (id: string, data: any) => apiClient.post(`/vendors/${id}/users`, data),
  removeUser: (id: string, userId: string) => apiClient.delete(`/vendors/${id}/users/${userId}`),
};

export const contractsApi = {
  list: (params?: any) => apiClient.get<PaginatedResponse<Contract>>('/contracts', { params }),
  get: (id: string) => apiClient.get<Contract>(`/contracts/${id}`),
  create: (data: any) => apiClient.post<Contract>('/contracts', data),
  update: (id: string, data: any) => apiClient.put<Contract>(`/contracts/${id}`, data),
  updateStatus: (id: string, status: string) => apiClient.patch(`/contracts/${id}/status`, { status }),
  addPenaltyRule: (id: string, data: any) => apiClient.post(`/contracts/${id}/penalty-rules`, data),
  updatePenaltyRule: (contractId: string, ruleId: string, data: any) => 
    apiClient.put(`/contracts/${contractId}/penalty-rules/${ruleId}`, data),
  deletePenaltyRule: (contractId: string, ruleId: string) => 
    apiClient.delete(`/contracts/${contractId}/penalty-rules/${ruleId}`),
  getPenalties: (id: string) => apiClient.get(`/contracts/${id}/penalties`),
  getUsers: (id: string) => apiClient.get(`/contracts/${id}/users`),
  assignUser: (id: string, data: any) => apiClient.post(`/contracts/${id}/users`, data),
  removeUser: (id: string, userId: string) => apiClient.delete(`/contracts/${id}/users/${userId}`),
  getStages: (id: string) => apiClient.get(`/contracts/${id}/stages`),
  createStage: (contractId: string, data: any) => apiClient.post(`/contracts/${contractId}/stages`, data),
  updateStage: (contractId: string, stageId: string, data: any) => apiClient.put(`/contracts/${contractId}/stages/${stageId}`, data),
  deleteStage: (contractId: string, stageId: string) => apiClient.delete(`/contracts/${contractId}/stages/${stageId}`),
  getTransitions: (id: string) => apiClient.get(`/contracts/${id}/stages/transitions`),
  createTransition: (contractId: string, data: any) => apiClient.post(`/contracts/${contractId}/stages/transitions`, data),
  updateTransition: (contractId: string, transitionId: string, data: any) => apiClient.put(`/contracts/${contractId}/stages/transitions/${transitionId}`, data),
  deleteTransition: (contractId: string, transitionId: string) => apiClient.delete(`/contracts/${contractId}/stages/transitions/${transitionId}`),
  getAvailableTransitions: (contractId: string, ticketId: string) => apiClient.get(`/contracts/${contractId}/stages/tickets/${ticketId}/available`),
  startTicketStage: (contractId: string, ticketId: string, data: { transitionKey: string; stageKey: string; inputValue?: string }) => 
    apiClient.post(`/contracts/${contractId}/stages/tickets/${ticketId}/start`, data),
  getTicketStages: (contractId: string, ticketId: string) => apiClient.get(`/contracts/${contractId}/stages/tickets/${ticketId}/stages`),
};

export const ticketsApi = {
  list: (params?: any) => apiClient.get<PaginatedResponse<Ticket>>('/tickets', { params }),
  get: (id: string) => apiClient.get<Ticket>(`/tickets/${id}`),
  create: (data: any) => apiClient.post<Ticket>('/tickets', data),
  update: (id: string, data: any) => apiClient.put<Ticket>(`/tickets/${id}`, data),
  transitionStatus: (id: string, data: { status: string; reason?: string; assignedFieldEngineerId?: string }) =>
    apiClient.patch<Ticket>(`/tickets/${id}/status`, data),
  pauseSla: (id: string, pauseReason: string) => apiClient.post(`/tickets/${id}/pause-sla`, { pauseReason }),
  resumeSla: (id: string, resumeReason?: string) => apiClient.post(`/tickets/${id}/resume-sla`, { resumeReason }),
  getSlaTimers: (id: string) => apiClient.get(`/tickets/${id}/sla-timers`),
  getSlaEvents: (id: string, params?: any) => apiClient.get(`/tickets/${id}/sla-events`, { params }),
  getAssignmentHistory: (id: string) => apiClient.get(`/tickets/${id}/assignment-history`),
  dashboard: () => apiClient.get<DashboardStats>('/tickets/dashboard'),
};

export const sitesApi = {
  list: (params?: any) => apiClient.get<PaginatedResponse<SiteLocation>>('/sites', { params }),
  get: (id: string) => apiClient.get<SiteLocation>(`/sites/${id}`),
  create: (data: any) => apiClient.post<SiteLocation>('/sites', data),
  update: (id: string, data: any) => apiClient.put<SiteLocation>(`/sites/${id}`, data),
  nearby: (lat: number, lng: number, radius?: number) =>
    apiClient.get('/sites/nearby', { params: { lat, lng, radius } }),
};

export const instrumentsApi = {
  list: (params?: any) => apiClient.get<PaginatedResponse<Instrument>>('/instruments', { params }),
  get: (id: string) => apiClient.get<Instrument>(`/instruments/${id}`),
  create: (data: any) => apiClient.post<Instrument>('/instruments', data),
  update: (id: string, data: any) => apiClient.put<Instrument>(`/instruments/${id}`, data),
  history: (id: string) => apiClient.get(`/instruments/${id}/history`),
};

export const tenderTypesApi = {
  list: (params?: any) => apiClient.get<PaginatedResponse<TenderType>>('/tender-types', { params }),
  get: (id: string) => apiClient.get<TenderType>(`/tender-types/${id}`),
  create: (data: any) => apiClient.post<TenderType>('/tender-types', data),
  update: (id: string, data: any) => apiClient.put<TenderType>(`/tender-types/${id}`, data),
};

export const slaProfilesApi = {
  list: (params?: any) => apiClient.get<PaginatedResponse<SLAProfile>>('/sla-profiles', { params }),
  get: (id: string) => apiClient.get<SLAProfile>(`/sla-profiles/${id}`),
  create: (data: any) => apiClient.post<SLAProfile>('/sla-profiles', data),
  update: (id: string, data: any) => apiClient.put<SLAProfile>(`/sla-profiles/${id}`, data),
  createDimension: (id: string, data: any) => apiClient.post(`/sla-profiles/${id}/dimensions`, data),
  updateDimension: (dimensionId: string, data: any) => apiClient.put(`/sla-profiles/dimensions/${dimensionId}`, data),
  deleteDimension: (dimensionId: string) => apiClient.delete(`/sla-profiles/dimensions/${dimensionId}`),
};

export const penaltiesApi = {
  list: (params?: any) => apiClient.get<PaginatedResponse<PenaltyCalculation>>('/penalties', { params }),
  get: (id: string) => apiClient.get<PenaltyCalculation>(`/penalties/${id}`),
  review: (id: string, data: { status: string; remarks?: string }) => apiClient.post(`/penalties/${id}/review`, data),
  waive: (id: string, data: { waiverReason: string; remarks?: string }) => apiClient.post(`/penalties/${id}/waive`, data),
  calculate: (ticketId: string) => apiClient.post(`/penalties/calculate/${ticketId}`),
  aggregate: (params?: any) => apiClient.get('/penalties/aggregate', { params }),
};

export const notificationsApi = {
  list: (params?: any) => apiClient.get('/notifications', { params }),
  markRead: (id: string) => apiClient.patch(`/notifications/${id}/read`),
  markAllRead: () => apiClient.patch('/notifications/read-all'),
};

export const dashboardApi = {
  stats: () => apiClient.get<DashboardStats>('/dashboard/stats'),
};

export const workingHoursProfilesApi = {
  list: (params?: any) => apiClient.get<PaginatedResponse<any>>('/working-hours-profiles', { params }),
  get: (id: string) => apiClient.get<any>(`/working-hours-profiles/${id}`),
  create: (data: any) => apiClient.post<any>('/working-hours-profiles', data),
  update: (id: string, data: any) => apiClient.put<any>(`/working-hours-profiles/${id}`, data),
  delete: (id: string) => apiClient.delete(`/working-hours-profiles/${id}`),
};

export const reportsApi = {
  slaBreach: (params?: any) => apiClient.get('/reports/sla-breach', { params }),
  penaltySummary: (params?: any) => apiClient.get('/reports/penalty-summary', { params }),
  vendorPerformance: (params?: any) => apiClient.get('/reports/vendor-performance', { params }),
};

export const siteVisitsApi = {
  list: (params?: any) => apiClient.get<PaginatedResponse<SiteVisit>>('/site-visits', { params }),
  get: (id: string) => apiClient.get<SiteVisit>(`/site-visits/${id}`),
  create: (data: any) => apiClient.post<SiteVisit>('/site-visits', data),
  update: (id: string, data: any) => apiClient.put<SiteVisit>(`/site-visits/${id}`, data),
  checkIn: (id: string, data: any) => apiClient.post(`/site-visits/${id}/check-in`, data),
  checkOut: (id: string, data: any) => apiClient.post(`/site-visits/${id}/check-out`, data),
};

export const proofApi = {
  upload: (formData: FormData) =>
    apiClient.post('/proof/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  list: (ticketId: string) => apiClient.get(`/proof/ticket/${ticketId}`),
  get: (id: string) => apiClient.get(`/proof/${id}`),
};
