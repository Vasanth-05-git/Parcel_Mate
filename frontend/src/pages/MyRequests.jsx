import { useState, useEffect } from 'react';
import axios from 'axios';
import { MessageCircle } from 'lucide-react';
import ChatWindow from '../components/ChatWindow';
import ReviewForm from '../components/ReviewForm';
import GlareHover from '../components/GlareHover';
import LocationService from '../services/LocationService';
import TrackingMap from '../components/TrackingMap';

export default function MyRequests() {
    const [requests, setRequests] = useState([]);
    const [activeChat, setActiveChat] = useState(null); // { requestId, title }
    const [reviewModal, setReviewModal] = useState(null); // { targetUserId, targetUserName }
    const [loading, setLoading] = useState(true);
    const [trackingRequestId, setTrackingRequestId] = useState(null);
    const [carrierLocation, setCarrierLocation] = useState(null);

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

        return () => {
            if (subscription) subscription.unsubscribe();
        };
    }, [trackingRequestId]);

    useEffect(() => {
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
        fetchRequests();
    }, []);

    if (loading) return <div className="container" style={{ padding: '2rem' }}>Loading...</div>;

    return (
        <div className="container" style={{ padding: '2rem 1rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem' }}>My Parcel Requests</h2>

            {requests.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>You haven't made any requests yet.</div>
            ) : (
                <div style={{ display: 'grid', gap: '1rem' }}>
                    {requests.map(req => (
                        <div key={req.id}>
                            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <h3 style={{ fontWeight: '600', fontSize: '1.1rem' }}>Request #{req.id ? req.id.substring(req.id.length - 4) : ''}</h3>
                                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{req.parcelDescription}</p>
                                    <div style={{ marginTop: '0.5rem' }}>
                                        <span style={{
                                            padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: '600',
                                            backgroundColor: req.status === 'ACCEPTED' ? '#d1fae5' : '#e5e7eb',
                                            color: req.status === 'ACCEPTED' ? '#065f46' : '#374151'
                                        }}>
                                            {req.status}
                                        </span>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <GlareHover
                                        as="button"
                                        onClick={() => setActiveChat({ requestId: req.id, title: 'Chat with Carrier' })}
                                        className="btn btn-outline"
                                        style={{ padding: '0.5rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                                    >
                                        <MessageCircle size={18} /> Chat
                                    </GlareHover>

                                    {(req.status === 'ACCEPTED' || req.status === 'PICKED_UP') && (
                                        <button
                                            onClick={() => setTrackingRequestId(trackingRequestId === req.id ? null : req.id)}
                                            className="btn btn-outline"
                                            style={{
                                                padding: '0.5rem 0.75rem',
                                                backgroundColor: trackingRequestId === req.id ? '#1c2c69' : 'transparent',
                                                color: trackingRequestId === req.id ? 'white' : 'inherit'
                                            }}
                                        >
                                            {trackingRequestId === req.id ? 'Hide Map' : 'Track'}
                                        </button>
                                    )}

                                    {req.status === 'DELIVERED' && (
                                        <GlareHover
                                            as="button"
                                            onClick={() => setReviewModal({ targetUserId: req.travellerId, targetUserName: req.travellerName || 'Carrier' })}
                                            className="btn btn-primary"
                                            style={{ padding: '0.5rem 0.75rem' }}
                                        >
                                            Rate
                                        </GlareHover>
                                    )}

                                    {['CANCELLED', 'DECLINED', 'REQUESTED'].includes(req.status) && (
                                        <button
                                            onClick={async () => {
                                                if (!confirm('Are you sure you want to delete this request?')) return;
                                                try {
                                                    await axios.delete(`http://localhost:8080/api/requests/${req.id}`);
                                                    setRequests(requests.filter(r => r.id !== req.id));
                                                } catch (error) {
                                                    alert('Failed to delete request');
                                                }
                                            }}
                                            className="btn btn-outline"
                                            style={{ padding: '0.5rem 0.75rem', borderColor: '#ef4444', color: '#ef4444' }}
                                        >
                                            Delete
                                        </button>
                                    )}

                                    {req.status === 'REQUESTED' && (
                                        <button
                                            onClick={async () => {
                                                if (!confirm('Cancel request?')) return;
                                                try {
                                                    await axios.put(`http://localhost:8080/api/requests/${req.id}/update-status`, { status: "CANCELLED" });
                                                    setRequests(requests.map(r => r.id === req.id ? { ...r, status: "CANCELLED" } : r));
                                                } catch (e) { alert('Failed to cancel'); }
                                            }}
                                            className="btn btn-outline"
                                            style={{ padding: '0.5rem 0.75rem', borderColor: '#f59e0b', color: '#f59e0b' }}
                                        >
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            </div>
                            {trackingRequestId === req.id && (
                                <div style={{ marginTop: '1rem', width: '100%' }}>
                                    <TrackingMap location={carrierLocation} carrierName={req.travellerName} />
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {activeChat && (
                <ChatWindow
                    requestId={activeChat.requestId}
                    title={activeChat.title}
                    onClose={() => setActiveChat(null)}
                />
            )}

            {reviewModal && (
                <ReviewForm
                    targetUserId={reviewModal.targetUserId}
                    targetUserName={reviewModal.targetUserName}
                    onClose={() => setReviewModal(null)}
                    onSuccess={() => setReviewModal(null)}
                />
            )}
        </div>
    );
}
