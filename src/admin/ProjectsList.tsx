import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import type { Project } from '../types/project';

const ProjectsList: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orderDirty, setOrderDirty] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    setError(null);
    const fetchProjects = (useDisplayOrder: boolean) => {
      let query = supabase.from('projects').select('*');
      if (useDisplayOrder) {
        query = query.order('display_order', { ascending: true, nullsFirst: false });
      }
      return query.order('created_at', { ascending: false });
    };

    let usingFallback = false;
    let { data, error } = await fetchProjects(true);
    if (error && error.message?.toLowerCase().includes('display_order')) {
      usingFallback = true;
      ({ data, error } = await fetchProjects(false));
    }

    if (error) {
      setError(error.message);
    } else {
      const normalized = (data ?? [])
        .map((project, index) => ({
          ...project,
          display_order: project.display_order ?? index + 1,
        }))
        .sort((a, b) => (a.display_order ?? Number.MAX_SAFE_INTEGER) - (b.display_order ?? Number.MAX_SAFE_INTEGER));
      setProjects(normalized);
      setOrderDirty(false);
      setFeedback(
        usingFallback
          ? 'Custom ordering is unavailable because the projects.display_order column is missing. Data is shown by newest first.'
          : null,
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const moveProject = (id: string | undefined, direction: 'up' | 'down') => {
    if (!id) return;
    setProjects((prev) => {
      const index = prev.findIndex((p) => p.id === id);
      if (index < 0) return prev;
      const swapWith = direction === 'up' ? index - 1 : index + 1;
      if (swapWith < 0 || swapWith >= prev.length) return prev;
      const reordered = [...prev];
      [reordered[index], reordered[swapWith]] = [reordered[swapWith], reordered[index]];
      const normalized = reordered.map((project, idx) => ({
        ...project,
        display_order: idx + 1,
      }));
      setOrderDirty(true);
      return normalized;
    });
  };

  const setProjectPosition = (id: string | undefined, position: number) => {
    if (!id) return;
    setProjects((prev) => {
      if (position < 1 || position > prev.length) return prev;
      const current = prev.find((p) => p.id === id);
      if (!current) return prev;
      const others = prev.filter((p) => p.id !== id);
      const adjusted = [
        ...others.slice(0, position - 1),
        current,
        ...others.slice(position - 1),
      ];
      const normalized = adjusted.map((project, idx) => ({
        ...project,
        display_order: idx + 1,
      }));
      setOrderDirty(true);
      return normalized;
    });
  };

  const saveOrder = async () => {
    try {
      setSavingOrder(true);
      setFeedback(null);
      const ordered = projects.filter((p): p is Project & { id: string } => Boolean(p.id));
      for (const [index, project] of ordered.entries()) {
        const { error } = await supabase
          .from('projects')
          .update({ display_order: index + 1 })
          .eq('id', project.id);
        if (error) throw error;
      }
      setFeedback('Order saved successfully.');
      setOrderDirty(false);
    } catch (err) {
      const message =
        typeof err === 'object' && err !== null && 'message' in err ? String((err as { message?: string }).message ?? '') : '';

      if (message.toLowerCase().includes('display_order')) {
        setError('Cannot save order because the projects.display_order column does not exist. Add the column in Supabase and try again.');
      } else if (message) {
        setError(message);
      } else {
        setError('Failed to save order.');
      }
    } finally {
      setSavingOrder(false);
    }
  };

  const onDelete = async (id?: string) => {
    if (!id) return;
    if (!confirm('Delete this project?')) return;
    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) {
      alert(error.message);
    } else {
      await load();
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Projects</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={saveOrder}
            disabled={!orderDirty || savingOrder}
            className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {savingOrder ? 'Saving...' : 'Save Order'}
          </button>
          <button
            onClick={() => navigate('/admin/projects/new')}
            className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded"
          >
            New Project
          </button>
        </div>
      </div>

      {loading && <p className="text-gray-400">Loading...</p>}
      {error && <p className="text-red-400">{error}</p>}
      {feedback && <p className="text-green-400">{feedback}</p>}

      <div className="grid md:grid-cols-2 gap-4">
        {projects.map((p) => (
          <div key={p.id} className="bg-[#131313b5] p-4 rounded">
            <div className="flex items-start gap-3">
              {p.image_url && (
                <img src={p.image_url} alt={p.title} className="w-24 h-16 object-cover rounded border border-[#1a1a1a]" />
              )}
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium">{p.title}</h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => moveProject(p.id, 'up')}
                      className="text-xs px-2 py-1 rounded bg-[#1f2937] hover:bg-[#374151]"
                      disabled={projects[0]?.id === p.id}
                    >
                      ↑
                    </button>
                    <button
                      onClick={() => moveProject(p.id, 'down')}
                      className="text-xs px-2 py-1 rounded bg-[#1f2937] hover:bg-[#374151]"
                      disabled={projects[projects.length - 1]?.id === p.id}
                    >
                      ↓
                    </button>
                    <select
                      value={p.display_order ?? 1}
                      onChange={(e) => setProjectPosition(p.id, Number(e.target.value))}
                      className="text-xs bg-[#1a1a1a] border border-[#2a2a2a] rounded px-2 py-1"
                    >
                      {projects.map((_, idx) => (
                        <option key={idx + 1} value={idx + 1}>
                          #{idx + 1}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {p.tech?.length ? (
                  <p className="text-sm text-gray-400 mt-1">{p.tech.join(', ')}</p>
                ) : null}
                <div className="flex items-center gap-2 mt-3">
                  <Link to={`/admin/projects/${p.id}/edit`} className="text-sm text-blue-400 hover:underline">Edit</Link>
                  <button onClick={() => onDelete(p.id)} className="text-sm text-red-400 hover:underline">Delete</button>
                  {p.live_url && (
                    <a href={p.live_url} target="_blank" className="text-sm text-gray-300 hover:underline">Live</a>
                  )}
                  {p.code_url && (
                    <a href={p.code_url} target="_blank" className="text-sm text-gray-300 hover:underline">Code</a>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProjectsList;
