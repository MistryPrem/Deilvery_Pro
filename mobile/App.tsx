import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Provider } from 'react-redux';
import NetInfo from '@react-native-community/netinfo';
import { restoreSession, setOnSessionExpired } from './src/api/client';
import { flushOfflineQueue, getPendingQueueCount, initOfflineDb } from './src/database/offlineQueue';
import { store } from './src/store';
import { setUser, signOut } from './src/store/authSlice';
import { ToastProvider } from './src/components/customs';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  const [bootstrapping, setBootstrapping] = useState(true);

  useEffect(() => {
    setOnSessionExpired(() => {
      store.dispatch(signOut());
    });

    const bootstrap = async () => {
      await initOfflineDb();
      const restoredUser = await restoreSession();
      if (restoredUser) {
        store.dispatch(setUser(restoredUser));
      }
      setBootstrapping(false);
    };

    void bootstrap();

    const unsubNet = NetInfo.addEventListener(async (state) => {
      if (state.isConnected && (await getPendingQueueCount()) > 0) {
        await flushOfflineQueue();
      }
    });

    return () => unsubNet();
  }, []);

  if (bootstrapping) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' }}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <Provider store={store}>
      <ToastProvider>
        <AppNavigator />
      </ToastProvider>
    </Provider>
  );
}
