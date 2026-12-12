import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Article from './pages/Article';
import Login from './pages/admin/Login';
import Dashboard from './pages/admin/Dashboard';
import RequireAuth from './components/admin/RequireAuth';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/news/:slug" element={<Article />} />
      <Route path="/admin/login" element={<Login />} />
      <Route path="/admin" element={<RequireAuth><Dashboard /></RequireAuth>} />
      <Route path="*" element={<Home />} />
    </Routes>
  );
}
