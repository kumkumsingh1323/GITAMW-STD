import { useState } from 'react';
import { Bell, Shield, Moon, Key } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import './Settings.css';

const defaultNotifications = { email: true, push: true };

export default function Settings() {
  const { user, resetPassword } = useAuth();
  const [preferences, setPreferences] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`gitmw-settings-${user?.uid}`) || 'null');
      return {
        notifications: { ...defaultNotifications, ...saved?.notifications },
        theme: ['light', 'dark', 'system'].includes(saved?.theme) ? saved.theme : 'system',
      };
    } catch (error) {
      console.error('Failed to load saved settings:', error);
      return { notifications: defaultNotifications, theme: 'system' };
    }
  });
  const [settingsStatus, setSettingsStatus] = useState('');
  const [passwordResetStatus, setPasswordResetStatus] = useState('');
  const [sendingReset, setSendingReset] = useState(false);

  const handleSave = () => {
    try {
      localStorage.setItem(`gitmw-settings-${user?.uid}`, JSON.stringify(preferences));
      document.documentElement.dataset.theme = preferences.theme;
      setSettingsStatus('Settings saved successfully.');
    } catch (error) {
      console.error('Failed to save settings:', error);
      setSettingsStatus('Could not save settings. Please check your browser storage and try again.');
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) {
      setPasswordResetStatus('Your account does not have an email address for password recovery.');
      return;
    }

    setSendingReset(true);
    setPasswordResetStatus('');
    const result = await resetPassword(user.email);
    setSendingReset(false);
    setPasswordResetStatus(
      result.success
        ? `Password reset email sent to ${user.email}.`
        : result.error || 'Could not send a password reset email.'
    );
  };

  return (
    <div className="settings-page animate-fade-in" style={{ maxWidth: 800, margin: '0 auto', padding: '1rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#111', marginBottom: '0.5rem' }}>Settings</h1>
        <p style={{ color: '#666' }}>Manage your account preferences and settings</p>
      </div>

      <div className="settings-section">
        <h3 className="settings-section-title"><Bell size={18} /> Notifications</h3>
        <div className="settings-card">
          <div className="settings-row">
            <div>
              <h4>Email Notifications</h4>
              <p>Receive emails about new assignments and events</p>
            </div>
            <label className="switch">
              <input type="checkbox" checked={preferences.notifications.email} onChange={(e) => setPreferences((current) => ({ ...current, notifications: { ...current.notifications, email: e.target.checked } }))} />
              <span className="slider round"></span>
            </label>
          </div>
          <div className="settings-divider"></div>
          <div className="settings-row">
            <div>
              <h4>Push Notifications</h4>
              <p>Receive notifications on your device</p>
            </div>
            <label className="switch">
              <input type="checkbox" checked={preferences.notifications.push} onChange={(e) => setPreferences((current) => ({ ...current, notifications: { ...current.notifications, push: e.target.checked } }))} />
              <span className="slider round"></span>
            </label>
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h3 className="settings-section-title"><Moon size={18} /> Appearance</h3>
        <div className="settings-card">
          <div className="settings-row">
            <div>
              <h4>Theme Preference</h4>
              <p>Select your preferred interface theme</p>
            </div>
            <select className="settings-select" value={preferences.theme} onChange={(e) => setPreferences((current) => ({ ...current, theme: e.target.value }))}>
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
              <option value="system">System Default</option>
            </select>
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h3 className="settings-section-title"><Shield size={18} /> Privacy & Security</h3>
        <div className="settings-card">
          <div className="settings-row">
            <div>
              <h4>Change Password</h4>
              <p>Update your account password</p>
            </div>
            <button type="button" className="btn-outline" onClick={handlePasswordReset} disabled={sendingReset} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <Key size={14} /> {sendingReset ? 'Sending...' : 'Send Reset Email'}
            </button>
          </div>
          {passwordResetStatus && (
            <p role="status" style={{ padding: '0 1.5rem 1rem', color: '#555', fontSize: '0.85rem' }}>
              {passwordResetStatus}
            </p>
          )}
        </div>
      </div>

      <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn-primary" onClick={handleSave} style={{ padding: '10px 24px' }}>Save Changes</button>
      </div>
      {settingsStatus && <p role="status" style={{ marginTop: '0.75rem', textAlign: 'right', color: '#555' }}>{settingsStatus}</p>}
    </div>
  );
}
