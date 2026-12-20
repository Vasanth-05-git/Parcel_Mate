import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { MapPin, Calendar, Clock, Truck, Wind, Train, Bus, Plane, Package, CheckCircle, ShieldAlert } from 'lucide-react';

const vehicleOptions = [
    { value: 'Car', icon: Truck, label: 'Car', desc: 'Sedan/SUV' },
    { value: 'Bike', icon: Wind, label: 'Bike', desc: 'Motorcycle' },
    { value: 'Train', icon: Train, label: 'Train', desc: 'Railway' },
    { value: 'Bus', icon: Bus, label: 'Bus', desc: 'Road' },
    { value: 'Flight', icon: Plane, label: 'Flight', desc: 'Air' },
];

const capacityOptions = [
    { value: 'Small (Envelopes/Keys)', label: 'Small', desc: 'Envelopes, Keys, Documents', emoji: '✉️', color: '#6366f1' },
    { value: 'Medium (Backpack/Shoebox)', label: 'Medium', desc: 'Backpack, Shoebox', emoji: '🎒', color: '#8b5cf6' },
    { value: 'Large (Suitcase/Box)', label: 'Large', desc: 'Suitcase, Large Box', emoji: '🧳', color: '#a855f7' },
];

export default function PostRoute() {
    const [formData, setFormData] = useState({
        originCity: '',
        destinationCity: '',
        travelDate: '',
        travelTime: '',
        vehicleType: 'Car',
        capacity: 'Small (Envelopes/Keys)',
    });
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [profileComplete, setProfileComplete] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        axios.get('http://localhost:8080/api/profile')
            .then(res => setProfileComplete(!!res.data.profileComplete))
            .catch(() => {});
    }, []);

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
    const setVehicle = (v) => setFormData({ ...formData, vehicleType: v });
    const setCapacity = (c) => setFormData({ ...formData, capacity: c });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!profileComplete) {
            alert('Please complete your profile and upload government ID proof before carrying parcels.');
            navigate('/profile');
            return;
        }
        setLoading(true);
        try {
            await axios.post('http://localhost:8080/api/routes', formData);
            setSuccess(true);
            setTimeout(() => navigate('/my-routes'), 1800);
        } catch (err) {
            if (err.response?.status === 403 && err.response?.data?.profileIncomplete) {
                setProfileComplete(false);
                alert('Please complete your profile and upload government ID proof first.');
                navigate('/profile');
            } else {
                alert('Failed to post route. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    };

    const selectedCapacity = capacityOptions.find(c => c.value === formData.capacity);

    return (
        <div style={{ minHeight: '100vh', padding: '2rem 1rem', background: 'transparent' }}>
            <div style={{ maxWidth: '680px', margin: '0 auto' }}>
                {/* Header */}
                <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                    <div style={{
                        display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                        background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)',
                        borderRadius: '50px', padding: '0.4rem 1rem', marginBottom: '1rem'
                    }}>
                        <Truck size={14} style={{ color: '#6ee7b7' }} />
                        <span style={{ fontSize: '0.8rem', color: '#6ee7b7', fontWeight: '600' }}>CARRY A PARCEL</span>
                    </div>
                    <h1 style={{ fontSize: '2.2rem', fontWeight: '800', color: '#fff', marginBottom: '0.5rem', lineHeight: 1.2 }}>
                        Post Your Travel Route
                    </h1>
                    <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '1rem' }}>
                        Share your journey and help others send their parcels
                    </p>
                </div>

                {!profileComplete && (
                    <div style={{
                        marginBottom: '1.5rem', padding: '1rem 1.25rem', borderRadius: '14px',
                        background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.35)',
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#fcd34d', fontSize: '0.9rem', fontWeight: '600' }}>
                            <ShieldAlert size={18} />
                            Complete your profile & upload Government ID Proof to carry parcels.
                        </div>
                        <button type="button" onClick={() => navigate('/profile')} style={{
                            padding: '0.5rem 1rem', borderRadius: '10px', border: 'none', cursor: 'pointer',
                            background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: '#fff', fontWeight: '700', fontSize: '0.85rem'
                        }}>
                            Complete Profile
                        </button>
                    </div>
                )}

                {success ? (
                    <div style={{
                        textAlign: 'center', padding: '3rem 2rem',
                        background: 'rgba(16,185,129,0.1)', borderRadius: '20px',
                        border: '1px solid rgba(16,185,129,0.3)'
                    }}>
                        <CheckCircle size={56} style={{ color: '#10b981', marginBottom: '1rem' }} />
                        <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#fff', marginBottom: '0.5rem' }}>Route Posted!</h3>
                        <p style={{ color: 'rgba(255,255,255,0.5)' }}>Redirecting to your routes...</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit}>
                        {/* Route Details */}
                        <div style={{
                            background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)',
                            border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px',
                            padding: '1.75rem', marginBottom: '1.25rem'
                        }}>
                            <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'rgba(255,255,255,0.8)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <MapPin size={16} style={{ color: '#10b981' }} /> Route Details
                            </h3>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                                {[{ name: 'originCity', label: 'From City', placeholder: 'e.g. Chennai' }, { name: 'destinationCity', label: 'To City', placeholder: 'e.g. Bangalore' }].map(f => (
                                    <div key={f.name}>
                                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: 'rgba(255,255,255,0.4)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{f.label}</label>
                                        <div style={{ position: 'relative' }}>
                                            <MapPin size={14} style={{ position: 'absolute', top: '50%', left: '0.875rem', transform: 'translateY(-50%)', color: 'rgba(16,185,129,0.6)', pointerEvents: 'none' }} />
                                            <input
                                                type="text" name={f.name} value={formData[f.name]} onChange={handleChange}
                                                placeholder={f.placeholder} required
                                                style={{
                                                    width: '100%', padding: '0.75rem 0.875rem 0.75rem 2.25rem',
                                                    background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
                                                    borderRadius: '12px', color: '#fff', fontSize: '0.9rem', outline: 'none', transition: 'all 0.2s'
                                                }}
                                                onFocus={e => { e.target.style.borderColor = 'rgba(16,185,129,0.5)'; e.target.style.background = 'rgba(16,185,129,0.05)'; }}
                                                onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.12)'; e.target.style.background = 'rgba(255,255,255,0.06)'; }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: 'rgba(255,255,255,0.4)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Date of Travel</label>
                                <div style={{ position: 'relative' }}>
                                    <Calendar size={14} style={{ position: 'absolute', top: '50%', left: '0.875rem', transform: 'translateY(-50%)', color: 'rgba(16,185,129,0.6)', pointerEvents: 'none', zIndex: 1 }} />
                                    <input
                                        type="date" name="travelDate" value={formData.travelDate} onChange={handleChange} required
                                        style={{
                                            width: '100%', padding: '0.75rem 0.875rem 0.75rem 2.25rem',
                                            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
                                            borderRadius: '12px', color: '#fff', fontSize: '0.9rem', outline: 'none', colorScheme: 'dark'
                                        }}
                                    />
                                </div>
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: 'rgba(255,255,255,0.4)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Start Time</label>
                                <div style={{ position: 'relative' }}>
                                    <Clock size={14} style={{ position: 'absolute', top: '50%', left: '0.875rem', transform: 'translateY(-50%)', color: 'rgba(16,185,129,0.6)', pointerEvents: 'none', zIndex: 1 }} />
                                    <input
                                        type="time" name="travelTime" value={formData.travelTime} onChange={handleChange} required
                                        style={{
                                            width: '100%', padding: '0.75rem 0.875rem 0.75rem 2.25rem',
                                            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
                                            borderRadius: '12px', color: '#fff', fontSize: '0.9rem', outline: 'none', colorScheme: 'dark'
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Vehicle Type */}
                        <div style={{
                            background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)',
                            border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px',
                            padding: '1.75rem', marginBottom: '1.25rem'
                        }}>
                            <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'rgba(255,255,255,0.8)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Truck size={16} style={{ color: '#10b981' }} /> Vehicle Type
                            </h3>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.75rem' }}>
                                {vehicleOptions.map(({ value, icon: Icon, label, desc }) => {
                                    const selected = formData.vehicleType === value;
                                    return (
                                        <button key={value} type="button" onClick={() => setVehicle(value)} style={{
                                            padding: '0.875rem 0.5rem', borderRadius: '12px', cursor: 'pointer',
                                            background: selected ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.04)',
                                            border: selected ? '1.5px solid rgba(16,185,129,0.5)' : '1px solid rgba(255,255,255,0.1)',
                                            color: selected ? '#6ee7b7' : 'rgba(255,255,255,0.5)',
                                            textAlign: 'center', transition: 'all 0.2s'
                                        }}>
                                            <Icon size={22} style={{ margin: '0 auto 0.4rem' }} />
                                            <div style={{ fontSize: '0.8rem', fontWeight: '700' }}>{label}</div>
                                            <div style={{ fontSize: '0.65rem', opacity: 0.6, marginTop: '0.1rem' }}>{desc}</div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Capacity */}
                        <div style={{
                            background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)',
                            border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px',
                            padding: '1.75rem', marginBottom: '1.5rem'
                        }}>
                            <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'rgba(255,255,255,0.8)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Package size={16} style={{ color: '#10b981' }} /> Available Capacity
                            </h3>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                                {capacityOptions.map(({ value, label, desc, emoji, color }) => {
                                    const selected = formData.capacity === value;
                                    return (
                                        <button key={value} type="button" onClick={() => setCapacity(value)} style={{
                                            padding: '1.25rem 0.75rem', borderRadius: '14px', cursor: 'pointer', textAlign: 'center',
                                            background: selected ? `${color}18` : 'rgba(255,255,255,0.04)',
                                            border: selected ? `1.5px solid ${color}60` : '1px solid rgba(255,255,255,0.1)',
                                            transition: 'all 0.2s', position: 'relative'
                                        }}>
                                            {selected && <div style={{ position: 'absolute', top: '8px', right: '8px', width: '8px', height: '8px', borderRadius: '50%', background: color }} />}
                                            <div style={{ fontSize: '1.75rem', marginBottom: '0.4rem' }}>{emoji}</div>
                                            <div style={{ fontSize: '0.875rem', fontWeight: '700', color: selected ? color : 'rgba(255,255,255,0.7)', marginBottom: '0.2rem' }}>{label}</div>
                                            <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.35)' }}>{desc}</div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Submit */}
                        <button type="submit" disabled={loading} style={{
                            width: '100%', padding: '1rem', borderRadius: '14px',
                            background: loading ? 'rgba(16,185,129,0.5)' : 'linear-gradient(135deg, #10b981, #059669)',
                            border: 'none', color: '#fff', fontWeight: '800', cursor: loading ? 'not-allowed' : 'pointer',
                            fontSize: '1rem', boxShadow: '0 4px 20px rgba(16,185,129,0.35)',
                            transition: 'all 0.2s'
                        }}
                            onMouseEnter={e => { if (!loading) e.currentTarget.style.transform = 'translateY(-1px)'; }}
                            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                        >
                            {loading ? 'Posting Route...' : '🚗 Post Route Now'}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}
