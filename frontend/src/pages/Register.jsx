import { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { CheckCircle, ShieldCheck } from 'lucide-react';

export default function Register() {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: ''
    });
    const [emailOtp, setEmailOtp] = useState('');
    const [phoneOtp, setPhoneOtp] = useState('');
    const [otpsSent, setOtpsSent] = useState(false);
    const [otpsVerified, setOtpsVerified] = useState(false);
    const [sendingOtps, setSendingOtps] = useState(false);
    const [verifyingOtps, setVerifyingOtps] = useState(false);
    const [devOtpHint, setDevOtpHint] = useState(null);
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
        if (name === 'email' || name === 'phone') {
            setOtpsSent(false);
            setOtpsVerified(false);
            setEmailOtp('');
            setPhoneOtp('');
            setDevOtpHint(null);
        }
    };

    const handleSendOtps = async () => {
        setError('');
        setInfo('');
        if (!formData.email.trim() || !formData.phone.trim()) {
            return setError('Please enter both your email address and mobile number first.');
        }
        setSendingOtps(true);
        try {
            const res = await axios.post('http://localhost:8080/api/auth/send-registration-otps', {
                email: formData.email.trim(),
                phone: formData.phone.trim(),
            });
            setOtpsSent(true);
            setOtpsVerified(false);
            setInfo(res.data.message || 'Separate OTPs sent to your email and phone.');
            if (res.data.devEmailOtp || res.data.devPhoneOtp) {
                setDevOtpHint({ email: res.data.devEmailOtp, phone: res.data.devPhoneOtp });
            }
        } catch (err) {
            setError(err.response?.data?.message || err.response?.data || 'Failed to send OTPs.');
        } finally {
            setSendingOtps(false);
        }
    };

    const handleVerifyOtps = async () => {
        setError('');
        setInfo('');
        if (!emailOtp.trim() || !phoneOtp.trim()) {
            return setError('Please enter both the Email OTP and Phone OTP.');
        }
        setVerifyingOtps(true);
        try {
            const res = await axios.post('http://localhost:8080/api/auth/verify-registration-otps', {
                email: formData.email.trim(),
                phone: formData.phone.trim(),
                emailOtp: emailOtp.trim(),
                phoneOtp: phoneOtp.trim(),
            });
            setOtpsVerified(true);
            setInfo(res.data.message || 'Email and phone verified!');
        } catch (err) {
            setOtpsVerified(false);
            setError(err.response?.data?.message || err.response?.data || 'OTP verification failed.');
        } finally {
            setVerifyingOtps(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            return setError('Passwords do not match');
        }
        if (!otpsVerified) {
            return setError('Please verify both your email address and phone number with OTPs before registering.');
        }

        const res = await register(formData.name, formData.email, formData.password, formData.phone);
        if (res.success) {
            navigate('/login');
        } else {
            setError(res.message);
        }
    };

    const inputStyle = {
        width: '100%',
        padding: '0.7rem',
        border: '1px solid rgba(255, 255, 255, 0.2)',
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        color: '#fff',
        borderRadius: '4px',
        fontSize: '0.95rem',
        outline: 'none',
        boxSizing: 'border-box'
    };

    return (
        <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: 'calc(100vh - 64px)',
            padding: '2rem'
        }}>
            <div style={{
                display: 'flex',
                flexDirection: 'row',
                width: '100%',
                maxWidth: '880px',
                minHeight: '540px',
                backgroundColor: 'transparent',
                borderRadius: '16px',
                overflow: 'hidden',
                border: '1px solid rgba(255, 255, 255, 0.4)',
                backdropFilter: 'blur(10px)',
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
                flexWrap: 'wrap'
            }}>
                {/* Left Side */}
                <div style={{
                    flex: '1',
                    minWidth: '280px',
                    backgroundColor: '#1c2c69ff',
                    color: '#ffffff',
                    padding: '3rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-start'
                }}>
                    <h1 style={{ fontSize: '3rem', fontWeight: '550', margin: '0 0 2rem 0' }}>Register</h1>
                    <link href="https://fonts.googleapis.com/css2?family=Goldman:wght@400;700&display=swap" rel="stylesheet"></link>
                    <div style={{ marginTop: '10px', marginBottom: 'auto' }}>
                        <p style={{ fontSize: '1.3rem', margin: 0, fontFamily: "'Goldman', sans-serif" }}>Welcome to...</p>
                        <h2 style={{ fontSize: '2.3rem', margin: 0, fontWeight: '500', letterSpacing: '0.5px', fontFamily: "'Goldman', sans-serif" }}>ParcelMate</h2>
                    </div>
                </div>

                {/* Right Side */}
                <div style={{
                    flex: '1.3',
                    minWidth: '300px',
                    padding: '2rem 2.5rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    borderLeft: '1px solid rgba(255, 255, 255, 0.1)'
                }}>
                    {error && <div style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '0.75rem', borderRadius: '0.375rem', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}
                    {info && <div style={{ backgroundColor: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.4)', color: '#6ee7b7', padding: '0.75rem', borderRadius: '0.375rem', marginBottom: '1rem', fontSize: '0.85rem' }}>{info}</div>}

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
                        <div style={{ marginBottom: '0.9rem' }}>
                            <label style={{ display: 'block', fontSize: '0.9rem', marginBottom: '0.35rem', color: '#fff' }}>Enter Full Name</label>
                            <input type="text" name="name" value={formData.name} onChange={handleChange} required style={inputStyle} />
                        </div>

                        <div style={{ marginBottom: '0.9rem' }}>
                            <label style={{ display: 'block', fontSize: '0.9rem', marginBottom: '0.35rem', color: '#fff' }}>Enter Email Address</label>
                            <input type="email" name="email" value={formData.email} onChange={handleChange} required style={inputStyle} />
                        </div>

                        <div style={{ marginBottom: '0.9rem' }}>
                            <label style={{ display: 'block', fontSize: '0.9rem', marginBottom: '0.35rem', color: '#fff' }}>Enter Mobile Number</label>
                            <input type="tel" name="phone" value={formData.phone} onChange={handleChange} required style={inputStyle} />
                        </div>

                        {/* Email & Phone OTP Verification Section */}
                        <div style={{
                            marginBottom: '1rem',
                            padding: '0.9rem',
                            borderRadius: '8px',
                            background: 'rgba(255,255,255,0.06)',
                            border: otpsVerified ? '1px solid rgba(16,185,129,0.5)' : '1px solid rgba(255,255,255,0.18)',
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: otpsSent ? '0.75rem' : '0', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '0.85rem', fontWeight: '600', color: otpsVerified ? '#6ee7b7' : '#fff', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                    {otpsVerified ? <><CheckCircle size={15} /> Email & Phone Verified</> : <><ShieldCheck size={15} /> Verify Email & Phone via OTP</>}
                                </span>
                                {!otpsVerified && (
                                    <button
                                        type="button"
                                        onClick={handleSendOtps}
                                        disabled={sendingOtps}
                                        style={{
                                            padding: '0.45rem 0.85rem',
                                            borderRadius: '6px',
                                            border: 'none',
                                            backgroundColor: '#2563eb',
                                            color: '#fff',
                                            fontSize: '0.8rem',
                                            fontWeight: '600',
                                            cursor: sendingOtps ? 'not-allowed' : 'pointer'
                                        }}
                                    >
                                        {sendingOtps ? 'Sending...' : otpsSent ? 'Resend OTPs' : 'Send OTPs'}
                                    </button>
                                )}
                            </div>

                            {otpsSent && !otpsVerified && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                                    {devOtpHint && (
                                        <div style={{ fontSize: '0.75rem', color: '#fcd34d', background: 'rgba(245,158,11,0.15)', padding: '0.45rem 0.65rem', borderRadius: '6px' }}>
                                            Dev OTPs — Email: <strong>{devOtpHint.email}</strong> | Phone: <strong>{devOtpHint.phone}</strong>
                                        </div>
                                    )}
                                    <input
                                        type="text"
                                        maxLength={6}
                                        placeholder="Enter 6-digit Email OTP"
                                        value={emailOtp}
                                        onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, ''))}
                                        style={inputStyle}
                                    />
                                    <input
                                        type="text"
                                        maxLength={6}
                                        placeholder="Enter 6-digit Phone OTP"
                                        value={phoneOtp}
                                        onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, ''))}
                                        style={inputStyle}
                                    />
                                    <button
                                        type="button"
                                        onClick={handleVerifyOtps}
                                        disabled={verifyingOtps}
                                        style={{
                                            padding: '0.6rem',
                                            borderRadius: '6px',
                                            border: 'none',
                                            backgroundColor: '#10b981',
                                            color: '#fff',
                                            fontWeight: '600',
                                            fontSize: '0.85rem',
                                            cursor: verifyingOtps ? 'not-allowed' : 'pointer'
                                        }}
                                    >
                                        {verifyingOtps ? 'Verifying...' : 'Verify Both OTPs'}
                                    </button>
                                </div>
                            )}
                        </div>

                        <div style={{ marginBottom: '0.9rem' }}>
                            <label style={{ display: 'block', fontSize: '0.9rem', marginBottom: '0.35rem', color: '#fff' }}>New Password</label>
                            <input type="password" name="password" value={formData.password} onChange={handleChange} required style={inputStyle} />
                        </div>

                        <div style={{ marginBottom: '1.1rem' }}>
                            <label style={{ display: 'block', fontSize: '0.9rem', marginBottom: '0.35rem', color: '#fff' }}>Confirm Password</label>
                            <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} required style={inputStyle} />
                        </div>

                        <button
                            type="submit"
                            disabled={!otpsVerified}
                            style={{
                                width: '100%',
                                backgroundColor: otpsVerified ? '#1c2c69ff' : 'rgba(28, 44, 105, 0.45)',
                                boxShadow: 'inset 4px 4px 10px rgba(0,0,0,0.3)',
                                color: otpsVerified ? '#ffffff' : 'rgba(255,255,255,0.55)',
                                fontWeight: '500',
                                padding: '0.9rem',
                                borderRadius: '4px',
                                border: 'none',
                                fontSize: '1rem',
                                cursor: otpsVerified ? 'pointer' : 'not-allowed',
                                marginTop: '0.25rem',
                                transition: 'background-color 0.2s'
                            }}
                        >
                            {otpsVerified ? 'Register' : 'Verify Email & Phone to Register'}
                        </button>
                    </form>

                    <div style={{ marginTop: '1.25rem', fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.7)', textAlign: 'center' }}>
                        Already have an account? <Link to="/login" style={{ color: '#4facfe', textDecoration: 'none' }}>Login</Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
