import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

const SOCKET_URL = 'http://localhost:8080/ws';

class LocationService {
    constructor() {
        this.client = null;
    }

    connect(onConnected) {
        this.client = new Client({
            brokerURL: 'ws://localhost:8080/ws',
            debug: (str) => {
                console.log(str);
            },
            reconnectDelay: 5000,
            heartbeatIncoming: 4000,
            heartbeatOutgoing: 4000,
        });

        this.client.onConnect = () => {
            console.log('Connected to WebSocket');
            if (onConnected) onConnected();
        };

        this.client.onStompError = (frame) => {
            console.error('Broker reported error: ' + frame.headers['message']);
            console.error('Additional details: ' + frame.body);
        };

        this.client.activate();

        // Background Worker to prevent timer throttling
        if (typeof Worker !== 'undefined') {
            this.worker = new Worker('/heartbeat-worker.js');
            this.worker.onmessage = () => {
                if (this.client && !this.client.connected) {
                    console.log('Worker detected disconnection, retrying...');
                    this.client.activate();
                }
            };
            this.worker.postMessage({ action: 'start', interval: 4000 });
        }

        // Keep existing visibility listener as a lightweight fallback
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                if (this.client && !this.client.connected) {
                    this.client.activate();
                }
            }
        });
    }

    subscribeToLocation(requestId, onLocationReceived) {
        if (!this.client || !this.client.connected) {
            console.error('WebSocket client is not connected');
            return null;
        }

        return this.client.subscribe(`/topic/location/${requestId}`, (message) => {
            if (message.body) {
                const location = JSON.parse(message.body);
                onLocationReceived(location);
            }
        });
    }

    sendLocation(requestId, latitude, longitude) {
        if (!this.client || !this.client.connected) {
            console.error('WebSocket client is not connected');
            return;
        }

        this.client.publish({
            destination: '/app/update-location',
            body: JSON.stringify({ requestId, latitude, longitude }),
        });
    }

    disconnect() {
        if (this.worker) {
            this.worker.postMessage({ action: 'stop' });
            this.worker.terminate();
            this.worker = null;
        }
        if (this.client) {
            this.client.deactivate();
        }
    }

    // Geolocation Helper
    startTracking(requestId) {
        if ("geolocation" in navigator) {
            const watchId = navigator.geolocation.watchPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    this.sendLocation(requestId, latitude, longitude);
                },
                (error) => {
                    console.error("Error watching position:", error);
                },
                {
                    enableHighAccuracy: true,
                    maximumAge: 5000,
                    timeout: 10000
                }
            );
            return watchId;
        } else {
            console.error("Geolocation is not supported by this browser.");
            return null;
        }
    }

    stopTracking(watchId) {
        if (watchId !== null) {
            navigator.geolocation.clearWatch(watchId);
        }
    }
}

export default new LocationService();
