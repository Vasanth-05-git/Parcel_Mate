import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const res = await login(email, password);
        if (res.success) {
            navigate('/');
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
            padding: '1rem'
        }}>
            <div style={{
                display: 'flex',
                flexDirection: 'row',
                width: '100%',
                maxWidth: '750px',
                minHeight: '500px',
                backgroundColor: 'transparent',
                borderRadius: '16px',
                overflow: 'hidden',
                border: '1px solid rgba(255, 255, 255, 0.55)',
                backdropFilter: 'blur(10px)',
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
                flexWrap: 'wrap' // Allows wrapping on small screens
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
                }}>
                    <h1 style={{ fontSize: '2.5rem', fontWeight: '550', margin: '0' }}>Login</h1>
                    <link href="https://fonts.googleapis.com/css2?family=Goldman:wght@400;700&display=swap" rel="stylesheet"></link>
                    <div style={{ marginTop: '2rem', marginBottom: 'auto' }}>
                        <p style={{ fontSize: '1.3rem', margin: 0, fontWeight: '100', fontFamily: "'Goldman', sans-serif" }}>Welcome Back to...</p>
                        <h2 style={{ fontSize: '2.3rem', margin: 0, fontWeight: '500', letterSpacing: '0.5px', fontFamily: "'Goldman', sans-serif" }}>ParcelMate</h2>
                    </div>
                </div>

                {/* Right Side */}
                <div style={{
                    flex: '1',
                    minWidth: '300px',
                    padding: '3rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    borderLeft: '1px solid rgba(255, 255, 255, 0.1)'
                }}>
                    {error && <div style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '0.75rem', borderRadius: '0.375rem', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
                        <div style={{ marginBottom: '1.2rem' }}>
                            <label style={{ display: 'block', fontSize: '0.9rem', marginBottom: '0.5rem', color: '#fff' }}>Enter Email</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                style={{
                                    width: '100%',
                                    padding: '0.8rem',
                                    border: '1px solid rgba(255, 255, 255, 0.2)',
                                    backgroundColor: 'rgba(255, 255, 255, 0.15)',
                                    color: '#fff',
                                    borderRadius: '4px',
                                    fontSize: '1rem',
                                    outline: 'none',
                                    boxSizing: 'border-box'
                                }}
                            />
                        </div>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', fontSize: '0.9rem', marginBottom: '0.5rem', color: '#fff' }}>Password</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                style={{
                                    width: '100%',
                                    padding: '0.8rem',
                                    border: '1px solid rgba(255, 255, 255, 0.2)',
                                    backgroundColor: 'rgba(255, 255, 255, 0.15)',
                                    color: '#fff',
                                    borderRadius: '4px',
                                    fontSize: '1rem',
                                    outline: 'none',
                                    boxSizing: 'border-box'
                                }}
                            />
                        </div>
                        <button type="submit" style={{
                            width: '100%',
                            backgroundColor: '#223783',
                            color: '#ffffff',
                            fontWeight: '500',
                            padding: '0.9rem',
                            borderRadius: '4px',
                            boxShadow: 'inset 4px 4px 10px rgba(0,0,0,0.3)',
                            border: 'none',
                            fontSize: '1rem',
                            cursor: 'pointer',
                            marginTop: '0.5rem',
                            transition: 'background-color 0.2s'
                        }}>Login</button>
                    </form>

                    <div style={{ marginTop: '2.5rem', fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.7)' }}>
                        New to ParcelMate? <Link to="/register" style={{ color: '#4facfe', textDecoration: 'none' }}>Create an account</Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
