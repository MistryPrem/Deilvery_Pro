import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import { getPalette } from '@shared/theme/tokens';
import type { RootState } from '../store';
import type { DeliveryDto } from '../types';
import { LoginScreen } from '../features/auth/LoginScreen';
import { DriverDashboardScreen } from '../features/dashboard/DriverDashboardScreen';
import { DeliveriesScreen } from '../features/deliveries/DeliveriesScreen';
import { DeliveryDetailScreen } from '../features/deliveries/DeliveryDetailScreen';

export type RootStackParamList = {
  Login: undefined;
  Dashboard: undefined;
  Deliveries: undefined;
  DeliveryDetail: { delivery: DeliveryDto };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  const isAuthenticated = useSelector((s: RootState) => s.auth.isAuthenticated);
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: palette.surface },
          headerTintColor: palette.text,
          headerTitleStyle: { fontWeight: '800' },
          contentStyle: { backgroundColor: palette.bg },
        }}
      >
        {!isAuthenticated ? (
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        ) : (
          <>
            <Stack.Screen name="Dashboard" component={DriverDashboardScreen} options={{ title: 'DeliveryPro Driver' }} />
            <Stack.Screen name="Deliveries" component={DeliveriesScreen} options={{ title: 'My Deliveries' }} />
            <Stack.Screen name="DeliveryDetail" component={DeliveryDetailScreen} options={{ title: 'Delivery Details' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
