import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Search, Calendar, MapPin, Package, Star, ArrowRight, Truck, Wind, Train, Bus, Plane, X, ShieldAlert } from 'lucide-react';
import StarRating from '../components/StarRating';

const vehicleIcons = {
    Car: Truck,
    Bike: Wind,
    Train: Train,
    Bus: Bus,
    Flight: Plane,
};

const capacityColors = {
    'Small (Envelopes/Keys)': '#6366f1',
    'Medium (Backpack/Shoebox)': '#8b5cf6',
    'Large (Suitcase/Box)': '#a855f7',
    'Small': '#6366f1',
    'Medium': '#8b5cf6',
    'Large': '#a855f7',
};

// Modal for sending a parcel request
function RequestModal({ route, onClose, onSubmit }) {
    const [desc, setDesc] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!desc.trim()) return;
        setLoading(true);
        await onSubmit(route.id, desc);
        setLoading(false);
    };

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
            <div style={{
                background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
                border: '1px solid rgba(99,102,241,0.3)',
                borderRadius: '20px', padding: '2rem', width: '100%', maxWidth: '480px',
                boxShadow: '0 25px 60px rgba(0,0,0,0.5)'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                    <div>
                        <h3 style={{ fontSize: '1.3rem', fontWeight: '700', color: '#fff', marginBottom: '0.25rem' }}>
                            Send with {route.travellerName}
                        </h3>
                        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.875rem' }}>
                            {route.originCity} → {route.destinationCity}
                        </p>
                    </div>
                    <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '8px', padding: '0.4rem', cursor: 'pointer', color: '#fff' }}>
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: 'rgba(255,255,255,0.7)', marginBottom: '0.5rem' }}>
                        📦 Describe your parcel
                    </label>
                    <textarea
                        value={desc}
                        onChange={e => setDesc(e.target.value)}
                        placeholder="e.g. Small gift box, wrapped securely. Fragile items inside."
                        required
                        rows={3}
                        style={{
                            width: '100%', padding: '0.875rem', borderRadius: '12px',
                            background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)',
                            color: '#fff', fontSize: '0.9rem', resize: 'vertical', outline: 'none',
                            fontFamily: 'inherit', marginBottom: '1.5rem',
                            transition: 'border-color 0.2s'
                        }}
                        onFocus={e => e.target.style.borderColor = 'rgba(99,102,241,0.6)'}
                        onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.15)'}
                    />
                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                        <button type="button" onClick={onClose} style={{
                            flex: 1, padding: '0.875rem', borderRadius: '12px',
                            background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)',
                            color: 'rgba(255,255,255,0.7)', fontWeight: '600', cursor: 'pointer', fontSize: '0.9rem'
                        }}>
                            Cancel
                        </button>
                        <button type="submit" disabled={loading || !desc.trim()} style={{
                            flex: 2, padding: '0.875rem', borderRadius: '12px',
                            background: loading ? 'rgba(99,102,241,0.5)' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                            border: 'none', color: '#fff', fontWeight: '700', cursor: loading ? 'not-allowed' : 'pointer',
                            fontSize: '0.9rem', transition: 'all 0.2s'
                        }}>
                            {loading ? 'Sending...' : '🚀 Send Request'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function SearchRoutes() {
    const [searchParams, setSearchParams] = useState({ from: '', to: '', date: '' });
    const [results, setResults] = useState([]);
    const [searched, setSearched] = useState(false);
    const [loading, setLoading] = useState(false);
    const [selectedRoute, setSelectedRoute] = useState(null);
    const [toast, setToast] = useState(null);
    const [profileComplete, setProfileComplete] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        axios.get('http://localhost:8080/api/profile')
            .then(res => setProfileComplete(!!res.data.profileComplete))
            .catch(() => {});
    }, []);

    const showToast = (msg, type = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3500);
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await axios.get('http://localhost:8080/api/routes/search', { params: searchParams });
            setResults(res.data);
            setSearched(true);
        } catch (error) {
            showToast('Failed to search routes', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleRequest = async (routeId, desc) => {
        try {
            await axios.post('http://localhost:8080/api/requests', { routeId, parcelDescription: desc });
            setSelectedRoute(null);
            showToast('Request sent successfully! 🎉');
        } catch (err) {
            if (err.response?.status === 403 && err.response?.data?.profileIncomplete) {
                setSelectedRoute(null);
                setProfileComplete(false);
                showToast('Please complete your profile and upload government ID proof first.', 'error');
            } else {
                showToast('Failed to send request', 'error');
            }
        }
    };

    return (
        <div style={{ minHeight: '100vh', padding: '2rem 1rem', background: 'transparent' }}>
            {/* Toast */}
            {toast && (
                <div style={{
                    position: 'fixed', top: '5rem', right: '1.5rem', zIndex: 2000,
                    background: toast.type === 'error' ? 'linear-gradient(135deg,#ef4444,#dc2626)' : 'linear-gradient(135deg,#10b981,#059669)',
                    color: '#fff', padding: '0.875rem 1.25rem', borderRadius: '12px',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.3)', fontSize: '0.9rem', fontWeight: '600',
                    animation: 'fadeInDown 0.3s ease'
                }}>
                    {toast.msg}
                </div>
            )}

            <div style={{ maxWidth: '860px', margin: '0 auto' }}>
                {/* Header */}
                <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                    <div style={{
                        display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                        background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)',
                        borderRadius: '50px', padding: '0.4rem 1rem', marginBottom: '1rem'
                    }}>
                        <Package size={14} style={{ color: '#a5b4fc' }} />
                        <span style={{ fontSize: '0.8rem', color: '#a5b4fc', fontWeight: '600' }}>SEND A PARCEL</span>
                    </div>
                    <h1 style={{ fontSize: '2.2rem', fontWeight: '800', color: '#fff', marginBottom: '0.5rem', lineHeight: 1.2 }}>
                        Find the Perfect Carrier
                    </h1>
                    <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '1rem' }}>
                        Search available travellers to carry your parcel safely
                    </p>
                </div>

                {/* Search Card */}
                {!profileComplete && (
                    <div style={{
                        marginBottom: '1.5rem', padding: '1rem 1.25rem', borderRadius: '14px',
                        background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.35)',
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#fcd34d', fontSize: '0.9rem', fontWeight: '600' }}>
                            <ShieldAlert size={18} />
                            Complete your profile & upload Government ID Proof to send parcels.
                        </div>
                        <button onClick={() => navigate('/profile')} style={{
                            padding: '0.5rem 1rem', borderRadius: '10px', border: 'none', cursor: 'pointer',
                            background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: '#fff', fontWeight: '700', fontSize: '0.85rem'
                        }}>
                            Complete Profile
                        </button>
                    </div>
                )}

                <div style={{
                    background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px',
                    padding: '1.75rem', marginBottom: '2rem',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.3)'
                }}>
                    <form onSubmit={handleSearch}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '1rem', alignItems: 'end' }}>
                            {[
                                { label: 'From', key: 'from', placeholder: 'Origin city' },
                                { label: 'To', key: 'to', placeholder: 'Destination city' },
                            ].map(({ label, key, placeholder }) => (
                                <div key={key}>
                                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: 'rgba(255,255,255,0.5)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</label>
                                    <div style={{ position: 'relative' }}>
                                        <MapPin size={15} style={{ position: 'absolute', top: '50%', left: '0.875rem', transform: 'translateY(-50%)', color: 'rgba(165,180,252,0.7)', pointerEvents: 'none' }} />
                                        <input
                                            type="text"
                                            placeholder={placeholder}
                                            value={searchParams[key]}
                                            onChange={e => setSearchParams({ ...searchParams, [key]: e.target.value })}
                                            required
                                            style={{
                                                width: '100%', padding: '0.75rem 0.875rem 0.75rem 2.25rem',
                                                background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
                                                borderRadius: '12px', color: '#fff', fontSize: '0.9rem', outline: 'none',
                                                transition: 'all 0.2s'
                                            }}
                                            onFocus={e => { e.target.style.borderColor = 'rgba(99,102,241,0.6)'; e.target.style.background = 'rgba(99,102,241,0.08)'; }}
                                            onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.12)'; e.target.style.background = 'rgba(255,255,255,0.06)'; }}
                                        />
                                    </div>
                                </div>
                            ))}
                            <div>
                                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: 'rgba(255,255,255,0.5)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Date</label>
                                <div style={{ position: 'relative' }}>
                                    <Calendar size={15} style={{ position: 'absolute', top: '50%', left: '0.875rem', transform: 'translateY(-50%)', color: 'rgba(165,180,252,0.7)', pointerEvents: 'none', zIndex: 1 }} />
                                    <input
                                        type="date"
                                        value={searchParams.date}
                                        onChange={e => setSearchParams({ ...searchParams, date: e.target.value })}
                                        style={{
                                            width: '100%', padding: '0.75rem 0.875rem 0.75rem 2.25rem',
                                            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
                                            borderRadius: '12px', color: '#fff', fontSize: '0.9rem', outline: 'none',
                                            colorScheme: 'dark'
                                        }}
                                    />
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                style={{
                                    padding: '0.75rem 1.5rem', borderRadius: '12px',
                                    background: loading ? 'rgba(99,102,241,0.5)' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                    border: 'none', color: '#fff', fontWeight: '700', cursor: loading ? 'not-allowed' : 'pointer',
                                    fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem',
                                    whiteSpace: 'nowrap', boxShadow: '0 4px 15px rgba(99,102,241,0.3)',
                                    transition: 'all 0.2s'
                                }}
                            >
                                <Search size={16} /> {loading ? 'Searching...' : 'Search'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Results */}
                {searched && (
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#fff' }}>
                                {results.length > 0 ? `${results.length} carrier${results.length !== 1 ? 's' : ''} found` : 'No carriers found'}
                            </h2>
                            {results.length > 0 && (
                                <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)' }}>
                                    {searchParams.from} → {searchParams.to}
                                </span>
                            )}
                        </div>

                        {results.length === 0 ? (
                            <div style={{
                                textAlign: 'center', padding: '4rem 2rem',
                                background: 'rgba(255,255,255,0.02)', borderRadius: '20px',
                                border: '1px dashed rgba(255,255,255,0.1)'
                            }}>
                                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📭</div>
                                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '1rem' }}>No routes found for your search.</p>
                                <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.875rem', marginTop: '0.5rem' }}>Try different cities or a different date.</p>
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gap: '1rem' }}>
                                {results.map(route => {
                                    const VehicleIcon = vehicleIcons[route.vehicleType] || Truck;
                                    const capacityColor = capacityColors[route.capacity] || '#6366f1';
                                    return (
                                        <div key={route.id} style={{
                                            background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)',
                                            border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '1.25rem',
                                            transition: 'all 0.3s', cursor: 'default'
                                        }}
                                            onMouseEnter={e => { e.currentTarget.style.border = '1px solid rgba(99,102,241,0.3)'; e.currentTarget.style.background = 'rgba(99,102,241,0.05)'; }}
                                            onMouseLeave={e => { e.currentTarget.style.border = '1px solid rgba(255,255,255,0.08)'; e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
                                        >
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                                    {/* Avatar */}
                                                    <div style={{
                                                        width: '48px', height: '48px', borderRadius: '50%',
                                                        background: `linear-gradient(135deg, ${capacityColor}, #ec4899)`,
                                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        fontSize: '1.2rem', fontWeight: '800', color: '#fff', flexShrink: 0
                                                    }}>
                                                        {(route.travellerName || 'U')[0].toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                                            <span style={{ fontWeight: '700', color: '#fff', fontSize: '1rem' }}>{route.travellerName}</span>
                                                            {route.travellerRating > 0 && (
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                                                    <Star size={12} style={{ color: '#f59e0b', fill: '#f59e0b' }} />
                                                                    <span style={{ fontSize: '0.8rem', color: '#f59e0b', fontWeight: '600' }}>{route.travellerRating.toFixed(1)}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                                                <VehicleIcon size={13} style={{ color: 'rgba(165,180,252,0.8)' }} />
                                                                <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)' }}>{route.vehicleType}</span>
                                                            </div>
                                                            <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.3)' }}>•</span>
                                                            <span style={{
                                                                fontSize: '0.75rem', fontWeight: '600', color: capacityColor,
                                                                background: `${capacityColor}20`, padding: '0.15rem 0.5rem', borderRadius: '6px'
                                                            }}>
                                                                {route.capacity}
                                                            </span>
                                                            <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.3)' }}>•</span>
                                                            <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)' }}>
                                                                {new Date(route.travelDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Route visual */}
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, justifyContent: 'center', maxWidth: '220px' }}>
                                                    <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#fff' }}>{route.originCity}</span>
                                                    <div style={{ flex: 1, height: '2px', background: 'linear-gradient(90deg, #6366f1, #8b5cf6)', borderRadius: '2px', position: 'relative', minWidth: '40px' }}>
                                                        <ArrowRight size={14} style={{ position: 'absolute', right: -7, top: -6, color: '#8b5cf6' }} />
                                                    </div>
                                                    <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#fff' }}>{route.destinationCity}</span>
                                                </div>

                                                <button
                                                    onClick={() => {
                                                        if (!profileComplete) {
                                                            showToast('Complete your profile and upload Govt ID proof first.', 'error');
                                                            return;
                                                        }
                                                        setSelectedRoute(route);
                                                    }}
                                                    style={{
                                                        padding: '0.65rem 1.25rem', borderRadius: '10px',
                                                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                                        border: 'none', color: '#fff', fontWeight: '700', cursor: 'pointer',
                                                        fontSize: '0.875rem', transition: 'all 0.2s',
                                                        boxShadow: '0 4px 12px rgba(99,102,241,0.3)',
                                                        whiteSpace: 'nowrap'
                                                    }}
                                                    onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                                                    onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                                                >
                                                    Send Parcel →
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

            {selectedRoute && (
                <RequestModal
                    route={selectedRoute}
                    onClose={() => setSelectedRoute(null)}
                    onSubmit={handleRequest}
                />
            )}
        </div>
    );
}
