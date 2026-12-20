import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    User, ShieldCheck, ShieldAlert, AlertTriangle, Upload, Star,
    MapPin, Package, ArrowRight, Camera, LogOut, ExternalLink, Lock, Clock, XCircle
} from 'lucide-react';

const VERIFICATION_BADGES = {
    NOT_VERIFIED: { label: 'NOT_VERIFIED', text: 'Not Verified', color: '#cbd5e1', bg: 'rgba(148,163,184,0.15)', border: 'rgba(148,163,184,0.3)', icon: ShieldAlert },
    PENDING: { label: 'PENDING', text: 'Pending Verification', color: '#fcd34d', bg: 'rgba(245,158,11,0.15)', border: 'rgba(245,158,11,0.35)', icon: Clock },
    VERIFIED: { label: 'VERIFIED', text: 'Identity Verified', color: '#6ee7b7', bg: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.35)', icon: ShieldCheck },
    REJECTED: { label: 'REJECTED', text: 'Verification Rejected', color: '#fca5a5', bg: 'rgba(239,68,68,0.15)', border: 'rgba(239,68,68,0.35)', icon: XCircle },
};

export default function Profile() {
    const { user, updateUser, logout } = useAuth();
    const navigate = useNavigate();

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
        profilePhoto: '',
    });

    const [stats, setStats] = useState({
        averageRating: 0,
        reviewCount: 0,
        profileComplete: false,
        verificationStatus: 'NOT_VERIFIED',
        verificationMethod: null,
        maskedAadhaar: null,
        altIdType: null,
        altIdFileName: null,
        verifiedAt: null,
        verificationFailureReason: null,
        pastOrders: [],
    });

    // Identity Verification UI state
    const [showVerifyPanel, setShowVerifyPanel] = useState(false);
    const [verifyTab, setVerifyTab] = useState('aadhaar'); // 'aadhaar' | 'alternative'
    const [ekycFile, setEkycFile] = useState(null);
    const [shareCode, setShareCode] = useState('');
    const [consent, setConsent] = useState(false);
    const [altIdType, setAltIdType] = useState('PASSPORT');
    const [altIdFile, setAltIdFile] = useState(null);
    const [altConsent, setAltConsent] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [verifyMsg, setVerifyMsg] = useState(null);

    useEffect(() => {
        fetchProfile();
    }, []);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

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
                profilePhoto: d.profilePhoto || '',
            });
            setStats({
                averageRating: d.averageRating || 0,
                reviewCount: d.reviewCount || 0,
                profileComplete: !!d.profileComplete,
                verificationStatus: d.verificationStatus || 'NOT_VERIFIED',
                verificationMethod: d.verificationMethod || null,
                maskedAadhaar: d.maskedAadhaar || null,
                altIdType: d.altIdType || null,
                altIdFileName: d.altIdFileName || null,
                verifiedAt: d.verifiedAt || null,
                verificationFailureReason: d.verificationFailureReason || null,
                pastOrders: d.pastOrders || [],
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

    const handlePhotoUpload = async (file) => {
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            setMessage({ type: 'error', text: 'Photo size must be under 5 MB.' });
            return;
        }
        try {
            const dataUrl = await compressImageToDataUrl(file);
            setForm((prev) => ({ ...prev, profilePhoto: dataUrl }));
        } catch {
            setMessage({ type: 'error', text: 'Failed to process selected photo.' });
        }
    };

    const handleSubmitProfile = async (e) => {
        e.preventDefault();
        setMessage(null);
        if (!form.gender) {
            return setMessage({ type: 'error', text: 'Please select your gender (Male or Female).' });
        }
        if (!form.profilePhoto) {
            return setMessage({ type: 'error', text: 'Please upload a profile photo.' });
        }

        setSaving(true);
        try {
            const res = await axios.put('http://localhost:8080/api/profile', {
                gender: form.gender,
                profilePhoto: form.profilePhoto,
            });
            updateUser({
                name: res.data.name,
                profileComplete: !!res.data.profileComplete,
            });
            setMessage({ type: 'success', text: 'Profile details saved successfully!' });
            fetchProfile();
        } catch (err) {
            const serverData = err.response?.data;
            const errMsg = typeof serverData === 'string'
                ? serverData
                : (serverData?.message || serverData?.error || err.message);
            setMessage({ type: 'error', text: errMsg ? `Failed to save profile: ${errMsg}` : 'Failed to save profile.' });
        } finally {
            setSaving(false);
        }
    };

    const handleAadhaarVerify = async (e) => {
        e.preventDefault();
        setVerifyMsg(null);

        if (!ekycFile) {
            return setVerifyMsg({ type: 'error', text: 'Please select your Aadhaar Offline e-KYC ZIP file.' });
        }
        if (!ekycFile.name.toLowerCase().endsWith('.zip')) {
            return setVerifyMsg({ type: 'error', text: 'Only .zip files downloaded from UIDAI are allowed.' });
        }
        if (ekycFile.size > 2 * 1024 * 1024) {
            return setVerifyMsg({ type: 'error', text: 'ZIP file size must not exceed 2 MB.' });
        }
        if (!/^\d{4}$/.test(shareCode.trim())) {
            return setVerifyMsg({ type: 'error', text: 'Please enter the valid 4-digit Share Code.' });
        }
        if (!consent) {
            return setVerifyMsg({ type: 'error', text: 'Please check the consent box to proceed with verification.' });
        }

        const fd = new FormData();
        fd.append('file', ekycFile);
        fd.append('shareCode', shareCode.trim());
        fd.append('consent', 'true');

        setVerifying(true);
        try {
            const res = await axios.post('http://localhost:8080/api/identity/aadhaar-ekyc', fd, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            const data = res.data;
            setShareCode('');
            setEkycFile(null);
            if (data.status === 'VERIFIED') {
                setVerifyMsg({ type: 'success', text: 'Identity verified successfully via Aadhaar Offline e-KYC!' });
                setShowVerifyPanel(false);
            } else if (data.status === 'PENDING') {
                setVerifyMsg({ type: 'warning', text: data.failureReason || 'Verification is pending review/configuration.' });
            } else {
                setVerifyMsg({ type: 'error', text: data.failureReason || 'Verification failed. Please check your file and Share Code.' });
            }
            fetchProfile();
        } catch (err) {
            const msg = err.response?.data?.message || err.response?.data || err.message || 'Verification failed.';
            setVerifyMsg({ type: 'error', text: typeof msg === 'string' ? msg : 'Verification failed.' });
        } finally {
            setVerifying(false);
        }
    };

    const handleAltIdSubmit = async (e) => {
        e.preventDefault();
        setVerifyMsg(null);

        if (!altIdFile) {
            return setVerifyMsg({ type: 'error', text: 'Please upload a valid government ID document (JPG, PNG, or PDF).' });
        }
        if (altIdFile.size > 5 * 1024 * 1024) {
            return setVerifyMsg({ type: 'error', text: 'File size must not exceed 5 MB.' });
        }
        if (!altConsent) {
            return setVerifyMsg({ type: 'error', text: 'Please accept the verification consent.' });
        }

        const fd = new FormData();
        fd.append('file', altIdFile);
        fd.append('idType', altIdType);
        fd.append('consent', 'true');

        setVerifying(true);
        try {
            const res = await axios.post('http://localhost:8080/api/identity/alternative', fd, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setAltIdFile(null);
            setVerifyMsg({
                type: 'warning',
                text: res.data.failureReason || 'Government ID submitted and pending manual review.',
            });
            setShowVerifyPanel(false);
            fetchProfile();
        } catch (err) {
            const msg = err.response?.data?.message || err.response?.data || err.message || 'Submission failed.';
            setVerifyMsg({ type: 'error', text: typeof msg === 'string' ? msg : 'Submission failed.' });
        } finally {
            setVerifying(false);
        }
    };

    if (loading) {
        return (
            <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <p style={{ color: 'rgba(255,255,255,0.6)' }}>Loading profile...</p>
            </div>
        );
    }

    const badge = VERIFICATION_BADGES[stats.verificationStatus] || VERIFICATION_BADGES.NOT_VERIFIED;
    const BadgeIcon = badge.icon;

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
                {/* Header & Status + Logout */}
                <div style={{
                    background: 'rgba(255,255,255,0.04)',
                    backdropFilter: 'blur(20px)',
                    border: `1px solid ${badge.border}`,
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
                            <span style={{
                                display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
                                fontSize: '0.8rem', fontWeight: '700', color: badge.color,
                                background: badge.bg, border: `1px solid ${badge.border}`,
                                padding: '0.25rem 0.7rem', borderRadius: '999px'
                            }}>
                                <BadgeIcon size={14} /> {badge.text}
                            </span>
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

                {/* Dedicated Identity Verification Section */}
                <div style={{
                    background: 'rgba(255,255,255,0.04)',
                    backdropFilter: 'blur(20px)',
                    border: `1px solid ${badge.border}`,
                    borderRadius: '20px',
                    padding: '1.75rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                        <div>
                            <h2 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#fff', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <ShieldCheck size={20} style={{ color: badge.color }} /> Identity Verification
                            </h2>
                            <p style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.55)', marginTop: '0.2rem' }}>
                                Mandatory before sending or carrying parcels. We never store raw Aadhaar files, full Aadhaar numbers, or Share Codes.
                            </p>
                        </div>
                        <span style={{
                            fontSize: '0.75rem', fontWeight: '800', letterSpacing: '0.04em',
                            color: badge.color, background: badge.bg, border: `1px solid ${badge.border}`,
                            padding: '0.3rem 0.75rem', borderRadius: '999px'
                        }}>
                            {badge.label}
                        </span>
                    </div>

                    {/* Verification Details Summary */}
                    {(stats.maskedAadhaar || stats.verificationMethod || stats.verifiedAt) && (
                        <div style={{
                            padding: '0.85rem 1rem', borderRadius: '12px',
                            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
                            fontSize: '0.85rem', color: 'rgba(255,255,255,0.75)',
                            display: 'flex', flexDirection: 'column', gap: '0.3rem'
                        }}>
                            {stats.verificationMethod && (
                                <div>Method: <strong>{stats.verificationMethod === 'AADHAAR_OFFLINE_EKYC' ? 'Aadhaar Offline e-KYC' : `Alternative Govt ID (${stats.altIdType || 'ID'})`}</strong></div>
                            )}
                            {stats.maskedAadhaar && (
                                <div>Masked Aadhaar Reference: <strong>{stats.maskedAadhaar}</strong></div>
                            )}
                            {stats.verifiedAt && (
                                <div>Verified At: <strong>{new Date(stats.verifiedAt).toLocaleString('en-IN')}</strong></div>
                            )}
                        </div>
                    )}

                    {/* Failure / Pending Reason */}
                    {stats.verificationFailureReason && stats.verificationStatus !== 'VERIFIED' && (
                        <div style={{
                            padding: '0.8rem 1rem', borderRadius: '12px',
                            background: stats.verificationStatus === 'REJECTED' ? 'rgba(239,68,68,0.12)' : 'rgba(245,158,11,0.12)',
                            border: `1px solid ${stats.verificationStatus === 'REJECTED' ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.3)'}`,
                            color: stats.verificationStatus === 'REJECTED' ? '#fca5a5' : '#fcd34d',
                            fontSize: '0.85rem',
                        }}>
                            <AlertTriangle size={14} style={{ display: 'inline', marginRight: '0.4rem' }} />
                            {stats.verificationFailureReason}
                        </div>
                    )}

                    {verifyMsg && (
                        <div style={{
                            padding: '0.8rem 1rem', borderRadius: '12px',
                            background: verifyMsg.type === 'success' ? 'rgba(16,185,129,0.15)' : verifyMsg.type === 'warning' ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
                            border: `1px solid ${verifyMsg.type === 'success' ? 'rgba(16,185,129,0.35)' : verifyMsg.type === 'warning' ? 'rgba(245,158,11,0.35)' : 'rgba(239,68,68,0.35)'}`,
                            color: verifyMsg.type === 'success' ? '#6ee7b7' : verifyMsg.type === 'warning' ? '#fcd34d' : '#fca5a5',
                            fontSize: '0.85rem', fontWeight: '600',
                        }}>
                            {verifyMsg.text}
                        </div>
                    )}

                    {stats.verificationStatus !== 'VERIFIED' && (
                        <div>
                            <button
                                type="button"
                                onClick={() => setShowVerifyPanel((v) => !v)}
                                style={{
                                    padding: '0.75rem 1.35rem', borderRadius: '12px', border: 'none',
                                    background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
                                    color: '#fff', fontWeight: '700', fontSize: '0.9rem', cursor: 'pointer',
                                }}
                            >
                                {showVerifyPanel
                                    ? 'Hide Verification Form'
                                    : stats.verificationStatus === 'REJECTED'
                                        ? 'Retry Verification with Aadhaar'
                                        : 'Verify with Aadhaar'}
                            </button>
                        </div>
                    )}

                    {showVerifyPanel && stats.verificationStatus !== 'VERIFIED' && (
                        <div style={{
                            marginTop: '0.5rem', padding: '1.25rem', borderRadius: '14px',
                            background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(255,255,255,0.12)',
                            display: 'flex', flexDirection: 'column', gap: '1rem',
                        }}>
                            {/* Tabs: Aadhaar Offline e-KYC vs Alternative Govt ID */}
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                {[
                                    { key: 'aadhaar', label: 'Aadhaar Offline e-KYC' },
                                    { key: 'alternative', label: 'Alternative Govt ID' },
                                ].map((t) => (
                                    <button
                                        key={t.key}
                                        type="button"
                                        onClick={() => { setVerifyTab(t.key); setVerifyMsg(null); }}
                                        style={{
                                            flex: 1, padding: '0.6rem', borderRadius: '10px', cursor: 'pointer',
                                            fontWeight: '600', fontSize: '0.82rem',
                                            background: verifyTab === t.key ? 'rgba(99,102,241,0.25)' : 'rgba(255,255,255,0.05)',
                                            border: verifyTab === t.key ? '1px solid #6366f1' : '1px solid rgba(255,255,255,0.12)',
                                            color: verifyTab === t.key ? '#a5b4fc' : 'rgba(255,255,255,0.65)',
                                        }}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>

                            {verifyTab === 'aadhaar' ? (
                                <form onSubmit={handleAadhaarVerify} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                                    <div style={{
                                        padding: '0.75rem 0.9rem', borderRadius: '10px',
                                        background: 'rgba(59,130,246,0.12)', border: '1px solid rgba(59,130,246,0.3)',
                                        fontSize: '0.82rem', color: '#bfdbfe', lineHeight: '1.5',
                                    }}>
                                        Download your encrypted Offline Paperless e-KYC ZIP file from the official UIDAI portal:{' '}
                                        <a
                                            href="https://myaadhaar.uidai.gov.in/"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            style={{ color: '#60a5fa', fontWeight: '700', textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}
                                        >
                                            myaadhaar.uidai.gov.in <ExternalLink size={12} />
                                        </a>
                                    </div>

                                    <div>
                                        <label style={labelStyle}>Aadhaar Offline e-KYC ZIP File (max 2 MB) *</label>
                                        <input
                                            type="file"
                                            accept=".zip"
                                            onChange={(e) => setEkycFile(e.target.files?.[0] || null)}
                                            style={{ ...inputStyle, padding: '0.6rem' }}
                                        />
                                    </div>

                                    <div>
                                        <label style={labelStyle}>
                                            <Lock size={12} style={{ display: 'inline', marginRight: '0.3rem' }} />
                                            4-Digit Share Code *
                                        </label>
                                        <input
                                            type="password"
                                            maxLength={4}
                                            value={shareCode}
                                            onChange={(e) => setShareCode(e.target.value.replace(/\D/g, ''))}
                                            placeholder="Enter 4-digit Share Code"
                                            style={inputStyle}
                                        />
                                    </div>

                                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', fontSize: '0.8rem', color: 'rgba(255,255,255,0.75)', cursor: 'pointer', lineHeight: '1.45' }}>
                                        <input
                                            type="checkbox"
                                            checked={consent}
                                            onChange={(e) => setConsent(e.target.checked)}
                                            style={{ marginTop: '0.2rem' }}
                                        />
                                        <span>
                                            I voluntarily consent to ParcelMate extracting and validating my Aadhaar Offline e-KYC XML digital signature solely to verify my identity against my registered account details. I understand that ParcelMate deletes the ZIP/XML immediately after processing and does not store my full Aadhaar number or Share Code.
                                        </span>
                                    </label>

                                    <button
                                        type="submit"
                                        disabled={verifying}
                                        style={{
                                            width: '100%', padding: '0.8rem', borderRadius: '10px', border: 'none',
                                            background: 'linear-gradient(135deg, #10b981, #059669)',
                                            color: '#fff', fontWeight: '700', fontSize: '0.9rem',
                                            cursor: verifying ? 'not-allowed' : 'pointer',
                                        }}
                                    >
                                        {verifying ? 'Verifying Digital Signature...' : 'Submit & Verify Aadhaar e-KYC'}
                                    </button>
                                </form>
                            ) : (
                                <form onSubmit={handleAltIdSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                                    <div>
                                        <label style={labelStyle}>Government ID Type *</label>
                                        <select
                                            value={altIdType}
                                            onChange={(e) => setAltIdType(e.target.value)}
                                            style={{ ...inputStyle, background: '#1e293b' }}
                                        >
                                            <option value="PASSPORT">Passport</option>
                                            <option value="DRIVING_LICENSE">Driving License</option>
                                            <option value="VOTER_ID">Voter ID</option>
                                            <option value="PAN_CARD">PAN Card</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label style={labelStyle}>Upload Document (JPG, PNG, or PDF, max 5 MB) *</label>
                                        <input
                                            type="file"
                                            accept=".jpg,.jpeg,.png,.pdf"
                                            onChange={(e) => setAltIdFile(e.target.files?.[0] || null)}
                                            style={{ ...inputStyle, padding: '0.6rem' }}
                                        />
                                    </div>

                                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', fontSize: '0.8rem', color: 'rgba(255,255,255,0.75)', cursor: 'pointer', lineHeight: '1.45' }}>
                                        <input
                                            type="checkbox"
                                            checked={altConsent}
                                            onChange={(e) => setAltConsent(e.target.checked)}
                                            style={{ marginTop: '0.2rem' }}
                                        />
                                        <span>
                                            I consent to submitting this government ID for manual identity verification on ParcelMate. Status will remain PENDING until verified.
                                        </span>
                                    </label>

                                    <button
                                        type="submit"
                                        disabled={verifying}
                                        style={{
                                            width: '100%', padding: '0.8rem', borderRadius: '10px', border: 'none',
                                            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                            color: '#fff', fontWeight: '700', fontSize: '0.9rem',
                                            cursor: verifying ? 'not-allowed' : 'pointer',
                                        }}
                                    >
                                        {verifying ? 'Submitting...' : 'Submit for Manual Verification'}
                                    </button>
                                </form>
                            )}
                        </div>
                    )}
                </div>

                {/* Single-Column Vertical Personal Details Form */}
                <form onSubmit={handleSubmitProfile} style={{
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
                        Personal Details
                    </h2>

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

                    <div>
                        <label style={labelStyle}>Gender *</label>
                        <div style={{ display: 'flex', gap: '0.75rem' }}>
                            {['Male', 'Female'].map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    onClick={() => setForm({ ...form, gender: option })}
                                    style={{
                                        flex: 1, padding: '0.75rem', borderRadius: '10px', cursor: 'pointer',
                                        fontWeight: '600', fontSize: '0.9rem',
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

                    <div style={{
                        padding: '1rem', borderRadius: '12px',
                        background: 'rgba(255,255,255,0.03)', border: '1px dashed rgba(255,255,255,0.2)',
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
                                onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                            />
                        </label>
                        {form.profilePhoto && (
                            <span style={{ marginLeft: '0.75rem', fontSize: '0.8rem', color: '#6ee7b7' }}>
                                ✓ Photo uploaded
                            </span>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={saving}
                        style={{
                            width: '100%', padding: '0.9rem', borderRadius: '12px', border: 'none',
                            cursor: saving ? 'not-allowed' : 'pointer',
                            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                            color: '#fff', fontWeight: '700', fontSize: '0.95rem', marginTop: '0.25rem',
                        }}
                    >
                        {saving ? 'Saving...' : 'Save Personal Details'}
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
                                    padding: '1rem 1.25rem', borderRadius: '14px',
                                    background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
                                    display: 'flex', flexDirection: 'column', gap: '0.5rem',
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                        <MapPin size={14} style={{ color: '#10b981' }} />
                                        <span style={{ fontWeight: '700', color: '#fff' }}>{order.pickupLocation}</span>
                                        <ArrowRight size={14} style={{ color: 'rgba(255,255,255,0.4)' }} />
                                        <span style={{ fontWeight: '700', color: '#fff' }}>{order.deliveryLocation}</span>
                                        <span style={{
                                            fontSize: '0.7rem', fontWeight: '700', padding: '0.15rem 0.5rem', borderRadius: '6px',
                                            background: order.role === 'CARRIER' ? 'rgba(16,185,129,0.15)' : 'rgba(99,102,241,0.15)',
                                            color: order.role === 'CARRIER' ? '#6ee7b7' : '#a5b4fc',
                                        }}>
                                            {order.role}
                                        </span>
                                        <span style={{
                                            fontSize: '0.7rem', fontWeight: '700', padding: '0.15rem 0.5rem', borderRadius: '6px',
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
