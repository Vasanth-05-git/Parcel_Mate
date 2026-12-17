import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Truck, Package, LogOut, User, Menu, X } from 'lucide-react';
import { useState } from 'react';
import logo from '../assets/parcelmate_logo_transparent.png';
import GlareHover from './GlareHover';

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav style={{
            backgroundColor: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(10px)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            position: 'sticky',
            top: 0,
            zIndex: 10
        }}>
            <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '64px' }}>
                <link href="https://fonts.googleapis.com/css2?family=Goldman:wght@400;700&display=swap" rel="stylesheet"></link>
                <Link to="/" style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'white', display: 'flex', alignItems: 'center', gap: '0.8rem', fontFamily: "'Goldman', sans-serif", textDecoration: 'none' }}>
                    ParcelMate
                    <img src={logo} alt="ParcelMate Logo" style={{ height: '40px', width: 'auto' }} />
                </Link>

                {/* Desktop Menu */}
                <div style={{ alignItems: 'center', gap: '1.5rem', display: isOpen ? 'none' : 'flex' }} className="desktop-menu">
                    {user ? (
                        <>
                            <Link to="/search-routes" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-main)' }}>
                                Send Parcel
                            </Link>
                            <Link to="/my-requests" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-main)' }}>
                                My Requests
                            </Link>
                            <Link to="/post-route" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-main)' }}>
                                Carry Parcel
                            </Link>
                            <Link to="/my-routes" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-main)' }}>
                                My Routes
                            </Link>
                            <Link to="/profile" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-main)' }}>
                                <User size={16} />
                                Profile
                                {!user.profileComplete && (
                                    <span title="Complete profile & ID verification" style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }} />
                                )}
                            </Link>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span style={{ fontSize: '0.875rem', fontWeight: '500' }}>Hi, {user.name}</span>
                                <button onClick={handleLogout} className="btn btn-outline" style={{ padding: '0.4rem 0.8rem', fontSize: '0.875rem' }}>
                                    <LogOut size={16} />
                                </button>
                            </div>
                        </>
                    ) : (
                        <>
                            <GlareHover
                                as={Link}
                                to="/login"
                                className="btn btn-outline"
                                style={{
                                    border: '0.5px solid white',
                                    backgroundColor: 'transparent',
                                    color: '#fff',
                                    borderRadius: '8px',
                                    padding: '0.6rem 1.5rem',
                                    fontSize: '0.875rem',
                                    boxShadow: 'inset 4px 4px 25px rgba(255,255,255,0.1)',
                                }}
                            >
                                Login
                            </GlareHover>
                            <GlareHover
                                as={Link}
                                to="/register"
                                className="btn btn-primary"
                                style={{
                                    backgroundColor: '#223783',
                                    color: 'white',
                                    borderRadius: '8px',
                                    padding: '0.6rem 1.2rem',
                                    fontSize: '0.875rem',
                                    boxShadow: 'inset 4px 4px 10px rgba(0,0,0,0.3)',
                                    border: 'none'
                                }}
                            >
                                Get Started
                            </GlareHover>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}
