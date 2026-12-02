import type { BadgeVariant } from '../components/customs/types';

export interface StatusMeta {
  label: string;
  variant: BadgeVariant;
}

export const ORDER_STATUS_META: Record<number, StatusMeta> = {
  1: { label: 'Pending', variant: 'info' },
  2: { label: 'Confirmed', variant: 'info' },
  3: { label: 'Assigned', variant: 'warning' },
  4: { label: 'In Transit', variant: 'warning' },
  5: { label: 'Delivered', variant: 'success' },
  6: { label: 'Cancelled', variant: 'danger' },
  7: { label: 'Failed', variant: 'danger' },
};

export const DELIVERY_STATUS_META: Record<number, StatusMeta> = {
  1: { label: 'Assigned', variant: 'info' },
  2: { label: 'Accepted', variant: 'info' },
  3: { label: 'Reached Pickup', variant: 'warning' },
  4: { label: 'Picked Up', variant: 'warning' },
  5: { label: 'In Transit', variant: 'warning' },
  6: { label: 'Reached Destination', variant: 'warning' },
  7: { label: 'Delivered', variant: 'success' },
  8: { label: 'Delivery Failed', variant: 'danger' },
  9: { label: 'Customer Unavailable', variant: 'danger' },
  10: { label: 'Address Issue', variant: 'danger' },
  11: { label: 'Package Damaged', variant: 'danger' },
  12: { label: 'Return Initiated', variant: 'warning' },
  13: { label: 'Returned', variant: 'danger' },
};

export const VEHICLE_STATUS_META: Record<number, StatusMeta> = {
  1: { label: 'Available', variant: 'success' },
  2: { label: 'In Use', variant: 'warning' },
  3: { label: 'Maintenance', variant: 'danger' },
  4: { label: 'Out of Service', variant: 'danger' },
};

export const ORDER_PRIORITY_META: Record<number, StatusMeta> = {
  1: { label: 'Low', variant: 'neutral' },
  2: { label: 'Normal', variant: 'info' },
  3: { label: 'High', variant: 'warning' },
  4: { label: 'Urgent', variant: 'danger' },
};

export function getOrderStatusMeta(status: number): StatusMeta {
  return ORDER_STATUS_META[status] ?? { label: `Status ${status}`, variant: 'neutral' };
}

export function getDeliveryStatusMeta(status: number): StatusMeta {
  return DELIVERY_STATUS_META[status] ?? { label: `Status ${status}`, variant: 'neutral' };
}

export function getVehicleStatusMeta(status: number): StatusMeta {
  return VEHICLE_STATUS_META[status] ?? { label: `Status ${status}`, variant: 'neutral' };
}

export function getOrderPriorityMeta(priority: number): StatusMeta {
  return ORDER_PRIORITY_META[priority] ?? { label: 'Normal', variant: 'info' };
}
