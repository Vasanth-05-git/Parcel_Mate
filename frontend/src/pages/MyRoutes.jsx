import { useState, useEffect } from 'react';
import axios from 'axios';
import { MessageCircle, ChevronDown, ChevronUp } from 'lucide-react';
import ChatWindow from '../components/ChatWindow';
import CarrierNotifications from '../components/CarrierNotifications';
import GlareHover from '../components/GlareHover';
import LocationService from '../services/LocationService';

export default function MyRoutes() {
    const [routes, setRoutes] = useState([]);
    const [requests, setRequests] = useState([]); // All requests received for my routes
    const [activeChat, setActiveChat] = useState(null); // { requestId, title }
    const [expandedRoute, setExpandedRoute] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTracking, setActiveTracking] = useState({}); // { requestId: watchId }
    const [wakeLock, setWakeLock] = useState(null);

    useEffect(() => {
        LocationService.connect();
        return () => {
            LocationService.disconnect();
        };
    }, []); // Only connect once on mount

    useEffect(() => {
        return () => {
            if (wakeLock) {
                wakeLock.release().catch(console.error);
            }
        };
    }, [wakeLock]); // Cleanup specific wake lock on change or unmount

    const requestWakeLock = async () => {
        if ('wakeLock' in navigator) {
            try {
                const lock = await navigator.wakeLock.request('screen');
                setWakeLock(lock);
                console.log('Wake Lock acquired');
            } catch (err) {
                console.error(`${err.name}, ${err.message}`);
            }
        }
    };

    const releaseWakeLock = async () => {
        if (wakeLock) {
            await wakeLock.release();
            setWakeLock(null);
            console.log('Wake Lock released');
        }
    };

    // Re-acquire wake lock if tab becomes visible again and tracking is active
    useEffect(() => {
        const handleVisibilityChange = async () => {
            if (Object.keys(activeTracking).length > 0 && document.visibilityState === 'visible') {
                await requestWakeLock();
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [activeTracking]);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const routesRes = await axios.get('http://localhost:8080/api/routes/my');
            setRoutes(routesRes.data);

            const requestsRes = await axios.get('http://localhost:8080/api/requests/received');
            setRequests(requestsRes.data);
        } catch (error) {
            console.error("Error fetching my routes/requests:", error);
            alert("Error loading data. Check console.");
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (requestId, newStatus) => {
        try {
            await axios.put(`http://localhost:8080/api/requests/${requestId}/update-status`, { status: newStatus });
            if (newStatus === 'DELIVERED') {
                stopSharing(requestId);
            }
            fetchData(); // Refresh to show new status
        } catch (error) {
            alert('Failed to update status');
        }
    };

    const toggleTracking = async (requestId) => {
        if (activeTracking[requestId]) {
            stopSharing(requestId);
        } else {
            if (Object.keys(activeTracking).length === 0) {
                await requestWakeLock();
            }
            const watchId = LocationService.startTracking(requestId);
            setActiveTracking(prev => ({ ...prev, [requestId]: watchId }));
        }
    };

    const stopSharing = async (requestId) => {
        const watchId = activeTracking[requestId];
        if (watchId) {
            LocationService.stopTracking(watchId);
            const updatedTracking = { ...activeTracking };
            delete updatedTracking[requestId];
            setActiveTracking(updatedTracking);

            if (Object.keys(updatedTracking).length === 0) {
                await releaseWakeLock();
            }
        }
    };

    const pendingRequests = requests.filter(r => r.status === 'REQUESTED');

    if (loading) return <div className="container" style={{ padding: '2rem' }}>Loading...</div>;

    return (
        <div className="container" style={{ padding: '2rem 1rem' }}>
            {/* Inbox Section - Separated Component */}
            {/* Inbox Section - Separated Component */}
            <div style={{ border: '2px solid red', padding: '10px', marginBottom: '20px' }}>
                <h3>Debug: Inbox Container</h3>
                <CarrierNotifications
                    requests={pendingRequests}
                    routes={routes}
                    onChatStart={(req) => setActiveChat({ requestId: req.id, title: `Chat with ${req.senderName}` })}
                    onStatusUpdate={updateStatus}
                />
            </div>

            <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem' }}>My Posted Routes</h2>

            {routes.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>You haven't posted any routes yet.</div>
            ) : (
                <div style={{ display: 'grid', gap: '1rem' }}>
                    {routes.map(route => {
                        const routeRequests = requests.filter(r => r.routeId === route.id && r.status !== 'REQUESTED'); // Hide pending ones from here to avoid duplication? Or keep them? Let's hide pending to keep inbox clean.
                        // Actually, user might want to see them in context too. But "Inbox" implies they are new. 
                        // Let's filter out REQUESTED from the main list so they only appear in Inbox. 
                        const activeRequests = routeRequests;
                        const isExpanded = expandedRoute === route.id;

                        return (
                            <div key={route.id} className="card">
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <h3 style={{ fontWeight: '600', fontSize: '1.1rem' }}>{route.originCity} ➝ {route.destinationCity}</h3>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                                            {new Date(route.travelDate).toLocaleDateString()} • {route.vehicleType}
                                        </p>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                        <span style={{ fontSize: '0.875rem', fontWeight: '500', color: 'var(--text-muted)' }}>
                                            {activeRequests.length} Active Requests
                                        </span>
                                        <button
                                            onClick={() => setExpandedRoute(isExpanded ? null : route.id)}
                                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem' }}
                                        >
                                            {isExpanded ? <ChevronUp /> : <ChevronDown />}
                                        </button>
                                    </div>
                                </div>

                                {isExpanded && (
                                    <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                                        {activeRequests.length === 0 ? (
                                            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>No active requests (accepted/delivered) for this route.</p>
                                        ) : (
                                            <div style={{ display: 'grid', gap: '0.75rem' }}>
                                                {activeRequests.map(req => (
                                                    <div key={req.id} style={{
                                                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                                        backgroundColor: '#f9fafb', padding: '0.75rem', borderRadius: '0.5rem'
                                                    }}>
                                                        <div>
                                                            <div style={{ fontWeight: '500', fontSize: '0.9rem' }}>{req.senderName}</div>
                                                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{req.parcelDescription}</div>
                                                            <div style={{ fontSize: '0.75rem', fontWeight: '600', marginTop: '0.25rem' }}>Status: {req.status}</div>
                                                        </div>
                                                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                            {req.status === 'ACCEPTED' && (
                                                                <button onClick={() => updateStatus(req.id, 'PICKED_UP')} className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>Pickup</button>
                                                            )}
                                                            {req.status === 'PICKED_UP' && (
                                                                <button onClick={() => updateStatus(req.id, 'DELIVERED')} className="btn btn-primary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>Deliver</button>
                                                            )}

                                                            {(req.status === 'ACCEPTED' || req.status === 'PICKED_UP') && (
                                                                <button
                                                                    onClick={() => toggleTracking(req.id)}
                                                                    className={`btn ${activeTracking[req.id] ? 'btn-danger' : 'btn-outline'}`}
                                                                    style={{
                                                                        padding: '0.25rem 0.5rem',
                                                                        fontSize: '0.75rem',
                                                                        backgroundColor: activeTracking[req.id] ? '#ef4444' : 'transparent',
                                                                        color: activeTracking[req.id] ? 'white' : 'inherit'
                                                                    }}
                                                                >
                                                                    {activeTracking[req.id] ? 'Stop Sharing' : 'Share Location'}
                                                                </button>
                                                            )}

                                                            <GlareHover
                                                                as="button"
                                                                onClick={() => setActiveChat({ requestId: req.id, title: `Chat with ${req.senderName}` })}
                                                                className="btn btn-outline"
                                                                style={{ padding: '0.25rem 0.5rem' }}
                                                            >
                                                                <MessageCircle size={16} />
                                                            </GlareHover>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {activeChat && (
                <ChatWindow
                    requestId={activeChat.requestId}
                    title={activeChat.title}
                    onClose={() => setActiveChat(null)}
                />
            )}
        </div>
    );
}
