import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  PencilSimple as Edit,
  Trash as Trash2,
  Plus,
  MapPin,
  ArrowsClockwise,
  ArrowUp,
  ArrowDown,
  CloudArrowDown,
  Images,
} from '@phosphor-icons/react';
import { API_URL } from '../../config';
import { projects as staticProjectsData } from '../../data';
import { clearProjectsCache } from '../../utils/projectsCache';

const ProjectList = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [error, setError] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_URL}/projects`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Failed to load projects from the server.');
      const data = await response.json();
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/projects/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to delete project');

      clearProjectsCache();
      setProjects((prev) => prev.filter((project) => project.id !== id));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleMove = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= projects.length || reordering) return;

    const previous = projects;
    const reordered = [...projects];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];

    const withUpdatedRank = reordered.map((proj, idx) => ({
      ...proj,
      display_order: idx + 1,
    }));

    setProjects(withUpdatedRank);
    setReordering(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/projects/reorder`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderedIds: withUpdatedRank.map((p) => p.id),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save new project ranking.');
      }

      const updatedFromServer = await response.json();
      if (Array.isArray(updatedFromServer)) {
        setProjects(updatedFromServer);
      }
      clearProjectsCache();
    } catch (err) {
      setProjects(previous);
      setError(err.message || 'Failed to reorder projects.');
    } finally {
      setReordering(false);
    }
  };

  const handleSyncDefaults = async () => {
    setSyncing(true);
    setError(null);
    setStatusMessage(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/projects/sync-defaults`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ projects: staticProjectsData }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || 'Failed to import default projects.');
      }

      const data = await response.json();
      if (Array.isArray(data.projects)) {
        setProjects(data.projects);
      }
      clearProjectsCache();
      setStatusMessage(
        data.insertedCount > 0
          ? `Imported ${data.insertedCount} website project(s) into the database for editing.`
          : 'All default website projects are already synced.'
      );
    } catch (err) {
      setError(err.message || 'Failed to sync default projects.');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) return <div>Loading projects...</div>;

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Projects</h1>
          <p className="text-xs text-gray-500 mt-1">
            Use Up/Down arrows to change display ranking (#1 &amp; #2 are Featured on the Projects page). Click Edit to manage cover &amp; gallery images.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {projects.length < staticProjectsData.length && (
            <button
              type="button"
              onClick={handleSyncDefaults}
              disabled={syncing}
              className="bg-white border border-gray-300 text-gray-700 px-3.5 py-2 rounded-md text-sm font-medium inline-flex items-center gap-1.5 hover:bg-gray-50 disabled:opacity-50"
            >
              <CloudArrowDown className="h-4 w-4 text-primary" />
              {syncing ? 'Syncing...' : 'Sync Default Projects'}
            </button>
          )}
          <Link
            to="/admin/projects/new"
            className="bg-primary text-white px-4 py-2 rounded-md flex items-center hover:bg-orange-400 text-sm font-medium"
          >
            <Plus className="h-5 w-5 mr-2" /> Add New Project
          </Link>
        </div>
      </div>

      {statusMessage && (
        <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md px-4 py-3 text-sm">
          {statusMessage}
        </div>
      )}

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 rounded-md px-4 py-3 flex items-center justify-between gap-4">
          <span className="text-sm">{error}</span>
          <button
            type="button"
            onClick={fetchProjects}
            className="text-sm font-semibold text-red-700 hover:text-red-900 inline-flex items-center gap-1 shrink-0"
          >
            <ArrowsClockwise className="h-4 w-4" /> Retry
          </button>
        </div>
      )}

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {projects.map((project, index) => {
            const coverImg = project.image || (Array.isArray(project.gallery) ? project.gallery[0] : '');
            const extraCount = Array.isArray(project.gallery)
              ? project.gallery.filter((img) => img && img !== coverImg).slice(0, 6).length
              : 0;
            const mediaLabel = coverImg
              ? `Cover + ${extraCount}/6 extra`
              : 'No photos';

            return (
              <li key={project.id}>
                <div className="px-4 py-4 flex items-center justify-between gap-4 sm:px-6">
                  <div className="min-w-0 flex-1 flex items-center gap-3">
                    <div className="flex flex-col items-center shrink-0 w-10">
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          index < 2 ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        #{index + 1}
                      </span>
                    </div>

                    {coverImg && (
                      <img src={coverImg} alt={project.title} className="h-12 w-12 rounded object-cover shrink-0 border border-gray-100" />
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <p className="font-medium text-primary truncate">{project.title}</p>
                        {index < 2 && (
                          <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                            Featured
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                        <span className="bg-gray-100 text-gray-800 px-2 py-0.5 rounded-full">{project.category}</span>
                        <span className="inline-flex items-center">
                          <MapPin className="mr-1 h-3.5 w-3.5 text-gray-400" />
                          {project.location}
                        </span>
                        <span className="inline-flex items-center gap-1 text-gray-400">
                          <Images className="h-3.5 w-3.5" />
                          {mediaLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex-shrink-0 flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => handleMove(index, -1)}
                      disabled={index === 0 || reordering}
                      aria-label={`Move ${project.title} up`}
                      className="text-gray-500 hover:text-gray-900 p-2 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(index, 1)}
                      disabled={index === projects.length - 1 || reordering}
                      aria-label={`Move ${project.title} down`}
                      className="text-gray-500 hover:text-gray-900 p-2 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <Link
                      to={`/admin/projects/edit/${project.id}`}
                      aria-label={`Edit ${project.title}`}
                      className="text-indigo-600 hover:text-indigo-900 p-2"
                    >
                      <Edit className="h-5 w-5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(project.id)}
                      aria-label={`Delete ${project.title}`}
                      className="text-red-600 hover:text-red-900 p-2"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}

          {projects.length === 0 && (
            <li className="px-6 py-10 text-center space-y-4">
              <p className="text-sm text-gray-500">
                No projects are in the database yet (the website is currently showing the static fallback list).
              </p>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={handleSyncDefaults}
                  disabled={syncing}
                  className="bg-primary text-white px-4 py-2 rounded-md text-sm font-medium inline-flex items-center gap-2 hover:bg-orange-400 disabled:opacity-50"
                >
                  <CloudArrowDown className="h-4 w-4" />
                  {syncing ? 'Importing...' : 'Import Website Projects to Edit'}
                </button>
              </div>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
};

export default ProjectList;
