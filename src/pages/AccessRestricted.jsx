import { useNavigate } from 'react-router-dom';

export default function AccessRestricted() {
  const navigate = useNavigate();
  return (
    <div className="access-restricted animate-fade-in" style={{ padding: '4rem 2rem', textAlign: 'center' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.75rem' }}>Access Restricted</h1>
      <p style={{ color: '#666', marginBottom: '1.5rem' }}>You do not have permission to view this page.</p>
      <button className="btn-primary" onClick={() => navigate('/')}>Go to Home</button>
    </div>
  );
}
