import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Star,
  Trash,
  Plus,
  Images,
  UploadSimple,
  Trophy,
} from '@phosphor-icons/react';
import { API_URL } from '../../config';
import { projects as staticProjectsData, services as staticServicesData } from '../../data';
import { clearProjectsCache } from '../../utils/projectsCache';

function normalizeUniqueImages(list) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const val = String(item || '').trim();
    if (val && !seen.has(val)) {
      seen.add(val);
      out.push(val);
    }
  }
  return out;
}

const ProjectForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = !!id;

  const [formData, setFormData] = useState({
    title: '',
    category: 'Residential',
    location: '',
    description: '',
    details: '',
    display_order: '',
    servicesText: '',
  });
  const [images, setImages] = useState([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [showSitePhotos, setShowSitePhotos] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [loadingProject, setLoadingProject] = useState(isEditing);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const sitePhotoChoices = useMemo(() => {
    const all = [
      ...staticProjectsData.map((p) => p.image),
      ...staticServicesData.map((s) => s.image),
    ].filter((img) => img && img.startsWith('/images/') && img !== '/images/project-placeholder.png');
    return normalizeUniqueImages(all);
  }, []);

  useEffect(() => {
    const fetchProject = async () => {
      setLoadingProject(true);
      try {
        const response = await fetch(`${API_URL}/projects/${id}`, { cache: 'no-store' });
        if (!response.ok) throw new Error('Failed to fetch project details. It may have been deleted.');
        const data = await response.json();

        const loadedGallery = Array.isArray(data.gallery) ? data.gallery : [];
        const combinedImages = normalizeUniqueImages([
          ...(data.image ? [data.image] : []),
          ...loadedGallery,
        ]);

        setFormData({
          title: data.title || '',
          category: data.category || 'Residential',
          location: data.location || '',
          description: data.description || '',
          details: data.details || '',
          display_order: data.display_order && Number(data.display_order) > 0 ? String(data.display_order) : '',
          servicesText: Array.isArray(data.services) ? data.services.join(', ') : '',
        });
        setImages(combinedImages);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingProject(false);
      }
    };

    if (isEditing) {
      fetchProject();
    }
  }, [id, isEditing]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleUploadFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingImages(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const uploadedUrls = [];

      for (const file of files) {
        const body = new FormData();
        body.append('imageFile', file);
        const res = await fetch(`${API_URL}/projects/upload-image`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body,
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || `Failed to upload ${file.name}`);
        }
        const data = await res.json();
        if (data?.url) uploadedUrls.push(data.url);
      }

      setImages((prev) => normalizeUniqueImages([...prev, ...uploadedUrls]));
    } catch (err) {
      setError(err.message || 'Image upload failed');
    } finally {
      setUploadingImages(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setImages((prev) => normalizeUniqueImages([...prev, trimmed]));
    setImageUrlInput('');
  };

  const handleAddSitePhoto = (photoPath) => {
    setImages((prev) => normalizeUniqueImages([...prev, photoPath]));
  };

  const moveImage = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
  };

  const setAsCoverImage = (index) => {
    if (index <= 0 || index >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const [chosen] = next.splice(index, 1);
      return [chosen, ...next];
    });
  };

  const removeImage = (index) => {
    setImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const adjustProjectRank = (delta) => {
    const current = Number.parseInt(formData.display_order, 10) || 1;
    const next = Math.max(1, current + delta);
    setFormData((prev) => ({ ...prev, display_order: String(next) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const url = isEditing ? `${API_URL}/projects/${id}` : `${API_URL}/projects`;
      const method = isEditing ? 'PUT' : 'POST';

      const parsedServices = formData.servicesText
        .split(/[\n,]/)
        .map((s) => s.trim())
        .filter(Boolean);

      const submitData = new FormData();
      submitData.append('title', formData.title);
      submitData.append('category', formData.category);
      submitData.append('location', formData.location);
      submitData.append('description', formData.description);
      submitData.append('details', formData.details || '');
      submitData.append('image', images[0] || '');
      submitData.append('gallery', JSON.stringify(images));
      submitData.append('services', JSON.stringify(parsedServices));
      if (formData.display_order !== '') {
        submitData.append('display_order', String(Math.max(0, Number.parseInt(formData.display_order, 10) || 0)));
      }

      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: submitData,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || 'Failed to save project');
      }

      clearProjectsCache();
      navigate('/admin/projects');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loadingProject) {
    return <div className="p-6 text-sm text-gray-500">Loading project details...</div>;
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => navigate('/admin/projects')}
        className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
      >
        <ArrowLeft className="h-4 w-4 mr-1" /> Back to Projects
      </button>

      <div className="bg-white shadow sm:rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">
            {isEditing ? 'Edit Project' : 'Add New Project'}
          </h3>

          <form onSubmit={handleSubmit} className="mt-5 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                  Project Title
                </label>
                <input
                  type="text"
                  name="title"
                  id="title"
                  required
                  value={formData.title}
                  onChange={handleChange}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="category" className="block text-sm font-medium text-gray-700">
                  Category
                </label>
                <select
                  name="category"
                  id="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                >
                  <option value="Residential">Residential</option>
                  <option value="Commercial">Commercial</option>
                  <option value="Industrial">Industrial</option>
                  <option value="Infrastructure">Infrastructure</option>
                  <option value="Land Surveying">Land Surveying</option>
                  <option value="Topographical">Topographical</option>
                  <option value="Engineering">Engineering</option>
                  <option value="GIS">GIS</option>
                  <option value="Digital Mapping">Digital Mapping</option>
                  <option value="Property Consultancy">Property Consultancy</option>
                  <option value="Landscaping">Landscaping</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="location" className="block text-sm font-medium text-gray-700">
                Location
              </label>
              <input
                type="text"
                name="location"
                id="location"
                value={formData.location}
                onChange={handleChange}
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                placeholder="e.g. Lekki, Lagos"
              />
            </div>

            {/* ─── Project Display Ranking ─── */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-primary" />
                <label htmlFor="display_order" className="text-sm font-semibold text-gray-800">
                  Project Display Rank (Position on Projects Page)
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min="1"
                  name="display_order"
                  id="display_order"
                  value={formData.display_order}
                  onChange={handleChange}
                  placeholder="Auto"
                  className="w-28 border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm bg-white"
                />
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, display_order: '1' }))}
                  className="px-3 py-2 text-xs font-semibold rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                >
                  Top Featured (#1)
                </button>
                <button
                  type="button"
                  onClick={() => adjustProjectRank(-1)}
                  className="px-3 py-2 text-xs font-semibold rounded-md bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 inline-flex items-center gap-1"
                >
                  <ArrowUp className="h-3.5 w-3.5" /> Rank Up (-1)
                </button>
                <button
                  type="button"
                  onClick={() => adjustProjectRank(1)}
                  className="px-3 py-2 text-xs font-semibold rounded-md bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 inline-flex items-center gap-1"
                >
                  <ArrowDown className="h-3.5 w-3.5" /> Rank Down (+1)
                </button>
              </div>
              <p className="text-xs text-gray-500">
                Lower numbers appear first. #1 and #2 are Featured on the Projects page; #1–#4 appear on the Home page.
              </p>
            </div>

            {/* ─── Images & Image Ranking Manager ─── */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                    <Images className="h-4 w-4 text-primary" />
                    Project Images &amp; Image Ranking ({images.length})
                  </h4>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Image #1 is the Cover photo shown on cards and heroes. Additional images appear in the project gallery in this exact order.
                  </p>
                </div>
              </div>

              {images.length > 0 ? (
                <ul className="space-y-2.5" aria-label="Ranked project images">
                  {images.map((imgUrl, idx) => (
                    <li
                      key={`${imgUrl}-${idx}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-gray-200 rounded-lg p-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={imgUrl}
                          alt={`Project image ${idx + 1}`}
                          className="h-16 w-24 rounded-md object-cover border border-gray-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <span
                            className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-full mb-1 ${
                              idx === 0
                                ? 'bg-primary text-white'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {idx === 0 ? '#1 Cover Image' : `#${idx + 1} Gallery`}
                          </span>
                          <p className="text-xs text-gray-500 truncate max-w-xs sm:max-w-sm" title={imgUrl}>
                            {imgUrl}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveImage(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move image ${idx + 1} up`}
                          className="px-2.5 py-1.5 text-xs font-medium rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1"
                        >
                          <ArrowUp className="h-3.5 w-3.5" /> Up
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImage(idx, 1)}
                          disabled={idx === images.length - 1}
                          aria-label={`Move image ${idx + 1} down`}
                          className="px-2.5 py-1.5 text-xs font-medium rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1"
                        >
                          <ArrowDown className="h-3.5 w-3.5" /> Down
                        </button>
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => setAsCoverImage(idx)}
                            aria-label={`Set image ${idx + 1} as cover`}
                            className="px-2.5 py-1.5 text-xs font-medium rounded border border-primary/40 bg-primary/5 text-primary hover:bg-primary/15 inline-flex items-center gap-1"
                          >
                            <Star className="h-3.5 w-3.5" weight="fill" /> Set as Cover
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          aria-label={`Remove image ${idx + 1}`}
                          className="px-2.5 py-1.5 text-xs font-medium rounded border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 inline-flex items-center gap-1"
                        >
                          <Trash className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="bg-white border border-dashed border-gray-300 rounded-lg p-6 text-center text-xs text-gray-500">
                  No images added yet. Upload files, paste an image URL, or pick from site photos below.
                </div>
              )}

              {/* Upload & Add Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div>
                  <label htmlFor="imageFiles" className="block text-xs font-medium text-gray-700 mb-1">
                    Upload Image(s)
                  </label>
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-white text-xs font-semibold cursor-pointer hover:bg-primary/90 transition-colors">
                    <UploadSimple className="h-4 w-4" />
                    {uploadingImages ? 'Uploading...' : 'Select Image Files'}
                    <input
                      type="file"
                      id="imageFiles"
                      accept="image/*"
                      multiple
                      disabled={uploadingImages}
                      onChange={handleUploadFiles}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div>
                  <label htmlFor="imageUrlInput" className="block text-xs font-medium text-gray-700 mb-1">
                    Add Image by Path or URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      id="imageUrlInput"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="/images/... or https://..."
                      className="flex-1 border border-gray-300 rounded-md shadow-sm py-1.5 px-3 text-sm bg-white focus:outline-none focus:ring-primary focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="px-3 py-1.5 rounded-md bg-secondary text-white text-xs font-semibold hover:bg-secondary/90 inline-flex items-center gap-1 shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Image
                    </button>
                  </div>
                </div>
              </div>

              {/* Site Photos Visual Picker */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowSitePhotos((v) => !v)}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  {showSitePhotos ? 'Hide Site Photos' : 'Choose from Existing Site Photos'}
                </button>
                {showSitePhotos && (
                  <div className="mt-3 grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2 max-h-56 overflow-y-auto p-2 bg-white border border-gray-200 rounded-lg">
                    {sitePhotoChoices.map((photoPath) => {
                      const alreadyAdded = images.includes(photoPath);
                      return (
                        <button
                          key={photoPath}
                          type="button"
                          onClick={() => handleAddSitePhoto(photoPath)}
                          title={photoPath}
                          className={`relative rounded-md overflow-hidden border-2 transition-all ${
                            alreadyAdded
                              ? 'border-primary ring-2 ring-primary/30'
                              : 'border-transparent hover:border-gray-400'
                          }`}
                        >
                          <img src={photoPath} alt={photoPath} className="h-16 w-full object-cover" loading="lazy" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                Short Summary (Scope of Work)
              </label>
              <textarea
                name="description"
                id="description"
                rows="3"
                value={formData.description}
                onChange={handleChange}
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor="details" className="block text-sm font-medium text-gray-700">
                Full Case Study Overview (Optional)
              </label>
              <textarea
                name="details"
                id="details"
                rows="5"
                value={formData.details}
                onChange={handleChange}
                placeholder="Detailed project narrative shown on the project detail page..."
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor="servicesText" className="block text-sm font-medium text-gray-700">
                Services Delivered (comma-separated, optional)
              </label>
              <input
                type="text"
                name="servicesText"
                id="servicesText"
                value={formData.servicesText}
                onChange={handleChange}
                placeholder="e.g. Topographic Survey, Boundary Demarcation, Beacon Installation"
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
              />
            </div>

            {error && <div className="text-red-500 text-sm">{error}</div>}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => navigate('/admin/projects')}
                className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary mr-3"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || uploadingImages}
                className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary hover:bg-orange-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save Project'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProjectForm;
