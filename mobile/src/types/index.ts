export interface UserDto {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  roles: string[];
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresAtUtc: string;
  user: UserDto;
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
  failureReason?: string;
}

export interface OfflineSyncEvent {
  id: string;
  deliveryId: string;
  status: number;
  notes?: string;
  latitude?: number;
  longitude?: number;
  idempotencyKey: string;
  createdAtUtc: string;
}
