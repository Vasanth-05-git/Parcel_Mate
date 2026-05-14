import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import GlareHover from '../components/GlareHover';

export default function PostRoute() {
    const [formData, setFormData] = useState({
        originCity: '',
        destinationCity: '',
        travelDate: '',
        vehicleType: 'Car',
        capacity: 'Medium'
    });
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await axios.post('http://localhost:8080/api/routes', formData);
            navigate('/my-routes');
        } catch (error) {
            alert('Failed to post route');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container" style={{ padding: '2rem 1rem' }}>
            <div className="card" style={{ maxWidth: '600px', margin: '0 auto' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem' }}>Post a Travel Route</h2>
                <form onSubmit={handleSubmit}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="input-group">
                            <label className="input-label">From City</label>
                            <input
                                type="text"
                                name="originCity"
                                className="form-input"
                                value={formData.originCity}
                                onChange={handleChange}
                                required
                                placeholder="e.g. Chennai"
                            />
                        </div>
                        <div className="input-group">
                            <label className="input-label">To City</label>
                            <input
                                type="text"
                                name="destinationCity"
                                className="form-input"
                                value={formData.destinationCity}
                                onChange={handleChange}
                                required
                                placeholder="e.g. Bangalore"
                            />
                        </div>
                    </div>

                    <div className="input-group">
                        <label className="input-label">Date of Travel</label>
                        <input
                            type="date"
                            name="travelDate"
                            className="form-input"
                            value={formData.travelDate}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="input-group">
                            <label className="input-label">Vehicle Type</label>
                            <select
                                name="vehicleType"
                                className="form-input"
                                value={formData.vehicleType}
                                onChange={handleChange}
                            >
                                <option>Car</option>
                                <option>Bike</option>
                                <option>Train</option>
                                <option>Bus</option>
                                <option>Flight</option>
                            </select>
                        </div>
                        <div className="input-group">
                            <label className="input-label">Available Capacity</label>
                            <select
                                name="capacity"
                                className="form-input"
                                value={formData.capacity}
                                onChange={handleChange}
                            >
                                <option>Small (Envelopes/Keys)</option>
                                <option>Medium (Backpack/Shoebox)</option>
                                <option>Large (Suitcase/Box)</option>
                            </select>
                        </div>
                    </div>

                    <GlareHover
                        as="button"
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: '100%' }}
                        disabled={loading}
                    >
                        {loading ? 'Posting...' : 'Post Route'}
                    </GlareHover>
                </form>
            </div>
        </div>
    );
}
