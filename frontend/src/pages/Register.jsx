import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

export default function Register() {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: ''
    });
    const [error, setError] = useState('');
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            return setError('Passwords do not match');
        }

        const res = await register(formData.name, formData.email, formData.password, formData.phone);
        if (res.success) {
            navigate('/login');
        } else {
            setError(res.message);
        }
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
                maxWidth: '850px',
                minHeight: '520px',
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
                    minWidth: '300px',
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
                    flex: '1.2',
                    minWidth: '300px',
                    padding: '2rem 3rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    borderLeft: '1px solid rgba(255, 255, 255, 0.1)'
                }}>
                    {error && <div style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '0.75rem', borderRadius: '0.375rem', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', fontSize: '0.9rem', marginBottom: '0.4rem', color: '#fff' }}>Enter Full Name</label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                required
                                style={{
                                    width: '100%',
                                    padding: '0.7rem',
                                    border: '1px solid rgba(255, 255, 255, 0.2)',
                                    backgroundColor: 'rgba(255, 255, 255, 0.15)',
                                    color: '#fff',
                                    borderRadius: '4px',
                                    fontSize: '0.95rem',
                                    outline: 'none',
                                    boxSizing: 'border-box'
                                }}
                            />
                        </div>

                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', fontSize: '0.9rem', marginBottom: '0.4rem', color: '#fff' }}>Enter Email Address</label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                required
                                style={{
                                    width: '100%',
                                    padding: '0.7rem',
                                    border: '1px solid rgba(255, 255, 255, 0.2)',
                                    backgroundColor: 'rgba(255, 255, 255, 0.15)',
                                    color: '#fff',
                                    borderRadius: '4px',
                                    fontSize: '0.95rem',
                                    outline: 'none',
                                    boxSizing: 'border-box'
                                }}
                            />
                        </div>

                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', fontSize: '0.9rem', marginBottom: '0.4rem', color: '#fff' }}>Enter mobile number</label>
                            <input
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                required
                                style={{
                                    width: '100%',
                                    padding: '0.7rem',
                                    border: '1px solid rgba(255, 255, 255, 0.2)',
                                    backgroundColor: 'rgba(255, 255, 255, 0.15)',
                                    color: '#fff',
                                    borderRadius: '4px',
                                    fontSize: '0.95rem',
                                    outline: 'none',
                                    boxSizing: 'border-box'
                                }}
                            />
                        </div>

                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', fontSize: '0.9rem', marginBottom: '0.4rem', color: '#fff' }}>New Password</label>
                            <input
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                required
                                style={{
                                    width: '100%',
                                    padding: '0.7rem',
                                    border: '1px solid rgba(255, 255, 255, 0.2)',
                                    backgroundColor: 'rgba(255, 255, 255, 0.15)',
                                    color: '#fff',
                                    borderRadius: '4px',
                                    fontSize: '0.95rem',
                                    outline: 'none',
                                    boxSizing: 'border-box'
                                }}
                            />
                        </div>

                        <div style={{ marginBottom: '1.2rem' }}>
                            <label style={{ display: 'block', fontSize: '0.9rem', marginBottom: '0.4rem', color: '#fff' }}>Confirm Password</label>
                            <input
                                type="password"
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                required
                                style={{
                                    width: '100%',
                                    padding: '0.7rem',
                                    border: '1px solid rgba(255, 255, 255, 0.17)',
                                    backgroundColor: 'rgba(255, 255, 255, 0.15)',
                                    color: '#fff',
                                    borderRadius: '4px',
                                    fontSize: '0.95rem',
                                    outline: 'none',
                                    boxSizing: 'border-box'
                                }}
                            />
                        </div>

                        <button type="submit" style={{
                            width: '100%',
                            backgroundColor: '#1c2c69ff',
                            boxShadow: 'inset 4px 4px 10px rgba(0,0,0,0.3)',
                            color: '#ffffff',
                            fontWeight: '500',
                            padding: '0.9rem',
                            borderRadius: '4px',
                            border: 'none',
                            fontSize: '1rem',
                            cursor: 'pointer',
                            marginTop: '0.5rem',
                            transition: 'background-color 0.2s'
                        }}>Register</button>
                    </form>

                    <div style={{ marginTop: '1.5rem', fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.7)', textAlign: 'center' }}>
                        Already have an account? <Link to="/login" style={{ color: '#4facfe', textDecoration: 'none' }}>Login</Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
