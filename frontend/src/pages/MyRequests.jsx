import { useState, useEffect } from 'react';
import axios from 'axios';
import { MessageCircle, MapPin, Package, Clock, Star, X, CheckCircle, Trash2, XCircle } from 'lucide-react';
import ChatWindow from '../components/ChatWindow';
import ReviewForm from '../components/ReviewForm';
import LocationService from '../services/LocationService';
import TrackingMap from '../components/TrackingMap';

const statusConfig = {
    REQUESTED: { color: '#f59e0b', bg: 'rgba(245,158,11,0.15)', label: 'Pending', icon: Clock },
    ACCEPTED: { color: '#6366f1', bg: 'rgba(99,102,241,0.15)', label: 'Accepted', icon: CheckCircle },
    PICKED_UP: { color: '#8b5cf6', bg: 'rgba(139,92,246,0.15)', label: 'In Transit', icon: Package },
    DELIVERED: { color: '#10b981', bg: 'rgba(16,185,129,0.15)', label: 'Delivered', icon: CheckCircle },
    CANCELLED: { color: '#6b7280', bg: 'rgba(107,114,128,0.15)', label: 'Cancelled', icon: XCircle },
    DECLINED: { color: '#ef4444', bg: 'rgba(239,68,68,0.15)', label: 'Declined', icon: XCircle },
};

function ConfirmModal({ message, onConfirm, onCancel }) {
    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 2000,
            background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
            <div style={{
                background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
                border: '1px solid rgba(255,255,255,0.15)', borderRadius: '16px',
                padding: '1.75rem', maxWidth: '380px', width: '100%',
                boxShadow: '0 25px 50px rgba(0,0,0,0.5)'
            }}>
                <p style={{ color: '#fff', fontSize: '1rem', marginBottom: '1.5rem', textAlign: 'center' }}>{message}</p>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button onClick={onCancel} style={{
                        flex: 1, padding: '0.75rem', borderRadius: '10px',
                        background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)',
                        color: 'rgba(255,255,255,0.7)', fontWeight: '600', cursor: 'pointer'
                    }}>Cancel</button>
                    <button onClick={onConfirm} style={{
                        flex: 1, padding: '0.75rem', borderRadius: '10px',
                        background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                        border: 'none', color: '#fff', fontWeight: '700', cursor: 'pointer'
                    }}>Confirm</button>
                </div>
            </div>
        </div>
    );
}

