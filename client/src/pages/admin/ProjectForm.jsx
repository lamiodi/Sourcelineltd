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
  Image as ImageIcon,
} from '@phosphor-icons/react';
import { API_URL } from '../../config';
import { projects as staticProjectsData, services as staticServicesData } from '../../data';
import { clearProjectsCache } from '../../utils/projectsCache';

const MAX_EXTRA_IMAGES = 6;

const EXTRA_SITE_PHOTOS = [
  '/images/isimi/WhatsApp Image 2026-02-10 at 3.16.20 PM.jpeg',
  '/images/isimi/WhatsApp Image 2026-02-10 at 3.30.16 PM (1).jpeg',
  '/images/isimi/WhatsApp Image 2026-02-10 at 3.30.20 PM (1).jpeg',
  '/images/isimi/WhatsApp Image 2026-02-10 at 3.30.21 PM (1).jpeg',
  '/images/d/WhatsApp Image 2026-04-05 at 7.34.35 PM.jpeg',
  '/images/d/WhatsApp Image 2026-04-05 at 7.34.35 PM (1).jpeg',
  '/images/d/WhatsApp Image 2026-04-05 at 7.34.36 PM.jpeg',
  '/images/d/WhatsApp Image 2026-04-05 at 7.34.36 PM (1).jpeg',
  '/images/newpic/tinywow_IMG_5654_89632580.jpg',
  '/images/newpic/tinywow_IMG_5705_89632600.jpg',
  '/images/newpic/tinywow_IMG_5721_89632628.jpg',
];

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
  const [coverImage, setCoverImage] = useState('');
  const [extraImages, setExtraImages] = useState([]);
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
      ...EXTRA_SITE_PHOTOS,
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
        const cover = String(data.image || loadedGallery[0] || '').trim();
        const extras = normalizeUniqueImages(
          loadedGallery.filter((img) => img && String(img).trim() !== cover)
        ).slice(0, MAX_EXTRA_IMAGES);

        setFormData({
          title: data.title || '',
          category: data.category || 'Residential',
          location: data.location || '',
          description: data.description || '',
          details: data.details || '',
          display_order: data.display_order && Number(data.display_order) > 0 ? String(data.display_order) : '',
          servicesText: Array.isArray(data.services) ? data.services.join(', ') : '',
        });
        setCoverImage(cover);
        setExtraImages(extras);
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

  const uploadSingleFile = async (file) => {
    const token = localStorage.getItem('token');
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
    return data?.url || '';
  };

  const handleUploadCover = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImages(true);
    setError(null);
    try {
      const url = await uploadSingleFile(file);
      if (url) {
        setCoverImage(url);
        setExtraImages((prev) => prev.filter((img) => img !== url));
      }
    } catch (err) {
      setError(err.message || 'Cover image upload failed');
    } finally {
      setUploadingImages(false);
      e.target.value = '';
    }
  };

  const handleUploadExtraFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remaining = MAX_EXTRA_IMAGES - extraImages.length;
    if (remaining <= 0) {
      setError(`Maximum of ${MAX_EXTRA_IMAGES} extra images reached. Remove one before adding another.`);
      e.target.value = '';
      return;
    }

    const toUpload = files.slice(0, remaining);
    setUploadingImages(true);
    setError(null);

    try {
      const uploadedUrls = [];
      for (const file of toUpload) {
        const url = await uploadSingleFile(file);
        if (url && url !== coverImage) uploadedUrls.push(url);
      }
      setExtraImages((prev) =>
        normalizeUniqueImages([...prev, ...uploadedUrls]).slice(0, MAX_EXTRA_IMAGES)
      );
    } catch (err) {
      setError(err.message || 'Image upload failed');
    } finally {
      setUploadingImages(false);
      e.target.value = '';
    }
  };

  const handleAddExtraImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (extraImages.length >= MAX_EXTRA_IMAGES) {
      setError(`Maximum of ${MAX_EXTRA_IMAGES} extra images reached.`);
      return;
    }
    if (trimmed === coverImage) {
      setImageUrlInput('');
      return;
    }
    setError(null);
    setExtraImages((prev) =>
      normalizeUniqueImages([...prev, trimmed]).slice(0, MAX_EXTRA_IMAGES)
    );
    setImageUrlInput('');
  };

  const handlePickSitePhoto = (photoPath) => {
    setError(null);
    if (!coverImage) {
      setCoverImage(photoPath);
      return;
    }
    if (photoPath === coverImage || extraImages.includes(photoPath)) return;
    if (extraImages.length >= MAX_EXTRA_IMAGES) {
      setError(`Maximum of ${MAX_EXTRA_IMAGES} extra images reached.`);
      return;
    }
    setExtraImages((prev) =>
      normalizeUniqueImages([...prev, photoPath]).slice(0, MAX_EXTRA_IMAGES)
    );
  };

  const moveExtraImage = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= extraImages.length) return;
    setExtraImages((prev) => {
      const next = [...prev];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
  };

  const promoteExtraToCover = (index) => {
    if (index < 0 || index >= extraImages.length) return;
    const promoted = extraImages[index];
    const previousCover = coverImage;
    setCoverImage(promoted);
    setExtraImages((prev) => {
      const next = [...prev];
      if (previousCover) {
        next[index] = previousCover;
        return normalizeUniqueImages(next).slice(0, MAX_EXTRA_IMAGES);
      }
      return next.filter((_, i) => i !== index);
    });
  };

  const removeExtraImage = (index) => {
    setExtraImages((prev) => prev.filter((_, idx) => idx !== index));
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

      const cleanCover = coverImage.trim();
      const cleanExtras = normalizeUniqueImages(
        extraImages.filter((img) => img && img !== cleanCover)
      ).slice(0, MAX_EXTRA_IMAGES);
      const combinedGallery = cleanCover ? [cleanCover, ...cleanExtras] : cleanExtras;

      const submitData = new FormData();
      submitData.append('title', formData.title);
      submitData.append('category', formData.category);
      submitData.append('location', formData.location);
      submitData.append('description', formData.description);
      submitData.append('details', formData.details || '');
      submitData.append('image', combinedGallery[0] || '');
      submitData.append('gallery', JSON.stringify(combinedGallery));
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

  const allSlots = Array.from({ length: MAX_EXTRA_IMAGES }, (_, i) => extraImages[i] || null);
  const remainingExtraSlots = MAX_EXTRA_IMAGES - extraImages.length;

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

            {/* ─── Cover Image (1) + Extra Gallery Images (6) ─── */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                    <Images className="h-4 w-4 text-primary" />
                    Project Media — 1 Cover Image + 6 Extra Gallery Images
                  </h4>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Cover photo appears on project cards and hero banners. Add up to 6 extra photos for the project gallery.
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white border border-gray-200 text-gray-700">
                  Cover: {coverImage ? '1/1' : '0/1'} · Extra Images: {extraImages.length} / {MAX_EXTRA_IMAGES}
                </span>
              </div>

              {/* Cover Image Card */}
              <div className="bg-white border-2 border-primary/30 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                    <Star className="h-3.5 w-3.5" weight="fill" />
                    Cover Image (1 of 1)
                  </span>
                  {coverImage && (
                    <button
                      type="button"
                      onClick={() => setCoverImage('')}
                      className="text-xs font-medium text-red-600 hover:text-red-800 inline-flex items-center gap-1"
                    >
                      <Trash className="h-3.5 w-3.5" /> Clear Cover
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                  {coverImage ? (
                    <img
                      src={coverImage}
                      alt="Project cover preview"
                      className="h-28 w-44 rounded-lg object-cover border border-gray-200 shrink-0"
                    />
                  ) : (
                    <div className="h-28 w-44 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 flex flex-col items-center justify-center text-gray-400 shrink-0">
                      <ImageIcon className="h-7 w-7 mb-1" />
                      <span className="text-[11px] font-medium">No Cover Set</span>
                    </div>
                  )}

                  <div className="flex-1 w-full space-y-2.5">
                    <div>
                      <label htmlFor="coverImageUrl" className="block text-xs font-medium text-gray-700 mb-1">
                        Cover Image Path or URL
                      </label>
                      <input
                        type="text"
                        id="coverImageUrl"
                        value={coverImage}
                        onChange={(e) => setCoverImage(e.target.value)}
                        placeholder="/images/... or https://..."
                        className="w-full border border-gray-300 rounded-md shadow-sm py-1.5 px-3 text-sm bg-white focus:outline-none focus:ring-primary focus:border-primary"
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-primary text-white text-xs font-semibold cursor-pointer hover:bg-primary/90 transition-colors">
                      <UploadSimple className="h-4 w-4" />
                      {uploadingImages ? 'Uploading...' : 'Upload Cover Image'}
                      <input
                        type="file"
                        id="coverImageFile"
                        accept="image/*"
                        disabled={uploadingImages}
                        onChange={handleUploadCover}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* 6 Extra Gallery Slots Grid */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                    Extra Gallery Images ({extraImages.length} / {MAX_EXTRA_IMAGES})
                  </h5>
                  <label
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      remainingExtraSlots > 0 && !uploadingImages
                        ? 'bg-secondary text-white cursor-pointer hover:bg-secondary/90'
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    <UploadSimple className="h-3.5 w-3.5" />
                    {uploadingImages
                      ? 'Uploading...'
                      : remainingExtraSlots > 0
                        ? `Upload Extra Photos (${remainingExtraSlots} left)`
                        : 'All 6 Extra Slots Full'}
                    <input
                      type="file"
                      id="extraImageFiles"
                      accept="image/*"
                      multiple
                      disabled={uploadingImages || remainingExtraSlots <= 0}
                      onChange={handleUploadExtraFiles}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
                  role="list"
                  aria-label="Extra project gallery images"
                >
                  {allSlots.map((imgUrl, idx) => (
                    <div
                      key={idx}
                      role="listitem"
                      className={`rounded-lg p-3 border ${
                        imgUrl
                          ? 'bg-white border-gray-200'
                          : 'bg-white/60 border-dashed border-gray-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                          Extra #{idx + 1}
                        </span>
                        {!imgUrl && (
                          <span className="text-[10px] font-medium text-gray-400">Empty</span>
                        )}
                      </div>

                      {imgUrl ? (
                        <div className="space-y-2.5">
                          <img
                            src={imgUrl}
                            alt={`Extra project image ${idx + 1}`}
                            className="h-28 w-full rounded-md object-cover border border-gray-100"
                          />
                          <p className="text-[11px] text-gray-500 truncate" title={imgUrl}>
                            {imgUrl}
                          </p>
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveExtraImage(idx, -1)}
                              disabled={idx === 0}
                              aria-label={`Move extra image ${idx + 1} up`}
                              className="px-2 py-1 text-[11px] font-medium rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-0.5"
                            >
                              <ArrowUp className="h-3 w-3" /> Up
                            </button>
                            <button
                              type="button"
                              onClick={() => moveExtraImage(idx, 1)}
                              disabled={idx === extraImages.length - 1}
                              aria-label={`Move extra image ${idx + 1} down`}
                              className="px-2 py-1 text-[11px] font-medium rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-0.5"
                            >
                              <ArrowDown className="h-3 w-3" /> Down
                            </button>
                            <button
                              type="button"
                              onClick={() => promoteExtraToCover(idx)}
                              aria-label={`Set extra image ${idx + 1} as cover`}
                              className="px-2 py-1 text-[11px] font-medium rounded border border-primary/40 bg-primary/5 text-primary hover:bg-primary/15 inline-flex items-center gap-0.5"
                            >
                              <Star className="h-3 w-3" weight="fill" /> Make Cover
                            </button>
                            <button
                              type="button"
                              onClick={() => removeExtraImage(idx)}
                              aria-label={`Remove extra image ${idx + 1}`}
                              className="px-2 py-1 text-[11px] font-medium rounded border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 inline-flex items-center gap-0.5"
                            >
                              <Trash className="h-3 w-3" /> Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="h-28 flex flex-col items-center justify-center text-gray-400 gap-2">
                          <ImageIcon className="h-6 w-6 opacity-50" />
                          <label className="text-[11px] font-semibold text-primary hover:underline cursor-pointer">
                            Upload Photo
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingImages}
                              onChange={handleUploadExtraFiles}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Add Extra Image by URL */}
                <div className="pt-1">
                  <label htmlFor="imageUrlInput" className="block text-xs font-medium text-gray-700 mb-1">
                    Add Extra Image by Path or URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      id="imageUrlInput"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      disabled={remainingExtraSlots <= 0}
                      placeholder={
                        remainingExtraSlots > 0
                          ? '/images/... or https://...'
                          : 'Maximum of 6 extra images reached'
                      }
                      className="flex-1 border border-gray-300 rounded-md shadow-sm py-1.5 px-3 text-sm bg-white focus:outline-none focus:ring-primary focus:border-primary disabled:bg-gray-100"
                    />
                    <button
                      type="button"
                      onClick={handleAddExtraImageUrl}
                      disabled={remainingExtraSlots <= 0}
                      className="px-3 py-1.5 rounded-md bg-secondary text-white text-xs font-semibold hover:bg-secondary/90 inline-flex items-center gap-1 shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Extra Image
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
                      const alreadyAdded = photoPath === coverImage || extraImages.includes(photoPath);
                      return (
                        <button
                          key={photoPath}
                          type="button"
                          onClick={() => handlePickSitePhoto(photoPath)}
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
