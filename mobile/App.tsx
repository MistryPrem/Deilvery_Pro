import React from 'react';
import { Provider } from 'react-redux';
import { store } from './src/store';
import { ToastProvider } from './src/components/customs';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  return (
    <Provider store={store}>
      <ToastProvider>
        <AppNavigator />
      </ToastProvider>
    </Provider>
  );
}
