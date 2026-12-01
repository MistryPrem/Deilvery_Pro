import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import { mobileApi } from '../api/client';

export interface Coordinates {
  latitude: number;
  longitude: number;
  speedKmh?: number;
  heading?: number;
}

export async function requestLocationPermission(): Promise<boolean> {
  if (Platform.OS === 'ios') {
    Geolocation.requestAuthorization();
    return true;
  }

  try {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      {
        title: 'DeliveryPro Location Permission',
        message: 'DeliveryPro needs GPS access during active deliveries to share live route progress.',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      },
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

export async function getCurrentCoordinates(): Promise<Coordinates | null> {
  const allowed = await requestLocationPermission();
  if (!allowed) return null;

  return new Promise((resolve) => {
    Geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          speedKmh: pos.coords.speed != null && pos.coords.speed >= 0 ? pos.coords.speed * 3.6 : undefined,
          heading: pos.coords.heading != null && pos.coords.heading >= 0 ? pos.coords.heading : undefined,
        });
      },
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 },
    );
  });
}

export async function startActiveDeliveryTracking(
  deliveryId: string,
  onLocationSent?: (coords: Coordinates) => void,
): Promise<() => void> {
  const allowed = await requestLocationPermission();
  if (!allowed) return () => {};

  const watchId = Geolocation.watchPosition(
    async (pos) => {
      const coords: Coordinates = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        speedKmh: pos.coords.speed != null && pos.coords.speed >= 0 ? pos.coords.speed * 3.6 : undefined,
        heading: pos.coords.heading != null && pos.coords.heading >= 0 ? pos.coords.heading : undefined,
      };
      try {
        await mobileApi.post('/tracking/location', {
          deliveryId,
          latitude: coords.latitude,
          longitude: coords.longitude,
          speedKmh: coords.speedKmh,
          heading: coords.heading,
          recordedAtUtc: new Date().toISOString(),
        });
        onLocationSent?.(coords);
      } catch {
        // Ignore transient network drops while watching; next GPS tick will retry
      }
    },
    () => {},
    {
      enableHighAccuracy: true,
      distanceFilter: 25,
      interval: 10000,
      fastestInterval: 5000,
    },
  );

  return () => {
    Geolocation.clearWatch(watchId);
  };
}