export default function MyRequests() {
    const [requests, setRequests] = useState([]);
    const [activeChat, setActiveChat] = useState(null);
    const [reviewModal, setReviewModal] = useState(null);
    const [loading, setLoading] = useState(true);
    const [trackingRequestId, setTrackingRequestId] = useState(null);
    const [carrierLocation, setCarrierLocation] = useState(null);
    const [confirmModal, setConfirmModal] = useState(null);
    const [filter, setFilter] = useState('ALL');

    useEffect(() => {
        LocationService.connect();
        return () => LocationService.disconnect();
    }, []);

    useEffect(() => {
        let subscription = null;
        if (trackingRequestId) {
            subscription = LocationService.subscribeToLocation(trackingRequestId, (location) => {
                setCarrierLocation(location);
            });
        } else {
            setCarrierLocation(null);
        }
        return () => { if (subscription) subscription.unsubscribe(); };
    }, [trackingRequestId]);

    const fetchRequests = async () => {
        try {
            const res = await axios.get('http://localhost:8080/api/requests/sent');
            setRequests(res.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRequests();
    }, []);

    const deleteRequest = async (id) => {
        try {
            await axios.delete(`http://localhost:8080/api/requests/${id}`);
            setRequests(requests.filter(r => r.id !== id));
        } catch { alert('Failed to delete request'); }
    };

    const cancelRequest = async (id) => {
        try {
            await axios.put(`http://localhost:8080/api/requests/${id}/update-status`, { status: 'CANCELLED' });
            setRequests(requests.map(r => r.id === id ? { ...r, status: 'CANCELLED' } : r));
        } catch { alert('Failed to cancel'); }
    };

    const filterOptions = ['ALL', 'REQUESTED', 'ACCEPTED', 'PICKED_UP', 'DELIVERED', 'CANCELLED'];
    const filtered = filter === 'ALL' ? requests : requests.filter(r => r.status === filter);

    const statusCounts = requests.reduce((acc, r) => { acc[r.status] = (acc[r.status] || 0) + 1; return acc; }, {});

    if (loading) return (
        <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ textAlign: 'center' }}>
                <div style={{ width: '40px', height: '40px', border: '3px solid rgba(99,102,241,0.3)', borderTop: '3px solid #6366f1', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }} />
                <p style={{ color: 'rgba(255,255,255,0.5)' }}>Loading your requests...</p>
            </div>
        </div>
    );

    return (
        <div style={{ minHeight: '100vh', padding: '2rem 1rem', background: 'transparent' }}>
            <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                {/* Header */}
                <div style={{ marginBottom: '2rem' }}>
                    <div style={{
                        display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                        background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)',
                        borderRadius: '50px', padding: '0.4rem 1rem', marginBottom: '1rem'
                    }}>
                        <Package size={14} style={{ color: '#a5b4fc' }} />
                        <span style={{ fontSize: '0.8rem', color: '#a5b4fc', fontWeight: '600' }}>MY REQUESTS</span>
                    </div>
                    <h1 style={{ fontSize: '2rem', fontWeight: '800', color: '#fff', marginBottom: '0.25rem' }}>My Parcel Requests</h1>
                    <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.95rem' }}>{requests.length} total request{requests.length !== 1 ? 's' : ''}</p>
                </div>

                {/* Stats Row */}
                {requests.length > 0 && (
                    <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                        {Object.entries(statusCounts).map(([status, count]) => {
                            const cfg = statusConfig[status] || { color: '#6b7280', bg: 'rgba(107,114,128,0.15)', label: status };
                            return (
                                <div key={status} style={{
                                    padding: '0.5rem 1rem', borderRadius: '50px',
                                    background: cfg.bg, border: `1px solid ${cfg.color}40`,
                                    fontSize: '0.8rem', fontWeight: '600', color: cfg.color
                                }}>
                                    {count} {cfg.label}
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Filter Tabs */}
                {requests.length > 0 && (
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
                        {filterOptions.map(f => (
                            <button key={f} onClick={() => setFilter(f)} style={{
                                padding: '0.4rem 0.875rem', borderRadius: '8px', cursor: 'pointer', whiteSpace: 'nowrap',
                                background: filter === f ? 'rgba(99,102,241,0.2)' : 'transparent',
                                border: filter === f ? '1px solid rgba(99,102,241,0.4)' : '1px solid rgba(255,255,255,0.1)',
                                color: filter === f ? '#a5b4fc' : 'rgba(255,255,255,0.4)',
                                fontSize: '0.8rem', fontWeight: '600', transition: 'all 0.2s'
                            }}>
                                {f === 'ALL' ? `All (${requests.length})` : (statusConfig[f]?.label || f)}
                            </button>
                        ))}
                    </div>
                )}

                {/* Requests */}
                {filtered.length === 0 ? (
                    <div style={{
                        textAlign: 'center', padding: '4rem 2rem',
                        background: 'rgba(255,255,255,0.02)', borderRadius: '20px',
                        border: '1px dashed rgba(255,255,255,0.1)'
                    }}>
                        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</div>
                        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '1rem' }}>
                            {filter === 'ALL' ? "You haven't made any requests yet." : `No ${statusConfig[filter]?.label.toLowerCase() || filter.toLowerCase()} requests.`}
                        </p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gap: '1rem' }}>
                        {filtered.map(req => {
                            const cfg = statusConfig[req.status] || statusConfig.CANCELLED;
                            const StatusIcon = cfg.icon;
                            return (
                                <div key={req.id}>
                                    <div style={{
                                        background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)',
                                        border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '1.25rem',
                                        transition: 'all 0.3s'
                                    }}
                                        onMouseEnter={e => e.currentTarget.style.borderColor = `${cfg.color}40`}
                                        onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
                                            {/* Left: Info */}
                                            <div style={{ flex: 1, minWidth: '200px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                                                    <div style={{
                                                        width: '36px', height: '36px', borderRadius: '10px',
                                                        background: cfg.bg, display: 'flex', alignItems: 'center', justifyContent: 'center'
                                                    }}>
                                                        <StatusIcon size={18} style={{ color: cfg.color }} />
                                                    </div>
                                                    <div>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                            <span style={{ fontWeight: '700', color: '#fff', fontSize: '0.95rem' }}>
                                                                #{req.id ? req.id.substring(req.id.length - 6).toUpperCase() : '------'}
                                                            </span>
                                                            <span style={{
                                                                fontSize: '0.7rem', fontWeight: '700', color: cfg.color,
                                                                background: cfg.bg, padding: '0.1rem 0.5rem', borderRadius: '6px'
                                                            }}>
                                                                {cfg.label}
                                                            </span>
                                                        </div>
                                                        {req.travellerName && (
                                                            <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)' }}>
                                                                Carrier: {req.travellerName}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <p style={{
                                                    fontSize: '0.875rem', color: 'rgba(255,255,255,0.6)',
                                                    background: 'rgba(255,255,255,0.04)', borderRadius: '8px',
                                                    padding: '0.5rem 0.75rem', marginTop: '0.25rem'
                                                }}>
                                                    📦 {req.parcelDescription}
                                                </p>

                                                {/* Two-step OTP display for Sender */}
                                                {req.status === 'ACCEPTED' && req.pickupOtp && (
                                                    <div style={{
                                                        marginTop: '0.6rem', padding: '0.55rem 0.85rem', borderRadius: '10px',
                                                        background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.35)',
                                                        display: 'inline-flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap'
                                                    }}>
                                                        <span style={{ fontSize: '0.8rem', color: '#c4b5fd', fontWeight: '600' }}>
                                                            🔐 Pickup OTP (share with carrier to approve pickup):
                                                        </span>
                                                        <span style={{ fontSize: '1rem', fontWeight: '800', color: '#fff', letterSpacing: '0.15em' }}>
                                                            {req.pickupOtp}
                                                        </span>
                                                    </div>
                                                )}
                                                {req.status === 'PICKED_UP' && req.deliveryOtp && (
                                                    <div style={{
                                                        marginTop: '0.6rem', padding: '0.55rem 0.85rem', borderRadius: '10px',
                                                        background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.35)',
                                                        display: 'inline-flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap'
                                                    }}>
                                                        <span style={{ fontSize: '0.8rem', color: '#6ee7b7', fontWeight: '600' }}>
                                                            🔐 Delivery OTP (share with recipient/carrier at handover):
                                                        </span>
                                                        <span style={{ fontSize: '1rem', fontWeight: '800', color: '#fff', letterSpacing: '0.15em' }}>
                                                            {req.deliveryOtp}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Right: Actions */}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                                {/* Chat */}
                                                <button onClick={() => setActiveChat({ requestId: req.id, title: 'Chat with Carrier' })} style={{
                                                    padding: '0.5rem 0.875rem', borderRadius: '10px',
                                                    background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)',
                                                    color: '#a5b4fc', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem',
                                                    fontSize: '0.8rem', fontWeight: '600', transition: 'all 0.2s'
                                                }}>
                                                    <MessageCircle size={14} /> Chat
                                                </button>

                                                {/* Track */}
                                                {(req.status === 'ACCEPTED' || req.status === 'PICKED_UP') && (
                                                    <button onClick={() => setTrackingRequestId(trackingRequestId === req.id ? null : req.id)} style={{
                                                        padding: '0.5rem 0.875rem', borderRadius: '10px',
                                                        background: trackingRequestId === req.id ? 'rgba(99,102,241,0.3)' : 'rgba(255,255,255,0.06)',
                                                        border: trackingRequestId === req.id ? '1px solid rgba(99,102,241,0.5)' : '1px solid rgba(255,255,255,0.1)',
                                                        color: trackingRequestId === req.id ? '#a5b4fc' : 'rgba(255,255,255,0.5)',
                                                        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem',
                                                        fontSize: '0.8rem', fontWeight: '600', transition: 'all 0.2s'
                                                    }}>
                                                        <MapPin size={14} /> {trackingRequestId === req.id ? 'Hide' : 'Track'}
                                                    </button>
                                                )}

                                                {/* Rate */}
                                                {req.status === 'DELIVERED' && (
                                                    req.ratingGiven ? (
                                                        <span style={{
                                                            padding: '0.5rem 0.875rem', borderRadius: '10px',
                                                            background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.25)',
                                                            color: '#fcd34d', display: 'flex', alignItems: 'center', gap: '0.35rem',
                                                            fontSize: '0.8rem', fontWeight: '700'
                                                        }}>
                                                            <Star size={14} fill="#fbbf24" color="#fbbf24" /> Rated {req.ratingGiven}/5
                                                        </span>
                                                    ) : (
                                                        <button onClick={() => setReviewModal({ targetUserId: req.travellerId, targetUserName: req.travellerName || 'Carrier', requestId: req.id })} style={{
                                                            padding: '0.5rem 0.875rem', borderRadius: '10px',
                                                            background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.3)',
                                                            color: '#fcd34d', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem',
                                                            fontSize: '0.8rem', fontWeight: '600', transition: 'all 0.2s'
                                                        }}>
                                                            <Star size={14} /> Rate
                                                        </button>
                                                    )
                                                )}

                                                {/* Cancel */}
                                                {req.status === 'REQUESTED' && (
                                                    <button onClick={() => setConfirmModal({ msg: 'Cancel this request?', onConfirm: () => { cancelRequest(req.id); setConfirmModal(null); } })} style={{
                                                        padding: '0.5rem 0.75rem', borderRadius: '10px',
                                                        background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)',
                                                        color: '#fbbf24', cursor: 'pointer', fontSize: '0.8rem', fontWeight: '600', transition: 'all 0.2s'
                                                    }}>
                                                        Cancel
                                                    </button>
                                                )}

                                                {/* Delete */}
                                                {['CANCELLED', 'DECLINED'].includes(req.status) && (
                                                    <button onClick={() => setConfirmModal({ msg: 'Delete this request permanently?', onConfirm: () => { deleteRequest(req.id); setConfirmModal(null); } })} style={{
                                                        padding: '0.5rem 0.6rem', borderRadius: '10px',
                                                        background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)',
                                                        color: '#f87171', cursor: 'pointer', transition: 'all 0.2s'
                                                    }}>
                                                        <Trash2 size={14} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Tracking Map */}
                                    {trackingRequestId === req.id && (
                                        <div style={{ marginTop: '0.75rem', borderRadius: '14px', overflow: 'hidden', border: '1px solid rgba(99,102,241,0.3)' }}>
                                            <TrackingMap location={carrierLocation} carrierName={req.travellerName} />
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {activeChat && <ChatWindow requestId={activeChat.requestId} title={activeChat.title} onClose={() => setActiveChat(null)} />}
            {reviewModal && <ReviewForm targetUserId={reviewModal.targetUserId} targetUserName={reviewModal.targetUserName} requestId={reviewModal.requestId} onClose={() => setReviewModal(null)} onSuccess={() => { setReviewModal(null); fetchRequests(); }} />}
            {confirmModal && <ConfirmModal message={confirmModal.msg} onConfirm={confirmModal.onConfirm} onCancel={() => setConfirmModal(null)} />}
        </div>
    );
}
