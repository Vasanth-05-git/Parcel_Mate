import { MessageCircle } from 'lucide-react';
import axios from 'axios';
import GlareHover from './GlareHover';

export default function CarrierNotifications({ requests, routes, onChatStart, onStatusUpdate }) {
    // if (requests.length === 0) return null; // content: keep visible for confirmation

    return (
        <div style={{ marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MessageCircle /> Inbox <span style={{ fontSize: '1rem', backgroundColor: '#ef4444', color: 'white', padding: '0.1rem 0.5rem', borderRadius: '999px' }}>{requests.length}</span>
            </h2>
            {requests.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: '#f9fafb', borderRadius: '0.5rem', color: 'var(--text-muted)' }}>
                    No new requests.
                </div>
            ) : (
                <div style={{ display: 'grid', gap: '1rem' }}>
                    {requests.map(req => (
                        <div key={req.id} className="card" style={{ borderLeft: '4px solid #3b82f6' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div>
                                    <h4 style={{ fontWeight: '600', fontSize: '1.1rem' }}>Request from {req.senderName}</h4>
                                    <p style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{req.parcelDescription}</p>
                                    <p style={{ fontSize: '0.875rem' }}>For Route: <strong>{routes.find(r => r.id === req.routeId)?.originCity} ➝ {routes.find(r => r.id === req.routeId)?.destinationCity}</strong></p>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'flex-end' }}>
                                    <GlareHover
                                        as="button"
                                        onClick={() => onChatStart(req)}
                                        className="btn btn-outline"
                                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', justifyContent: 'center' }}
                                    >
                                        <MessageCircle size={18} /> Chat First
                                    </GlareHover>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button onClick={() => onStatusUpdate(req.id, 'ACCEPTED')} className="btn btn-primary">Accept</button>
                                        <button onClick={() => onStatusUpdate(req.id, 'DECLINED')} className="btn btn-outline" style={{ borderColor: '#ef4444', color: '#ef4444' }}>Decline</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
