import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import PostRoute from './pages/PostRoute';
import MyRoutes from './pages/MyRoutes';
import MyRequests from './pages/MyRequests';
import SearchRoutes from './pages/SearchRoutes';
import Profile from './pages/Profile';

import GlareHover from './components/GlareHover';
import { Link } from 'react-router-dom';
import seamlessShippingImg from './assets/Seamless Parcel Shipping.png';
import GlobalCarrierNetwork from './assets/Global Carrier Network.png';
import scureVerified from './assets/Secure&Verified.png';
import RealTimeTracking from './assets/Real-Time Tracking.png';
import logo from './assets/parcelmate_logo_transparent.png';

const LandingSection = ({ title, description, image, imageOnRight = true }) => (
  <section style={{
    minHeight: '80vh',
    display: 'flex',
    flexDirection: imageOnRight ? 'row' : 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '4rem 10%',
    gap: '4rem',
    flexWrap: 'wrap',
    width: '100%'
  }}>
    <div style={{ flex: 1, minWidth: '200px' }}>
      <h2 style={{
        fontSize: '3.5rem',
        marginBottom: '1.5rem',
        fontFamily: "'Goldman', sans-serif",
        color: 'white',
        lineHeight: '1.1'
      }}>{title}</h2>
      <p style={{
        fontSize: '1.4rem',
        lineHeight: '1.6',
        color: 'var(--text-muted)',
        fontFamily: "'Inclusive Sans', sans-serif",
        maxWidth: '550px'
      }}>{description}</p>
    </div>
    <div style={{
      flex: 1,
      minWidth: '200px',
      height: '350px',
      backgroundColor: image ? 'transparent' : 'rgba(255,255,255,0.03)',
      borderRadius: '24px',
      border: image ? 'none' : '1px dashed rgba(255,255,255,0.15)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'rgba(255,255,255,0.2)',
      fontSize: '0.5rem',
      backdropFilter: image ? 'none' : 'blur(5px)',
      overflow: 'hidden'
    }}>
      {image ? (
        <img src={image} alt={title} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '24px' }} />
      ) : (
        '[ Image Placeholder ]'
      )}
    </div>
  </section>
);

const Home = () => (
  <div style={{ width: '100%' }}>
    {/* Hero Section */}
    <div style={{
      padding: '4rem 8%',
      display: 'flex',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      minHeight: '80vh',
      width: '100%',
      position: 'relative',
      flexWrap: 'wrap',
      gap: '2rem'
    }}>
      <div style={{ maxWidth: '600px', flex: 1, minWidth: '320px' }}>
        <h1 style={{
          fontSize: '4.5rem',
          marginBottom: '1rem',
          color: 'white',
          fontFamily: "'Goldman', sans-serif",
          lineHeight: '1.0'
        }}>
          Welcome to<br />
          ParcelMate
        </h1>
        <p style={{
          fontSize: '1.4rem',
          color: 'white',
          marginBottom: '3rem',
          fontWeight: '500',
          maxWidth: '550px'
        }}>
          The peer-to-peer delivery network. Connect with travellers to send your parcels.
        </p>
        <div style={{ display: 'flex', gap: '2rem' }}>
          <GlareHover
            as={Link}
            to="/search-routes"
            className="btn"
            style={{
              fontSize: '1.2rem',
              backgroundColor: '#223783',
              color: 'white',
              padding: '1rem 2.5rem',
              borderRadius: '10px',
              boxShadow: 'inset 4px 4px 10px rgba(0,0,0,0.3)',
              border: 'none'
            }}
          >
            Send a Parcel
          </GlareHover>
          <GlareHover
            as={Link}
            to="/post-route"
            className="btn"
            style={{
              fontSize: '1.2rem',
              backgroundColor: 'transparent',
              color: '#fff',
              padding: '1rem 2rem',
              borderRadius: '10px',
              border: '0.5px solid white',
              boxShadow: 'inset 4px 4px 25px rgba(255,255,255,0.1)',
            }}
          >
            Become a Carrier
          </GlareHover>
        </div>
      </div>

      {/* Logo in the 'Blue Circle' area */}
      <div style={{
        flex: 1,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minWidth: '350px'
      }}>
        <img
          src={logo}
          alt="ParcelMate Logo"
          style={{
            width: '100%',
            maxWidth: '800px',
            height: 'auto',
            filter: 'drop-shadow(0 0 30px rgba(255,255,255,0.1))'
          }}
        />
      </div>

      {/* Scroll Indicator */}
      <div style={{
        position: 'absolute',
        bottom: '0rem',
        left: '50%',
        transform: 'translateX(-50%)',
        color: 'rgba(255,255,255,0.3)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.5rem',
        fontSize: '0.9rem',
        fontFamily: "'Inclusive Sans', sans-serif"
      }}>
        <span>Scroll Discovery</span>
        <div style={{
          width: '1px',
          height: '40px',
          background: 'linear-gradient(to bottom, rgba(255,255,255,0.5), transparent)',
          animation: 'scrollLine 2s infinite'
        }} />
      </div>
    </div>

    {/* Alternating Sections */}
    <LandingSection
      title="Seamless Parcel Shipping"
      description="Send your packages across borders with ease. Connect with verified travelers who can carry your items securely to their destination."
      image={seamlessShippingImg}
      imageOnRight={true}
    />
    <LandingSection
      title="Global Carrier Network"
      description="Join a global community of travelers turning their extra luggage space into a delivery network. Travel, help others, and earn."
      image={GlobalCarrierNetwork}
      imageOnRight={false}
    />
    <LandingSection
      title="Secure & Verified"
      description="Your safety is our priority. Every user undergoes a rigorous identity verification process ensuring a trustworthy environment for all."
      image={scureVerified}
      imageOnRight={true}
    />
    <LandingSection
      title="Real-Time Tracking"
      description="Stay informed at every step. Track your parcel's journey through our integrated map and chat directly with your carrier."
      image={RealTimeTracking}
      imageOnRight={false}
    />
  </div>
);

const PrivateRoute = ({ children }) => {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" />;
};

function AppContent() {
  const { user } = useAuth();

  const bgStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    zIndex: -1,
    background: '#000',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    backgroundAttachment: 'fixed'
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={bgStyle} />
      <Navbar />
      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/post-route" element={
            <PrivateRoute>
              <PostRoute />
            </PrivateRoute>
          } />

          <Route path="/my-routes" element={
            <PrivateRoute>
              <MyRoutes />
            </PrivateRoute>
          } />

          <Route path="/my-requests" element={
            <PrivateRoute>
              <MyRequests />
            </PrivateRoute>
          } />

          <Route path="/search-routes" element={
            <PrivateRoute>
              <SearchRoutes />
            </PrivateRoute>
          } />

          <Route path="/profile" element={
            <PrivateRoute>
              <Profile />
            </PrivateRoute>
          } />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;
