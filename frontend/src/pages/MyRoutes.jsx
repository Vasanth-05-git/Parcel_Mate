import { useState, useEffect } from 'react';
import axios from 'axios';
import { MessageCircle, ChevronDown, ChevronUp, MapPin, Navigation, Navigation2, CheckCircle, Package, Route, Inbox, ArrowRight, Clock } from 'lucide-react';
import ChatWindow from '../components/ChatWindow';
import CarrierNotifications from '../components/CarrierNotifications';
import LocationService from '../services/LocationService';

const statusConfig = {
    REQUESTED: { color: '#f59e0b', bg: 'rgba(245,158,11,0.15)', label: 'Pending', dot: '#f59e0b' },
    ACCEPTED: { color: '#6366f1', bg: 'rgba(99,102,241,0.15)', label: 'Accepted', dot: '#6366f1' },
    PICKED_UP: { color: '#8b5cf6', bg: 'rgba(139,92,246,0.15)', label: 'In Transit', dot: '#8b5cf6' },
    DELIVERED: { color: '#10b981', bg: 'rgba(16,185,129,0.15)', label: 'Delivered', dot: '#10b981' },
    CANCELLED: { color: '#6b7280', bg: 'rgba(107,114,128,0.15)', label: 'Cancelled', dot: '#6b7280' },
    DECLINED: { color: '#ef4444', bg: 'rgba(239,68,68,0.15)', label: 'Declined', dot: '#ef4444' },
};

