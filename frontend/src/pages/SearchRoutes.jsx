import { useState } from 'react';
import axios from 'axios';
import { Search, Calendar, MapPin } from 'lucide-react';
import StarRating from '../components/StarRating';
import GlareHover from '../components/GlareHover';

export default function SearchRoutes() {
    const [searchParams, setSearchParams] = useState({
        from: '',
        to: '',
        date: ''
    });
    const [results, setResults] = useState([]);
    const [searched, setSearched] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSearch = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await axios.get('http://localhost:8080/api/routes/search', {
                params: searchParams
            });
            setResults(res.data);
            setSearched(true);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handeRequest = async (routeId) => {
        // For MVP simplicity, just simple alert or call
        const desc = prompt("Describe your parcel (e.g., 'Small key box'):");
        if (!desc) return;

        try {
            await axios.post('http://localhost:8080/api/requests', {
                routeId,
                parcelDescription: desc
            });
            alert('Request sent successfully!');
        } catch (err) {
            alert('Failed to send request');
        }
    };

    return (
        <div className="container" style={{ padding: '2rem 1rem' }}>
            <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem', textAlign: 'center' }}>Find a Carrier</h2>

                <div className="card" style={{ marginBottom: '2rem' }}>
                    <form onSubmit={handleSearch} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '1rem', alignItems: 'end' }}>
                        <div>
                            <label className="input-label">From</label>
                            <div style={{ position: 'relative' }}>
                                <MapPin size={18} style={{ position: 'absolute', top: '10px', left: '10px', color: 'var(--text-muted)' }} />
                                <input
                                    type="text"
                                    className="form-input"
                                    style={{ paddingLeft: '2.5rem' }}
                                    placeholder="City"
                                    value={searchParams.from}
                                    onChange={(e) => setSearchParams({ ...searchParams, from: e.target.value })}
                                    required
                                />
                            </div>
                        </div>
                        <div>
                            <label className="input-label">To</label>
                            <div style={{ position: 'relative' }}>
                                <MapPin size={18} style={{ position: 'absolute', top: '10px', left: '10px', color: 'var(--text-muted)' }} />
                                <input
                                    type="text"
                                    className="form-input"
                                    style={{ paddingLeft: '2.5rem' }}
                                    placeholder="City"
                                    value={searchParams.to}
                                    onChange={(e) => setSearchParams({ ...searchParams, to: e.target.value })}
                                    required
                                />
                            </div>
                        </div>
                        <div>
                            <label className="input-label">Date</label>
                            <div style={{ position: 'relative' }}>
                                <Calendar size={18} style={{ position: 'absolute', top: '10px', left: '10px', color: 'var(--text-muted)' }} />
                                <input
                                    type="date"
                                    className="form-input"
                                    style={{ paddingLeft: '2.5rem' }}
                                    value={searchParams.date}
                                    onChange={(e) => setSearchParams({ ...searchParams, date: e.target.value })}
                                />
                            </div>
                        </div>
                        <GlareHover
                            as="button"
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading}
                        >
                            <Search size={18} style={{ marginRight: '0.5rem' }} /> Search
                        </GlareHover>
                    </form>
                </div>

                {searched && (
                    <div>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>Available Routes ({results.length})</h3>
                        {results.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>No routes found matching your criteria.</p>
                        ) : (
                            <div style={{ display: 'grid', gap: '1rem' }}>
                                {results.map(route => (
                                    <div key={route.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                <h4 style={{ fontWeight: '600', fontSize: '1.1rem', margin: 0 }}>{route.travellerName}</h4>
                                                {route.travellerRating > 0 && <StarRating rating={route.travellerRating} size={14} />}
                                            </div>
                                            <p style={{ color: 'var(--text-muted)', marginBottom: '0.25rem' }}>{route.vehicleType} • {route.capacity} Space</p>
                                            <p style={{ fontSize: '0.875rem' }}>Traveling on {new Date(route.travelDate).toLocaleDateString()}</p>
                                        </div>
                                        <GlareHover
                                            as="button"
                                            onClick={() => handeRequest(route.id)}
                                            className="btn btn-primary"
                                            style={{ padding: '0.5rem 1rem' }}
                                        >
                                            Request
                                        </GlareHover>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
