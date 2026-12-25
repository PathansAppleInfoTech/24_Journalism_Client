import { Routes, Route, Navigate } from 'react-router-dom';

import Home from './pages/user/Home';
import Article from './pages/user/Article';

import Login from './pages/admin/Login';
import Dashboard from './pages/admin/Dashboard';
import Articles from './pages/admin/Articles';
import ArticleEditor from './pages/admin/ArticleEditor';
import Categories from './pages/admin/Categories';
import Tags from './pages/admin/Tags';
import MediaLibrary from './pages/admin/MediaLibrary';
import Stories from './pages/admin/Stories';
import Advertisements from './pages/admin/Advertisements';
import Comments from './pages/admin/Comments';
import ReaderPoll from './pages/admin/ReaderPoll';
import Contacts from './pages/admin/Contacts';
import Users from './pages/admin/Users';
import Roles from './pages/admin/Roles';
import Settings from './pages/admin/Settings';
import ActivityLogs from './pages/admin/ActivityLogs';
import ArticleAnalytics from './pages/admin/ArticleAnalytics';

import RequireAuth from './components/admin/auth/RequireAuth';
import GuestOnly from './components/admin/auth/GuestOnly';
import AdminLayout from './components/admin/layout/AdminLayout';


export default function App() {
  return (
    <Routes>
      {/* PUBLIC WEBSITE */}
      <Route path="/" element={<Home />} />
      <Route path="/news/:slug" element={<Article />} />

      {/* ADMIN LOGIN - ONLY FOR GUESTS */}
      <Route path="/admin/login" element={<GuestOnly><Login /></GuestOnly>} />

      {/* PROTECTED ADMIN ROUTES */}
      <Route element={<RequireAuth />}>
        <Route path="/admin" element={<AdminLayout />}>

          <Route index element={<Navigate to="dashboard" replace />} />

          <Route path="dashboard" element={<Dashboard />} />

          <Route path="articles" element={<Articles />} />
          <Route path="articles/new" element={<ArticleEditor />} />
          <Route path="articles/:id/edit" element={<ArticleEditor />} />

          <Route path="categories" element={<Categories />} />
          <Route path="tags" element={<Tags />} />

          <Route path="media" element={<MediaLibrary />} />

          <Route path="stories" element={<Stories />} />

          <Route path="advertisements" element={<Advertisements />} />

          <Route path="comments" element={<Comments />} />

          <Route path="reader-poll" element={<ReaderPoll />} />

          <Route path="contacts" element={<Contacts />} />

          <Route path="users" element={<Users />} />

          <Route path="roles" element={<Roles />} />

          <Route path="settings" element={<Settings />} />

          <Route path="activity-logs" element={<ActivityLogs />} />

          <Route path="analytics" element={<ArticleAnalytics />} />
          {/* Invalid admin routes */}
          <Route path="*" element={<Navigate to="dashboard" replace />} />

        </Route>
      </Route>

      {/* WEBSITE FALLBACK */}
      <Route path="*" element={<Home />} />
    </Routes>
  );
}