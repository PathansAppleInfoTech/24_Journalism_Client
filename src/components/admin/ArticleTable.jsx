import { Trash2 } from 'lucide-react';

export default function ArticleTable({ articles, onDelete }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Headline</th><th>Status</th><th>Views</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>
          {articles.map((a) => (
            <tr key={a.id}>
              <td><b>{a.title}</b><small>{a.category || 'Uncategorised'} / {a.author || 'Unassigned'}</small></td>
              <td><span className={'status ' + a.status}>{a.status}</span></td>
              <td>{a.views || 0}</td>
              <td><button className="icon-btn" onClick={() => onDelete(a.id)} aria-label={`Delete ${a.title}`}><Trash2 size={16} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
      {!articles.length && <p className="muted">No articles yet. Create your first story.</p>}
    </div>
  );
}
