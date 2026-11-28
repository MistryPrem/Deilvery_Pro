import * as signalR from '@microsoft/signalr';

const HUB_BASE = import.meta.env.VITE_SIGNALR_HUB_URL || 'http://localhost:8080/hubs';

export function createTrackingConnection(): signalR.HubConnection {
  return new signalR.HubConnectionBuilder()
    .withUrl(`${HUB_BASE}/tracking`, {
      accessTokenFactory: () => localStorage.getItem('dp_access_token') || '',
    })
    .withAutomaticReconnect([0, 2000, 5000, 15000, 30000])
    .configureLogging(signalR.LogLevel.Warning)
    .build();
}
