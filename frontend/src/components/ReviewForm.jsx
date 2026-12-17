import { useState } from 'react';
import axios from 'axios';
import { Star, X } from 'lucide-react';

export default function ReviewForm({ targetUserId, targetUserName, requestId, onClose, onSuccess }) {
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (rating === 0) {
            setErrorMsg('Please select a star rating');
            return;
        }
        setErrorMsg('');
        setSubmitting(true);

        try {
            await axios.post('http://localhost:8080/api/reviews', {
                targetUserId,
                requestId,
                rating,
                comment
            });
            alert('Review submitted!');
            if (onSuccess) onSuccess();
            onClose();
        } catch (error) {
            console.error(error);
            const serverMsg = typeof error.response?.data === 'string'
                ? error.response.data
                : error.response?.data?.message;
            setErrorMsg(serverMsg || 'Failed to submit review');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '1rem'
        }}>
            <div style={{
                width: '420px', maxWidth: '100%',
                background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
                border: '1px solid rgba(255,255,255,0.15)', borderRadius: '20px',
                padding: '1.75rem', boxShadow: '0 25px 60px rgba(0,0,0,0.6)', color: '#fff'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#fff' }}>Review {targetUserName}</h3>
                    <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '8px', padding: '0.35rem', cursor: 'pointer', color: '#fff', display: 'flex' }}><X size={18} /></button>
                </div>

                {errorMsg && (
                    <div style={{
                        background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.35)',
                        color: '#fca5a5', padding: '0.65rem 0.85rem', borderRadius: '10px',
                        fontSize: '0.85rem', marginBottom: '1rem'
                    }}>
                        {errorMsg}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', justifyContent: 'center' }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.2rem' }}
                            >
                                <Star
                                    size={32}
                                    fill={star <= rating ? "#fbbf24" : "none"}
                                    color={star <= rating ? "#fbbf24" : "#6b7280"}
                                />
                            </button>
                        ))}
                    </div>

                    <div style={{ marginBottom: '1.25rem' }}>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: 'rgba(255,255,255,0.75)', marginBottom: '0.45rem' }}>Comment</label>
                        <textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            rows="4"
                            placeholder="How was your experience?"
                            required
                            style={{
                                width: '100%', padding: '0.75rem', borderRadius: '12px',
                                background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)',
                                color: '#fff', fontSize: '0.9rem', outline: 'none', resize: 'vertical'
                            }}
                        ></textarea>
                    </div>

                    <button type="submit" className="btn btn-primary" style={{
                        width: '100%', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                        color: '#fff', fontWeight: '700', borderRadius: '12px', padding: '0.8rem'
                    }} disabled={submitting}>
                        {submitting ? 'Submitting...' : 'Submit Review'}
                    </button>
                </form>
            </div>
        </div>
    );
}
