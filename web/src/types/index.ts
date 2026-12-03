export interface UserDto {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  profileImageUrl?: string;
  isActive: boolean;
  roles: string[];
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresAtUtc: string;
  user: UserDto;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface OrderDto {
  id: string;
  orderNumber: string;
  trackingNumber: string;
  customerId: string;
  customerName: string;
  pickupAddress: string;
  deliveryAddress: string;
  status: number;
  priority: number;
  expectedDeliveryDateUtc: string;
  totalAmount: number;
  specialInstructions?: string;
  createdAtUtc: string;
}

export interface DriverDto {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  licenseNumber: string;
  licenseExpiryUtc: string;
  isAvailable: boolean;
  isActive: boolean;
  assignedVehicleId?: string;
  assignedVehicleReg?: string;
}

export interface VehicleDto {
  id: string;
  registrationNumber: string;
  make: string;
  model: string;
  vehicleType: string;
  capacityKg: number;
  status: number;
  isActive: boolean;
}

export interface DeliveryDto {
  id: string;
  orderId: string;
  orderNumber: string;
  trackingNumber: string;
  customerName: string;
  customerPhone?: string;
  pickupAddress: string;
  deliveryAddress: string;
  status: number;
  scheduledDateUtc: string;
  pickedUpAtUtc?: string;
  completedAtUtc?: string;
  failureReason?: string;
  driverId?: string;
  driverName?: string;
  vehicleId?: string;
  vehicleRegistration?: string;
}

export interface DriverLocationDto {
  driverId: string;
  driverName: string;
  deliveryId?: string;
  latitude: number;
  longitude: number;
  recordedAtUtc: string;
}

export interface DashboardReportDto {
  totalOrders: number;
  pendingDeliveries: number;
  activeDeliveries: number;
  completedDeliveries: number;
  failedDeliveries: number;
  availableDrivers: number;
  driversOnDelivery: number;
}

export interface DailyDeliveryPointDto {
  date: string;
  delivered: number;
  failed: number;
}

export interface DeliveryAnalyticsDto {
  totalDeliveries: number;
  completedDeliveries: number;
  failedDeliveries: number;
  successRatePercent: number;
  dailySeries: DailyDeliveryPointDto[];
}

export interface DeliveryEventDto {
  id: string;
  status: number;
  notes?: string;
  createdAtUtc: string;
}

export interface ProofOfDeliveryDto {
  id: string;
  deliveryId: string;
  photoUrl?: string;
  signatureUrl?: string;
  recipientName?: string;
  notes?: string;
  latitude?: number;
  longitude?: number;
  deliveredAtUtc: string;
}

export interface CustomerDto {
  id: string;
  userId?: string;
  companyName: string;
  contactName: string;
  email: string;
  phoneNumber: string;
  isActive: boolean;
}

export interface PublicTrackingEventDto {
  status: number;
  milestoneLabel: string;
  createdAtUtc: string;
}

export interface PublicTrackingDto {
  trackingNumber: string;
  orderNumber: string;
  status: number;
  pickupArea: string;
  dropoffArea: string;
  scheduledDateUtc: string;
  pickedUpAtUtc?: string;
  completedAtUtc?: string;
  events: PublicTrackingEventDto[];
}

export interface SuggestedAssignmentDto {
  orderId: string;
  driverId: string;
  driverName: string;
  vehicleId: string;
  vehicleRegistration: string;
  vehicleCapacityKg: number;
  orderTotalWeightKg: number;
  reason: string;
}

export interface FleetComplianceAlertDto {
  type: string;
  severity: 'warning' | 'danger' | string;
  entityId: string;
  title: string;
  detail: string;
  dueDateUtc?: string;
}

export interface NotificationDto {
  id: string;
  title: string;
  message: string;
  type: number;
  isRead: boolean;
  relatedDeliveryId?: string;
  createdAtUtc: string;
}

export interface AuditLogDto {
  id: string;
  userId?: string;
  userEmail?: string;
  action: string;
  entityName: string;
  entityId?: string;
  details?: string;
  ipAddress?: string;
  createdAtUtc: string;
}
