import React, { useState } from 'react';
import { X, Lock, Unlock, Upload, Copy, Check, RotateCcw, Plus, Sparkles } from 'lucide-react';
import type { Language, ProductCategory, ProductItem } from '../data/atelierData';
import {
  DEFAULT_WORKSHOP_PASSKEY_HASH,
  createProductFromDraft,
  exportProductAsTypeScript,
  verifyStudioPasskey,
  type CatalogOverrides,
} from '../lib/studioCatalog';

interface StudioAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  catalog: ProductItem[];
  overrides: CatalogOverrides;
  onUpdateOverrides: (next: CatalogOverrides) => void;
}

export const StudioAdminModal: React.FC<StudioAdminModalProps> = ({
  isOpen,
  onClose,
  lang,
  catalog,
  overrides,
  onUpdateOverrides,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [passkey, setPasskey] = useState('');
  const [authError, setAuthError] = useState('');

  const [code, setCode] = useState('PRL-017');
  const [titleEn, setTitleEn] = useState('');
  const [titleFr, setTitleFr] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [subtitleEn, setSubtitleEn] = useState('Limited Iridescent Capsule');
  const [category, setCategory] = useState<Exclude<ProductCategory, 'all'>>('pearl-bags');
  const [collectionTag, setCollectionTag] = useState('Elarielle Capsule');
  const [priceMAD, setPriceMAD] = useState(320);
  const [beadCount, setBeadCount] = useState(640);
  const [craftHours, setCraftHours] = useState(11);
  const [dimensions, setDimensions] = useState('18 × 13 × 7 cm');
  const [imageDataUrl, setImageDataUrl] = useState('./images/pearlie_dom_00.jpg');
  const [descriptionEn, setDescriptionEn] = useState(
    'Hand-woven satin ivory pearl handbag adorned with velvet ribbon clasp.'
  );
  const [dragOver, setDragOver] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!isOpen) return null;

  const expectedHash =
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_STUDIO_ADMIN_PASSKEY_HASH ||
    DEFAULT_WORKSHOP_PASSKEY_HASH;

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await verifyStudioPasskey(passkey, expectedHash);
    if (ok) {
      setUnlocked(true);
      setAuthError('');
    } else {
      setAuthError('Invalid workshop passkey. Verify your SHA-256 passkey or enter the demo artisan key.');
    }
  };

  const handleImageFile = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const previewProduct = createProductFromDraft({
    code,
    titleEn: titleEn || 'Nacre Signature Bag',
    titleFr: titleFr || titleEn || 'Sac Signature Nacré',
    titleAr: titleAr || titleEn || 'حقيبة اللؤلؤ المميزة',
    subtitleEn,
    category,
    collectionTag,
    priceMAD,
    beadCount,
    craftHours,
    dimensions,
    imageDataUrl,
    descriptionEn,
  });

  const handlePublishCreation = () => {
    onUpdateOverrides({
      ...overrides,
      customProducts: [previewProduct, ...overrides.customProducts],
    });
    const nextIdx = catalog.length + 2;
    setCode(`PRL-${String(nextIdx).padStart(3, '0')}`);
    setTitleEn('');
    setTitleFr('');
    setTitleAr('');
  };

  const handlePriceChange = (productId: string, newPrice: number) => {
    onUpdateOverrides({
      ...overrides,
      priceOverridesMAD: {
        ...overrides.priceOverridesMAD,
        [productId]: Math.max(10, Math.round(newPrice)),
      },
    });
  };

  const handleCopyExport = async () => {
    try {
      await navigator.clipboard?.writeText(exportProductAsTypeScript(previewProduct));
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-2xl"
      role="dialog"
      aria-modal="true"
      aria-label="Pearlie Studio Admin Catalog Editor"
    >
      <div className="animate-modal-enter relative w-full max-w-5xl max-h-[92dvh] overflow-y-auto p-2 rounded-[2.25rem] bg-white/[0.06] ring-1 ring-white/20">
        <div className="rounded-[calc(2.25rem-0.5rem)] bg-[#100B18] text-white p-6 sm:p-8 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close studio admin"
            className="press-feedback absolute top-5 right-5 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="mb-6">
            <div className="text-[10px] font-mono-tech uppercase tracking-[0.22em] text-[#D8B4E2] flex items-center gap-2 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>/STUDIO-ADMIN · @IhsaneFathi CATALOG STUDIO</span>
            </div>
            <h3 className="font-display text-3xl font-medium">Visual Boutique Editor & Price Manager</h3>
          </div>

          {!unlocked ? (
            <form onSubmit={handleUnlock} className="max-w-md space-y-4 py-4">
              <div className="rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/10 space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-[#F3E5AB]">
                  <Lock className="w-4 h-4" />
                  <span>Workshop Verification (SHA-256 Client Lock)</span>
                </div>
                <p className="text-xs opacity-70">
                  Enter your atelier passkey to add new drops with drag-and-drop image previews, adjust MAD prices live, or export TypeScript catalog snippets.
                </p>
                <input
                  type="password"
                  value={passkey}
                  onChange={(e) => setPasskey(e.target.value)}
                  placeholder="Enter workshop passkey..."
                  aria-label="Workshop passkey"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-black/40 ring-1 ring-white/20 outline-none focus:ring-[#D8B4E2]"
                />
                {authError && <p className="text-xs text-rose-300">{authError}</p>}
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="press-feedback rounded-full px-5 py-2 bg-[#D8B4E2] text-[#09060E] font-semibold text-xs flex items-center gap-1.5"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Unlock Studio Editor</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPasskey('pearlie-atelier-ihsane')}
                    className="text-[11px] opacity-65 hover:opacity-100 underline"
                  >
                    Fill Demo Passkey
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
              {/* Left: New Product Composer */}
              <div className="lg:col-span-7 space-y-4">
                <h4 className="font-mono-tech text-xs uppercase tracking-wider text-[#F3E5AB]">
                  1 · Add New Handcrafted Creation
                </h4>

                {/* Drag & Drop Image Upload */}
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    handleImageFile(e.dataTransfer.files[0]);
                  }}
                  className={`block rounded-2xl border-2 border-dashed p-5 text-center cursor-pointer transition ${
                    dragOver ? 'border-[#D8B4E2] bg-[#D8B4E2]/10' : 'border-white/20 bg-white/[0.02]'
                  }`}
                >
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handleImageFile(e.target.files?.[0])}
                  />
                  <Upload className="w-5 h-5 mx-auto mb-2 text-[#D8B4E2]" />
                  <div className="text-xs font-medium">Drag & drop a creation photo here, or click to browse</div>
                  <div className="text-[10px] opacity-55 mt-1">Instant browser Data-URL preview · zero external upload needed</div>
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Code (e.g. PRL-017)"
                    aria-label="Product code"
                    className="rounded-xl px-3 py-2 text-xs bg-white/[0.05] ring-1 ring-white/15 outline-none"
                  />
                  <input
                    type="number"
                    value={priceMAD}
                    min={20}
                    onChange={(e) => setPriceMAD(Number(e.target.value))}
                    placeholder="Price MAD"
                    aria-label="Price MAD"
                    className="rounded-xl px-3 py-2 text-xs bg-white/[0.05] ring-1 ring-white/15 outline-none"
                  />
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Exclude<ProductCategory, 'all'>)}
                    aria-label="Category"
                    className="rounded-xl px-3 py-2 text-xs bg-[#181224] ring-1 ring-white/15 outline-none"
                  >
                    <option value="crystal-bags">Crystal Bags</option>
                    <option value="pearl-bags">Pearl Bags</option>
                    <option value="keychains">Keychains & A-Z</option>
                    <option value="mini-cases">Mini Cases</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    placeholder="Title (English)"
                    className="rounded-xl px-3 py-2 text-xs bg-white/[0.05] ring-1 ring-white/15 outline-none"
                  />
                  <input
                    type="text"
                    value={titleFr}
                    onChange={(e) => setTitleFr(e.target.value)}
                    placeholder="Titre (Français)"
                    className="rounded-xl px-3 py-2 text-xs bg-white/[0.05] ring-1 ring-white/15 outline-none"
                  />
                  <input
                    type="text"
                    value={titleAr}
                    onChange={(e) => setTitleAr(e.target.value)}
                    placeholder="العنوان (بالعربية)"
                    dir="rtl"
                    className="rounded-xl px-3 py-2 text-xs bg-white/[0.05] ring-1 ring-white/15 outline-none"
                  />
                </div>

                <textarea
                  rows={2}
                  value={descriptionEn}
                  onChange={(e) => setDescriptionEn(e.target.value)}
                  placeholder="Craft story & pearl details..."
                  className="w-full rounded-xl px-3 py-2 text-xs bg-white/[0.05] ring-1 ring-white/15 outline-none"
                />

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handlePublishCreation}
                    className="press-feedback rounded-full px-5 py-2.5 bg-[#D8B4E2] text-[#09060E] font-semibold text-xs flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add to Live Boutique</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyExport}
                    className="press-feedback rounded-full px-4 py-2.5 bg-white/10 hover:bg-white/15 ring-1 ring-white/15 text-xs font-medium flex items-center gap-1.5"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode ? 'JSON / TS Copied' : 'Copy Product Entry JSON'}</span>
                  </button>
                </div>

                {/* Live MAD Price Override List */}
                <div className="pt-4 border-t border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-mono-tech text-xs uppercase tracking-wider text-[#F3E5AB]">
                      2 · Quick MAD Price Overrides ({catalog.length} items)
                    </h4>
                    <button
                      type="button"
                      onClick={() => onUpdateOverrides({ priceOverridesMAD: {}, customProducts: [] })}
                      className="text-[11px] opacity-70 hover:opacity-100 inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset Overrides
                    </button>
                  </div>
                  <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                    {catalog.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3 py-1.5 text-xs"
                      >
                        <span className="truncate font-mono-tech opacity-80">
                          {item.code} · {item.title[lang]}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <input
                            type="number"
                            value={item.priceMAD}
                            min={10}
                            onChange={(e) => handlePriceChange(item.id, Number(e.target.value))}
                            aria-label={`Price MAD for ${item.code}`}
                            className="w-20 rounded-lg px-2 py-1 text-right bg-black/40 ring-1 ring-white/15 font-mono-tech text-[#F3E5AB]"
                          />
                          <span className="text-[10px] opacity-60">MAD</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Real-Time Card Preview */}
              <div className="lg:col-span-5">
                <h4 className="font-mono-tech text-xs uppercase tracking-wider text-[#F3E5AB] mb-3">
                  Live Double-Bezel Card Preview
                </h4>
                <div className="p-2 rounded-[2rem] bg-white/[0.04] ring-1 ring-white/15">
                  <div className="rounded-[calc(2rem-0.5rem)] p-4 bg-[#120D1B]">
                    <div className="relative aspect-[4/5] rounded-2xl overflow-hidden mb-3.5">
                      <img
                        src={previewProduct.image}
                        alt={previewProduct.title[lang]}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                      <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-mono-tech bg-black/65 text-white ring-1 ring-white/15">
                        {previewProduct.collectionTag}
                      </div>
                      <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[9px] font-mono-tech uppercase bg-[#D8B4E2] text-[#09060E] font-bold">
                        {previewProduct.badge}
                      </div>
                    </div>
                    <div className="text-[11px] font-mono-tech text-[#D8B4E2] mb-1">
                      {previewProduct.code} · {previewProduct.dimensions}
                    </div>
                    <div className="font-display text-xl font-medium mb-1">
                      {previewProduct.title[lang]}
                    </div>
                    <div className="font-mono-tech text-lg font-semibold text-[#F3E5AB]">
                      {previewProduct.priceMAD} MAD
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
