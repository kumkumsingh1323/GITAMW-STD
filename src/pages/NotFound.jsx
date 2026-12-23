import { useNavigate } from 'react-router-dom';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="notfound-page animate-fade-in" style={{ padding: '4rem 2rem', textAlign: 'center' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.75rem' }}>404 - Page Not Found</h1>
      <p style={{ color: '#666', marginBottom: '1.5rem' }}>Sorry, the page you are looking for does not exist.</p>
      <button className="btn-primary" onClick={() => navigate('/')}>Go to Home</button>
    </div>
  );
}
