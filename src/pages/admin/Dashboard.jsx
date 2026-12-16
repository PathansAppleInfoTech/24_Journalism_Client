// import { useEffect, useState } from 'react';
// import { Link, useNavigate } from 'react-router-dom';
// import { ArrowUpRight, Plus, LogOut, User, LayoutDashboard, Newspaper, PlayCircle, ExternalLink } from 'lucide-react';
// import { api } from '../../api';
// import ArticleTable from '../../components/admin/ArticleTable';

// const TABS = [
//   ['overview', 'Dashboard', LayoutDashboard],
//   ['articles', 'News & Articles', Newspaper],
//   ['stories', 'Stories', PlayCircle],
//   ['ads', 'Advertisements', ExternalLink],
//   ['team', 'Team Members', User],
// ];
// const EMPTY = { title: '', excerpt: '', content: '', category_id: '', featured_image: '', status: 'published' };

// export default function Dashboard() {
//   const [tab, setTab] = useState('overview');
//   const [articles, setArticles] = useState([]);
//   const [cats, setCats] = useState([]);
//   const [form, setForm] = useState(EMPTY);
//   const [msg, setMsg] = useState('');
//   const navigate = useNavigate();
//   const user = JSON.parse(localStorage.getItem('24j_user') || '{}');
//   const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

//   async function load() {
//     try {
//       setArticles(await api('/admin/articles'));
//       setCats(await api('/categories'));
//     } catch (e) {
//       setMsg(e.message);
//       if (e.message.includes('Authentication')) navigate('/admin/login');
//     }
//   }
//   useEffect(() => { load(); }, []);

//   async function create(e) {
//     e.preventDefault();
//     try {
//       await api('/admin/articles', { method: 'POST', body: JSON.stringify(form) });
//       setForm(EMPTY);
//       setMsg('Article saved');
//       load();
//     } catch (err) { setMsg(err.message); }
//   }

//   async function remove(id) {
//     if (!window.confirm('Delete this article?')) return;
//     await api('/admin/articles/' + id, { method: 'DELETE' });
//     load();
//   }

//   const signOut = () => {
//     localStorage.removeItem('24j_token');
//     localStorage.removeItem('24j_user');
//     navigate('/');
//   };
//   const title = TABS.find(([id]) => id === tab)[1];

//   return (
//     <div className="admin-shell">
//       <aside className="admin-sidebar">
//         <Link to="/" className="admin-brand"><b>24</b> Journalism</Link>
//         <div className="admin-user">
//           <div className="avatar">{(user.name || 'A')[0]}</div>
//           <span>{user.name || 'Administrator'}<small>{user.role || 'Admin'}</small></span>
//         </div>
//         {TABS.map(([id, label, Icon]) => (
//           <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}><Icon size={17} />{label}</button>
//         ))}
//         <button className="logout" onClick={signOut}><LogOut size={17} />Sign out</button>
//       </aside>

//       <main className="admin-main">
//         <div className="admin-top">
//           <h1>{title}</h1>
//           <Link to="/" className="view-site">View website <ArrowUpRight size={15} /></Link>
//         </div>
//         {msg && <div className="notice" role="status">{msg}</div>}

//         {tab === 'overview' && (
//           <>
//             <div className="stats">
//               <div><span>Published articles</span><b>{articles.filter((a) => a.status === 'published').length}</b></div>
//               <div><span>Drafts</span><b>{articles.filter((a) => a.status === 'draft').length}</b></div>
//               <div><span>Total articles</span><b>{articles.length}</b></div>
//             </div>
//             <div className="admin-panel"><h2>Recent articles</h2><ArticleTable articles={articles} onDelete={remove} /></div>
//           </>
//         )}

//         {tab === 'articles' && (
//           <div className="admin-columns">
//             <div className="admin-panel">
//               <h2><Plus size={18} /> Create news article</h2>
//               <form className="article-form" onSubmit={create}>
//                 <label>Headline</label>
//                 <input required value={form.title} onChange={set('title')} placeholder="Write a clear news headline" />
//                 <label>Short description</label>
//                 <textarea rows="2" value={form.excerpt} onChange={set('excerpt')} />
//                 <label>Category</label>
//                 <select value={form.category_id} onChange={set('category_id')}>
//                   <option value="">Select category</option>
//                   {cats.map((c) => <option value={c.id} key={c.id}>{c.name}</option>)}
//                 </select>
//                 <label>Featured image URL</label>
//                 <input value={form.featured_image} onChange={set('featured_image')} placeholder="https://..." />
//                 <label>Article content</label>
//                 <textarea rows="9" value={form.content} onChange={set('content')} />
//                 <label>Publishing status</label>
//                 <select value={form.status} onChange={set('status')}>
//                   <option value="draft">Save as draft</option>
//                   <option value="published">Publish now</option>
//                 </select>
//                 <button className="primary-btn">Save article</button>
//               </form>
//             </div>
//             <div className="admin-panel"><h2>All articles</h2><ArticleTable articles={articles} onDelete={remove} /></div>
//           </div>
//         )}

//         {['stories', 'ads', 'team'].includes(tab) && (
//           <div className="admin-panel">
//             <h2>{title}</h2>
//             <p className="muted">The API and database tables are ready. The management form and upload workflow for this section come next.</p>
//           </div>
//         )}
//       </main>
//     </div>
//   );
// }
import React from 'react'

export default function Dashboard() {
  return (
    <div>
      Hello Hello Hello
    </div>
  )
}
