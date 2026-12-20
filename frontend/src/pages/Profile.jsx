import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { User, ShieldCheck, AlertTriangle, Upload, Star, MapPin, Package, ArrowRight, Camera, CheckCircle, LogOut } from 'lucide-react';

export default function Profile() {
    const { user, updateUser, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState(null);

    const [form, setForm] = useState({
        firstName: '',
        lastName: '',
        name: user?.name || '',
        email: user?.email || '',
        phone: '',
        gender: '',
        aadhaarNumber: '',
        profilePhoto: '',
        idProofUrl: '',
        idProofFileName: '',
    });

    const [stats, setStats] = useState({
        averageRating: 0,
        reviewCount: 0,
        profileComplete: false,
        idVerified: false,
        pastOrders: [],
        reviewsReceived: [],
    });

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const res = await axios.get('http://localhost:8080/api/profile');
            const d = res.data;
            setForm({
                firstName: d.firstName || '',
                lastName: d.lastName || '',
                name: d.name || `${d.firstName || ''} ${d.lastName || ''}`.trim() || user?.name || '',
                email: d.email || user?.email || '',
                phone: d.phone || '',
                gender: d.gender || '',
                aadhaarNumber: d.aadhaarNumber || '',
                profilePhoto: d.profilePhoto || '',
                idProofUrl: d.idProofUrl || '',
                idProofFileName: d.idProofFileName || '',
            });
            setStats({
                averageRating: d.averageRating || 0,
                reviewCount: d.reviewCount || 0,
                profileComplete: !!d.profileComplete,
                idVerified: !!d.idVerified,
                pastOrders: d.pastOrders || [],
                reviewsReceived: d.reviewsReceived || [],
            });
            updateUser({ name: d.name, profileComplete: !!d.profileComplete });
        } catch (err) {
            console.error('Failed to load profile', err);
            const status = err.response?.status;
            let text = 'Failed to load profile details.';
            if (!err.response) {
                text = 'Cannot reach backend at http://localhost:8080. Please start the Spring Boot backend server.';
            } else if (status === 401 || status === 403) {
                text = 'Session expired or unauthorized. Please log out and log in again.';
            } else if (status === 404) {
                text = 'Profile API (/api/profile) not found (404). Please restart the Spring Boot backend.';
            } else {
                const serverData = err.response.data;
                const detail = typeof serverData === 'string' ? serverData : (serverData?.message || serverData?.error);
                text = detail ? `Error (${status}): ${detail}` : `Failed to load profile (HTTP ${status}).`;
            }
            setMessage({ type: 'error', text });
        } finally {
            setLoading(false);
        }
    };

    const compressImageToDataUrl = (file, maxDim = 800, quality = 0.8) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                if (!file.type.startsWith('image/')) {
                    resolve(reader.result);
                    return;
                }
                const img = new Image();
                img.onload = () => {
                    let { width, height } = img;
                    if (width > maxDim || height > maxDim) {
                        if (width > height) {
                            height = Math.round((height * maxDim) / width);
                            width = maxDim;
                        } else {
                            width = Math.round((width * maxDim) / height);
                            height = maxDim;
                        }
                    }
                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);
                    resolve(canvas.toDataURL('image/jpeg', quality));
                };
                img.onerror = () => resolve(reader.result);
                img.src = reader.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    };

    const handleFileUpload = async (file, field, fileNameField) => {
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            setMessage({ type: 'error', text: 'File size must be under 5 MB.' });
            return;
        }
        try {
            const dataUrl = await compressImageToDataUrl(file);
            setForm((prev) => ({
                ...prev,
                [field]: dataUrl,
                ...(fileNameField ? { [fileNameField]: file.name } : {}),
            }));
        } catch {
            setMessage({ type: 'error', text: 'Failed to process selected file.' });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage(null);

        if (!form.gender) {
            return setMessage({ type: 'error', text: 'Please select your gender (Male or Female).' });
        }
        if (!/^\d{12}$/.test(form.aadhaarNumber.trim())) {
            return setMessage({ type: 'error', text: 'Aadhaar number must be exactly 12 digits.' });
        }
        if (!form.profilePhoto) {
            return setMessage({ type: 'error', text: 'Please upload a profile photo.' });
        }
        if (!form.idProofUrl) {
            return setMessage({ type: 'error', text: 'Government-issued ID proof is mandatory.' });
        }

        setSaving(true);
        try {
            const payload = {
                gender: form.gender,
                aadhaarNumber: form.aadhaarNumber.trim(),
                profilePhoto: form.profilePhoto,
                idProofUrl: form.idProofUrl,
                idProofFileName: form.idProofFileName,
            };
            const res = await axios.put('http://localhost:8080/api/profile', payload);
            updateUser({
                name: res.data.name,
                profileComplete: !!res.data.profileComplete,
            });
            setMessage({ type: 'success', text: 'Profile and ID verification saved! You can now send and carry parcels.' });
            fetchProfile();
        } catch (err) {
            console.error('Save profile error:', err);
            const serverData = err.response?.data;
            const errMsg = typeof serverData === 'string'
                ? serverData
                : (serverData?.message || serverData?.error || err.message);
            setMessage({ type: 'error', text: errMsg ? `Failed to save profile: ${errMsg}` : 'Failed to save profile.' });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <p style={{ color: 'rgba(255,255,255,0.6)' }}>Loading profile...</p>
            </div>
        );
    }

    const inputStyle = {
        width: '100%',
        padding: '0.75rem 0.9rem',
        borderRadius: '10px',
        background: 'rgba(255,255,255,0.06)',
        border: '1px solid rgba(255,255,255,0.15)',
        color: '#fff',
        fontSize: '0.9rem',
        outline: 'none',
    };

    const readOnlyInputStyle = {
        ...inputStyle,
        background: 'rgba(255,255,255,0.03)',
        color: 'rgba(255,255,255,0.8)',
        cursor: 'not-allowed',
    };

    const labelStyle = {
        display: 'block',
        fontSize: '0.82rem',
        fontWeight: '600',
        color: 'rgba(255,255,255,0.75)',
        marginBottom: '0.45rem',
    };

    return (
        <div style={{ minHeight: '100vh', padding: '2rem 1rem', background: 'transparent' }}>
            <div style={{ maxWidth: '680px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* Header & Verification Status */}
                <div style={{
                    background: 'rgba(255,255,255,0.04)',
                    backdropFilter: 'blur(20px)',
                    border: stats.profileComplete
                        ? '1px solid rgba(16,185,129,0.35)'
                        : '1px solid rgba(245,158,11,0.4)',
                    borderRadius: '20px',
                    padding: '1.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1.25rem',
                    flexWrap: 'wrap',
                }}>
                    <div style={{
                        width: '76px',
                        height: '76px',
                        borderRadius: '50%',
                        overflow: 'hidden',
                        background: 'rgba(99,102,241,0.2)',
                        border: '2px solid rgba(255,255,255,0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                    }}>
                        {form.profilePhoto ? (
                            <img src={form.profilePhoto} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                            <User size={34} style={{ color: '#a5b4fc' }} />
                        )}
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#fff', marginBottom: '0.35rem' }}>
                            {form.name || 'Your Profile'}
                        </h1>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                            <span style={{
                                display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
                                fontSize: '0.85rem', fontWeight: '700', color: '#fbbf24',
                                background: 'rgba(245,158,11,0.15)', padding: '0.25rem 0.7rem', borderRadius: '999px'
                            }}>
                                <Star size={14} fill="#fbbf24" color="#fbbf24" />
                                {stats.averageRating ? stats.averageRating.toFixed(1) : '0.0'} ({stats.reviewCount} {stats.reviewCount === 1 ? 'review' : 'reviews'})
                            </span>
                            {stats.profileComplete ? (
                                <span style={{
                                    display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
                                    fontSize: '0.8rem', fontWeight: '700', color: '#6ee7b7',
                                    background: 'rgba(16,185,129,0.15)', padding: '0.25rem 0.7rem', borderRadius: '999px'
                                }}>
                                    <ShieldCheck size={14} /> Verified to Send & Carry
                                </span>
                            ) : (
                                <span style={{
                                    display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
                                    fontSize: '0.8rem', fontWeight: '700', color: '#fcd34d',
                                    background: 'rgba(245,158,11,0.15)', padding: '0.25rem 0.7rem', borderRadius: '999px'
                                }}>
                                    <AlertTriangle size={14} /> Profile & ID Proof Required to Send/Carry
                                </span>
                            )}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleLogout}
                        style={{
                            marginLeft: 'auto',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.45rem',
                            padding: '0.6rem 1.1rem',
                            borderRadius: '10px',
                            background: 'rgba(239,68,68,0.15)',
                            border: '1px solid rgba(239,68,68,0.35)',
                            color: '#fca5a5',
                            fontWeight: '700',
                            fontSize: '0.875rem',
                            cursor: 'pointer',
                        }}
                    >
                        <LogOut size={16} /> Logout
                    </button>
                </div>

                {message && (
                    <div style={{
                        padding: '0.9rem 1.1rem',
                        borderRadius: '12px',
                        background: message.type === 'success' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                        border: `1px solid ${message.type === 'success' ? 'rgba(16,185,129,0.35)' : 'rgba(239,68,68,0.35)'}`,
                        color: message.type === 'success' ? '#6ee7b7' : '#fca5a5',
                        fontSize: '0.9rem',
                        fontWeight: '600',
                    }}>
                        {message.text}
                    </div>
                )}

                {/* Single-Column Vertical Profile Form */}
                <form onSubmit={handleSubmit} style={{
                    background: 'rgba(255,255,255,0.04)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '20px',
                    padding: '1.75rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1.15rem',
                }}>
                    <h2 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#fff', marginBottom: '0.25rem' }}>
                        Personal & KYC Details
                    </h2>

                    {/* Auto-retrieved from Registration/Login */}
                    <div>
                        <label style={labelStyle}>First Name</label>
                        <input type="text" value={form.firstName} readOnly style={readOnlyInputStyle} />
                    </div>

                    <div>
                        <label style={labelStyle}>Last Name</label>
                        <input type="text" value={form.lastName || '-'} readOnly style={readOnlyInputStyle} />
                    </div>

                    <div>
                        <label style={labelStyle}>Email Address</label>
                        <input type="email" value={form.email} readOnly style={readOnlyInputStyle} />
                    </div>

                    <div>
                        <label style={labelStyle}>Phone Number</label>
                        <input type="text" value={form.phone || 'Not provided'} readOnly style={readOnlyInputStyle} />
                    </div>

                    {/* Editable KYC Fields */}
                    <div>
                        <label style={labelStyle}>Gender *</label>
                        <div style={{ display: 'flex', gap: '0.75rem' }}>
                            {['Male', 'Female'].map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    onClick={() => setForm({ ...form, gender: option })}
                                    style={{
                                        flex: 1,
                                        padding: '0.75rem',
                                        borderRadius: '10px',
                                        cursor: 'pointer',
                                        fontWeight: '600',
                                        fontSize: '0.9rem',
                                        background: form.gender === option ? 'rgba(99,102,241,0.25)' : 'rgba(255,255,255,0.05)',
                                        border: form.gender === option ? '1px solid #6366f1' : '1px solid rgba(255,255,255,0.15)',
                                        color: form.gender === option ? '#a5b4fc' : 'rgba(255,255,255,0.7)',
                                    }}
                                >
                                    {option}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label style={labelStyle}>Aadhaar Number (12 Digits) *</label>
                        <input
                            type="text"
                            maxLength={12}
                            value={form.aadhaarNumber}
                            onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value.replace(/\D/g, '') })}
                            placeholder="123456789012"
                            required
                            style={inputStyle}
                        />
                    </div>

                    {/* Profile Photo Upload */}
                    <div style={{
                        padding: '1rem',
                        borderRadius: '12px',
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px dashed rgba(255,255,255,0.2)',
                    }}>
                        <label style={labelStyle}>Profile Photo *</label>
                        <label style={{
                            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                            padding: '0.55rem 0.9rem', borderRadius: '8px', cursor: 'pointer',
                            background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.4)',
                            color: '#a5b4fc', fontSize: '0.85rem', fontWeight: '600',
                        }}>
                            <Camera size={15} />
                            {form.profilePhoto ? 'Change Photo' : 'Upload Photo'}
                            <input
                                type="file"
                                accept="image/*"
                                style={{ display: 'none' }}
                                onChange={(e) => handleFileUpload(e.target.files?.[0], 'profilePhoto')}
                            />
                        </label>
                        {form.profilePhoto && (
                            <span style={{ marginLeft: '0.75rem', fontSize: '0.8rem', color: '#6ee7b7' }}>
                                ✓ Photo uploaded
                            </span>
                        )}
                    </div>

                    {/* Government ID Proof Upload */}
                    <div style={{
                        padding: '1rem',
                        borderRadius: '12px',
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px dashed rgba(255,255,255,0.2)',
                    }}>
                        <label style={labelStyle}>Government-Issued ID Proof (Mandatory) *</label>
                        <label style={{
                            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                            padding: '0.55rem 0.9rem', borderRadius: '8px', cursor: 'pointer',
                            background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.4)',
                            color: '#6ee7b7', fontSize: '0.85rem', fontWeight: '600',
                        }}>
                            <Upload size={15} />
                            {form.idProofUrl ? 'Replace ID Proof' : 'Upload Govt ID'}
                            <input
                                type="file"
                                accept="image/*,.pdf"
                                style={{ display: 'none' }}
                                onChange={(e) => handleFileUpload(e.target.files?.[0], 'idProofUrl', 'idProofFileName')}
                            />
                        </label>
                        {form.idProofUrl && (
                            <span style={{ marginLeft: '0.75rem', fontSize: '0.8rem', color: '#6ee7b7' }}>
                                <CheckCircle size={13} style={{ display: 'inline', marginRight: '0.25rem' }} />
                                {form.idProofFileName || 'ID Proof Uploaded'}
                            </span>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={saving}
                        style={{
                            width: '100%',
                            padding: '0.9rem',
                            borderRadius: '12px',
                            border: 'none',
                            cursor: saving ? 'not-allowed' : 'pointer',
                            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                            color: '#fff',
                            fontWeight: '700',
                            fontSize: '0.95rem',
                            marginTop: '0.25rem',
                        }}
                    >
                        {saving ? 'Saving...' : 'Save Profile & Verify ID'}
                    </button>
                </form>

                {/* Past Orders Section */}
                <div style={{
                    background: 'rgba(255,255,255,0.04)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '20px',
                    padding: '1.75rem',
                }}>
                    <h2 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#fff', marginBottom: '1rem' }}>
                        Past Orders ({stats.pastOrders.length})
                    </h2>
                    {stats.pastOrders.length === 0 ? (
                        <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.9rem' }}>
                            No completed or past orders yet.
                        </p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                            {stats.pastOrders.map((order) => (
                                <div key={order.requestId} style={{
                                    padding: '1rem 1.25rem',
                                    borderRadius: '14px',
                                    background: 'rgba(255,255,255,0.03)',
                                    border: '1px solid rgba(255,255,255,0.08)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '0.5rem',
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                        <MapPin size={14} style={{ color: '#10b981' }} />
                                        <span style={{ fontWeight: '700', color: '#fff' }}>{order.pickupLocation}</span>
                                        <ArrowRight size={14} style={{ color: 'rgba(255,255,255,0.4)' }} />
                                        <span style={{ fontWeight: '700', color: '#fff' }}>{order.deliveryLocation}</span>
                                        <span style={{
                                            fontSize: '0.7rem', fontWeight: '700',
                                            padding: '0.15rem 0.5rem', borderRadius: '6px',
                                            background: order.role === 'CARRIER' ? 'rgba(16,185,129,0.15)' : 'rgba(99,102,241,0.15)',
                                            color: order.role === 'CARRIER' ? '#6ee7b7' : '#a5b4fc',
                                        }}>
                                            {order.role}
                                        </span>
                                        <span style={{
                                            fontSize: '0.7rem', fontWeight: '700',
                                            padding: '0.15rem 0.5rem', borderRadius: '6px',
                                            background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.75)',
                                        }}>
                                            {order.status}
                                        </span>
                                    </div>
                                    <p style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.6)' }}>
                                        <Package size={13} style={{ display: 'inline', marginRight: '0.35rem' }} />
                                        {order.parcelDescription} • With: {order.counterpartyName}
                                    </p>
                                    <div>
                                        {order.ratingGiven ? (
                                            <span style={{
                                                display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
                                                background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.3)',
                                                color: '#fcd34d', padding: '0.3rem 0.65rem', borderRadius: '8px',
                                                fontSize: '0.8rem', fontWeight: '700',
                                            }}>
                                                <Star size={13} fill="#fbbf24" color="#fbbf24" />
                                                Rating Given: {order.ratingGiven}/5
                                            </span>
                                        ) : (
                                            <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)' }}>
                                                No rating given
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
