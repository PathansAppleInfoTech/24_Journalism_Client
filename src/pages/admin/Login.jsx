import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      const d = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      localStorage.setItem('24j_token', d.token);
      localStorage.setItem('24j_user', JSON.stringify(d.user));
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <Link to="/" className="back">Back to website</Link>
        <div className="login-logo"><b>24</b><strong>Journalism</strong></div>
        <h1>Newsroom sign in</h1>
        <p>Access your publishing workspace.</p>
        <form onSubmit={submit}>
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <div className="error" role="alert">{error}</div>}
          <button className="primary-btn">Sign in</button>
        </form>
      </div>
    </div>
  );
}
