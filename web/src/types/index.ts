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