export default function MyRoutes() {
    const [routes, setRoutes] = useState([]);
    const [requests, setRequests] = useState([]);
    const [activeChat, setActiveChat] = useState(null);
    const [expandedRoute, setExpandedRoute] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTracking, setActiveTracking] = useState({});
    const [wakeLock, setWakeLock] = useState(null);
    const [activeTab, setActiveTab] = useState('routes'); // 'routes' | 'inbox'
    const [otpModal, setOtpModal] = useState(null); // { requestId, type: 'pickup' | 'delivery', senderName }
    const [otpInput, setOtpInput] = useState('');
    const [otpError, setOtpError] = useState('');
    const [otpSubmitting, setOtpSubmitting] = useState(false);

    useEffect(() => {
        LocationService.connect();
        return () => LocationService.disconnect();
    }, []);

    useEffect(() => {
        return () => { if (wakeLock) wakeLock.release().catch(console.error); };
    }, [wakeLock]);

    const requestWakeLock = async () => {
        if ('wakeLock' in navigator) {
            try { const lock = await navigator.wakeLock.request('screen'); setWakeLock(lock); } catch { }
        }
    };

    const releaseWakeLock = async () => {
        if (wakeLock) { await wakeLock.release(); setWakeLock(null); }
    };

    useEffect(() => {
        const handleVisibilityChange = async () => {
            if (Object.keys(activeTracking).length > 0 && document.visibilityState === 'visible') await requestWakeLock();
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [activeTracking]);

    useEffect(() => { fetchData(); }, []);

    const fetchData = async () => {
        try {
            const [routesRes, requestsRes] = await Promise.all([
                axios.get('http://localhost:8080/api/routes/my'),
                axios.get('http://localhost:8080/api/requests/received')
            ]);
            setRoutes(routesRes.data);
            setRequests(requestsRes.data);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (requestId, newStatus) => {
        try {
            await axios.put(`http://localhost:8080/api/requests/${requestId}/update-status`, { status: newStatus });
            if (newStatus === 'DELIVERED') stopSharing(requestId);
            fetchData();
        } catch (err) {
            const msg = typeof err.response?.data === 'string'
                ? err.response.data
                : err.response?.data?.message;
            alert(msg || 'Failed to update status');
        }
    };

    const handleOtpVerify = async (e) => {
        e.preventDefault();
        if (!otpInput.trim()) {
            setOtpError('Please enter the 6-digit OTP');
            return;
        }
        setOtpError('');
        setOtpSubmitting(true);
        try {
            const endpoint = otpModal.type === 'pickup' ? 'verify-pickup' : 'verify-delivery';
            await axios.post(`http://localhost:8080/api/requests/${otpModal.requestId}/${endpoint}`, { otp: otpInput.trim() });
            if (otpModal.type === 'delivery') {
                stopSharing(otpModal.requestId);
            }
            setOtpModal(null);
            setOtpInput('');
            fetchData();
        } catch (err) {
            const msg = typeof err.response?.data === 'string'
                ? err.response.data
                : err.response?.data?.message;
            setOtpError(msg || 'Invalid OTP. Please try again.');
        } finally {
            setOtpSubmitting(false);
        }
    };

    const toggleTracking = async (requestId) => {
        if (activeTracking[requestId]) {
            stopSharing(requestId);
        } else {
            if (Object.keys(activeTracking).length === 0) await requestWakeLock();
            const watchId = LocationService.startTracking(requestId);
            setActiveTracking(prev => ({ ...prev, [requestId]: watchId }));
        }
    };

    const stopSharing = async (requestId) => {
        const watchId = activeTracking[requestId];
        if (watchId) {
            LocationService.stopTracking(watchId);
            const updated = { ...activeTracking };
            delete updated[requestId];
            setActiveTracking(updated);
            if (Object.keys(updated).length === 0) await releaseWakeLock();
        }
    };

    const pendingRequests = requests.filter(r => r.status === 'REQUESTED');

    if (loading) return (
        <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ textAlign: 'center' }}>
                <div style={{ width: '40px', height: '40px', border: '3px solid rgba(16,185,129,0.3)', borderTop: '3px solid #10b981', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }} />
                <p style={{ color: 'rgba(255,255,255,0.5)' }}>Loading your routes...</p>
            </div>
        </div>
    );

    return (
        <div style={{ minHeight: '100vh', padding: '2rem 1rem', background: 'transparent' }}>
            <div style={{ maxWidth: '860px', margin: '0 auto' }}>
                {/* Header */}
                <div style={{ marginBottom: '2rem' }}>
                    <div style={{
                        display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                        background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)',
                        borderRadius: '50px', padding: '0.4rem 1rem', marginBottom: '1rem'
                    }}>
                        <Route size={14} style={{ color: '#6ee7b7' }} />
                        <span style={{ fontSize: '0.8rem', color: '#6ee7b7', fontWeight: '600' }}>CARRIER DASHBOARD</span>
                    </div>
                    <h1 style={{ fontSize: '2rem', fontWeight: '800', color: '#fff', marginBottom: '0.25rem' }}>My Routes</h1>
                    <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.95rem' }}>
                        {routes.length} route{routes.length !== 1 ? 's' : ''} posted • {pendingRequests.length} pending request{pendingRequests.length !== 1 ? 's' : ''}
                    </p>
                </div>

                {/* Tabs */}
                <div style={{ display: 'flex', gap: '0.25rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '0.3rem', marginBottom: '1.5rem', width: 'fit-content' }}>
                    {[
                        { key: 'routes', label: 'My Routes', icon: Route, count: routes.length },
                        { key: 'inbox', label: 'Inbox', icon: Inbox, count: pendingRequests.length }
                    ].map(({ key, label, icon: Icon, count }) => (
                        <button key={key} onClick={() => setActiveTab(key)} style={{
                            padding: '0.5rem 1.25rem', borderRadius: '9px', cursor: 'pointer',
                            background: activeTab === key ? 'rgba(16,185,129,0.2)' : 'transparent',
                            border: activeTab === key ? '1px solid rgba(16,185,129,0.35)' : '1px solid transparent',
                            color: activeTab === key ? '#6ee7b7' : 'rgba(255,255,255,0.4)',
                            fontWeight: '600', fontSize: '0.875rem', transition: 'all 0.2s',
                            display: 'flex', alignItems: 'center', gap: '0.5rem'
                        }}>
                            <Icon size={14} />
                            {label}
                            {count > 0 && (
                                <span style={{
                                    background: activeTab === key ? 'rgba(16,185,129,0.3)' : 'rgba(255,255,255,0.1)',
                                    color: activeTab === key ? '#6ee7b7' : 'rgba(255,255,255,0.5)',
                                    fontSize: '0.7rem', fontWeight: '700', padding: '0.1rem 0.4rem', borderRadius: '6px'
                                }}>{count}</span>
                            )}
                        </button>
                    ))}
                </div>

                {/* Inbox Tab */}
                {activeTab === 'inbox' && (
                    <div>
                        {pendingRequests.length === 0 ? (
                            <div style={{
                                textAlign: 'center', padding: '4rem 2rem',
                                background: 'rgba(255,255,255,0.02)', borderRadius: '20px',
                                border: '1px dashed rgba(255,255,255,0.1)'
                            }}>
                                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📬</div>
                                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '1rem' }}>No pending requests.</p>
                                <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.875rem', marginTop: '0.5rem' }}>New parcel requests will appear here.</p>
                            </div>
                        ) : (
                            <CarrierNotifications
                                requests={pendingRequests}
                                routes={routes}
                                onChatStart={(req) => setActiveChat({ requestId: req.id, title: `Chat with ${req.senderName}` })}
                                onStatusUpdate={updateStatus}
                            />
                        )}
                    </div>
                )}

                {/* Routes Tab */}
                {activeTab === 'routes' && (
                    <div>
                        {routes.length === 0 ? (
                            <div style={{
                                textAlign: 'center', padding: '4rem 2rem',
                                background: 'rgba(255,255,255,0.02)', borderRadius: '20px',
                                border: '1px dashed rgba(255,255,255,0.1)'
                            }}>
                                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🗺️</div>
                                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '1rem' }}>You haven't posted any routes yet.</p>
                                <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.875rem', marginTop: '0.5rem' }}>Post a route to start earning by carrying parcels.</p>
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gap: '1rem' }}>
                                {routes.map(route => {
                                    const routeRequests = requests.filter(r => r.routeId === route.id && r.status !== 'REQUESTED');
                                    const isExpanded = expandedRoute === route.id;
                                    const activeReqs = routeRequests.filter(r => ['ACCEPTED', 'PICKED_UP'].includes(r.status));
                                    const deliveredCount = routeRequests.filter(r => r.status === 'DELIVERED').length;

                                    return (
                                        <div key={route.id} style={{
                                            background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)',
                                            border: isExpanded ? '1px solid rgba(16,185,129,0.25)' : '1px solid rgba(255,255,255,0.08)',
                                            borderRadius: '16px', overflow: 'hidden', transition: 'all 0.3s'
                                        }}>
                                            {/* Route header */}
                                            <div style={{ padding: '1.25rem' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                                                    <div style={{ flex: 1 }}>
                                                        {/* Route visual */}
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                                <MapPin size={14} style={{ color: '#10b981' }} />
                                                                <span style={{ fontWeight: '700', color: '#fff', fontSize: '1rem' }}>{route.originCity}</span>
                                                            </div>
                                                            <div style={{ flex: 1, maxWidth: '80px', height: '2px', background: 'linear-gradient(90deg, #10b981, #6ee7b7)', borderRadius: '2px', position: 'relative' }}>
                                                                <ArrowRight size={12} style={{ position: 'absolute', right: -6, top: -5, color: '#6ee7b7' }} />
                                                            </div>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                                <MapPin size={14} style={{ color: '#6ee7b7' }} />
                                                                <span style={{ fontWeight: '700', color: '#fff', fontSize: '1rem' }}>{route.destinationCity}</span>
                                                            </div>
                                                        </div>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                                                <Clock size={12} style={{ color: 'rgba(255,255,255,0.4)' }} />
                                                                <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)' }}>
                                                                    {new Date(route.travelDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                                </span>
                                                            </div>
                                                            <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.3)' }}>•</span>
                                                            <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)' }}>{route.vehicleType}</span>
                                                            <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.3)' }}>•</span>
                                                            <span style={{ fontSize: '0.75rem', color: '#a5b4fc', background: 'rgba(99,102,241,0.15)', padding: '0.1rem 0.5rem', borderRadius: '6px' }}>
                                                                {route.capacity?.replace(' (', ' • ')?.replace(')', '') || route.capacity}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Stats */}
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                        {activeReqs.length > 0 && (
                                                            <div style={{ textAlign: 'center', padding: '0.4rem 0.75rem', background: 'rgba(16,185,129,0.15)', borderRadius: '10px', border: '1px solid rgba(16,185,129,0.2)' }}>
                                                                <div style={{ fontSize: '1rem', fontWeight: '800', color: '#10b981' }}>{activeReqs.length}</div>
                                                                <div style={{ fontSize: '0.65rem', color: 'rgba(16,185,129,0.7)' }}>Active</div>
                                                            </div>
                                                        )}
                                                        {deliveredCount > 0 && (
                                                            <div style={{ textAlign: 'center', padding: '0.4rem 0.75rem', background: 'rgba(99,102,241,0.15)', borderRadius: '10px', border: '1px solid rgba(99,102,241,0.2)' }}>
                                                                <div style={{ fontSize: '1rem', fontWeight: '800', color: '#a5b4fc' }}>{deliveredCount}</div>
                                                                <div style={{ fontSize: '0.65rem', color: 'rgba(165,180,252,0.7)' }}>Done</div>
                                                            </div>
                                                        )}
                                                        <button
                                                            onClick={() => setExpandedRoute(isExpanded ? null : route.id)}
                                                            style={{
                                                                background: isExpanded ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.06)',
                                                                border: isExpanded ? '1px solid rgba(16,185,129,0.3)' : '1px solid rgba(255,255,255,0.1)',
                                                                borderRadius: '10px', padding: '0.5rem 0.75rem',
                                                                cursor: 'pointer', color: isExpanded ? '#6ee7b7' : 'rgba(255,255,255,0.5)',
                                                                display: 'flex', alignItems: 'center', gap: '0.3rem',
                                                                fontSize: '0.8rem', fontWeight: '600', transition: 'all 0.2s'
                                                            }}
                                                        >
                                                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                                            {routeRequests.length > 0 ? `${routeRequests.length} request${routeRequests.length !== 1 ? 's' : ''}` : 'Details'}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Expanded requests */}
                                            {isExpanded && (
                                                <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', padding: '1.25rem', background: 'rgba(0,0,0,0.15)' }}>
                                                    {routeRequests.length === 0 ? (
                                                        <p style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.3)', textAlign: 'center', padding: '1rem' }}>
                                                            No accepted or active requests for this route.
                                                        </p>
                                                    ) : (
                                                        <div style={{ display: 'grid', gap: '0.75rem' }}>
                                                            {routeRequests.map(req => {
                                                                const cfg = statusConfig[req.status] || statusConfig.CANCELLED;
                                                                return (
                                                                    <div key={req.id} style={{
                                                                        background: 'rgba(255,255,255,0.03)', borderRadius: '12px', padding: '1rem',
                                                                        border: `1px solid ${cfg.color}25`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap'
                                                                    }}>
                                                                        <div>
                                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                                                                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: cfg.dot }} />
                                                                                <span style={{ fontWeight: '700', color: '#fff', fontSize: '0.9rem' }}>{req.senderName}</span>
                                                                                <span style={{ fontSize: '0.7rem', fontWeight: '600', color: cfg.color, background: cfg.bg, padding: '0.1rem 0.45rem', borderRadius: '6px' }}>
                                                                                    {cfg.label}
                                                                                </span>
                                                                            </div>
                                                                            <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)' }}>📦 {req.parcelDescription}</p>
                                                                        </div>
                                                                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                                                            {req.status === 'ACCEPTED' && (
                                                                                <button onClick={() => { setOtpError(''); setOtpInput(''); setOtpModal({ requestId: req.id, type: 'pickup', senderName: req.senderName }); }} style={{
                                                                                    padding: '0.4rem 0.875rem', borderRadius: '8px',
                                                                                    background: 'rgba(139,92,246,0.2)', border: '1px solid rgba(139,92,246,0.4)',
                                                                                    color: '#c4b5fd', cursor: 'pointer', fontWeight: '600', fontSize: '0.8rem', transition: 'all 0.2s'
                                                                                }}>🔐 Verify Pickup</button>
                                                                            )}
                                                                            {req.status === 'PICKED_UP' && (
                                                                                <button onClick={() => { setOtpError(''); setOtpInput(''); setOtpModal({ requestId: req.id, type: 'delivery', senderName: req.senderName }); }} style={{
                                                                                    padding: '0.4rem 0.875rem', borderRadius: '8px',
                                                                                    background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.4)',
                                                                                    color: '#6ee7b7', cursor: 'pointer', fontWeight: '600', fontSize: '0.8rem', transition: 'all 0.2s'
                                                                                }}>🔐 Verify Delivery</button>
                                                                            )}
                                                                            {(req.status === 'ACCEPTED' || req.status === 'PICKED_UP') && (
                                                                                <button onClick={() => toggleTracking(req.id)} style={{
                                                                                    padding: '0.4rem 0.875rem', borderRadius: '8px',
                                                                                    background: activeTracking[req.id] ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.06)',
                                                                                    border: activeTracking[req.id] ? '1px solid rgba(239,68,68,0.4)' : '1px solid rgba(255,255,255,0.1)',
                                                                                    color: activeTracking[req.id] ? '#fca5a5' : 'rgba(255,255,255,0.5)',
                                                                                    cursor: 'pointer', fontWeight: '600', fontSize: '0.8rem',
                                                                                    display: 'flex', alignItems: 'center', gap: '0.3rem', transition: 'all 0.2s'
                                                                                }}>
                                                                                    <Navigation2 size={12} />
                                                                                    {activeTracking[req.id] ? 'Stop' : 'Share Location'}
                                                                                </button>
                                                                            )}
                                                                            <button onClick={() => setActiveChat({ requestId: req.id, title: `Chat with ${req.senderName}` })} style={{
                                                                                padding: '0.4rem 0.75rem', borderRadius: '8px',
                                                                                background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)',
                                                                                color: '#a5b4fc', cursor: 'pointer', transition: 'all 0.2s',
                                                                                display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', fontWeight: '600'
                                                                            }}>
                                                                                <MessageCircle size={13} /> Chat
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {activeChat && (
                <ChatWindow requestId={activeChat.requestId} title={activeChat.title} onClose={() => setActiveChat(null)} />
            )}

            {otpModal && (
                <div style={{
                    position: 'fixed', inset: 0, zIndex: 2000,
                    background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
                }}>
                    <div style={{
                        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
                        border: '1px solid rgba(255,255,255,0.15)', borderRadius: '20px',
                        padding: '1.75rem', maxWidth: '400px', width: '100%',
                        boxShadow: '0 25px 50px rgba(0,0,0,0.5)'
                    }}>
                        <h3 style={{ color: '#fff', fontSize: '1.2rem', fontWeight: '700', marginBottom: '0.4rem' }}>
                            {otpModal.type === 'pickup' ? 'Parcel Pickup OTP Verification' : 'Parcel Delivery OTP Verification'}
                        </h3>
                        <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                            {otpModal.type === 'pickup'
                                ? `Ask sender (${otpModal.senderName}) for the 6-digit Pickup OTP to confirm pickup.`
                                : 'Ask the recipient for the 6-digit Delivery OTP to complete handover.'}
                        </p>
                        {otpError && (
                            <div style={{
                                background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.35)',
                                color: '#fca5a5', padding: '0.6rem 0.8rem', borderRadius: '10px',
                                fontSize: '0.85rem', marginBottom: '0.9rem'
                            }}>
                                {otpError}
                            </div>
                        )}
                        <form onSubmit={handleOtpVerify}>
                            <input
                                type="text"
                                maxLength={6}
                                value={otpInput}
                                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                                placeholder="Enter 6-digit OTP"
                                autoFocus
                                style={{
                                    width: '100%', padding: '0.85rem', borderRadius: '12px',
                                    background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.2)',
                                    color: '#fff', fontSize: '1.2rem', letterSpacing: '0.35em', textAlign: 'center',
                                    outline: 'none', marginBottom: '1.15rem'
                                }}
                            />
                            <div style={{ display: 'flex', gap: '0.75rem' }}>
                                <button type="button" onClick={() => setOtpModal(null)} style={{
                                    flex: 1, padding: '0.75rem', borderRadius: '10px',
                                    background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)',
                                    color: 'rgba(255,255,255,0.75)', fontWeight: '600', cursor: 'pointer'
                                }}>
                                    Cancel
                                </button>
                                <button type="submit" disabled={otpSubmitting} style={{
                                    flex: 1, padding: '0.75rem', borderRadius: '10px', border: 'none',
                                    background: 'linear-gradient(135deg, #10b981, #059669)',
                                    color: '#fff', fontWeight: '700', cursor: otpSubmitting ? 'not-allowed' : 'pointer'
                                }}>
                                    {otpSubmitting ? 'Verifying...' : 'Verify OTP'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
