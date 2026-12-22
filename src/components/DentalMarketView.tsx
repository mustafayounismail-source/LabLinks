import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  Building2,
  FlaskConical,
  Heart,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Plus,
  Search,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import { useCurrency } from '../lib/currency';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { toggleMarketFavorite } from '../lib/firestoreActions';
import { useMarketI18n } from '../lib/marketI18n';
import {
  formatRelativeTime,
  MARKET_CLINIC_CATEGORIES,
  MARKET_CONDITIONS,
  MARKET_LAB_CATEGORIES,
  sanitizeTelHref,
  sanitizeWhatsAppHref,
  type MarketFavorite,
  type MarketListing,
  type MarketSection,
  type UserProfile,
} from '../types/models';
import { MarketDetailModal } from './MarketDetailModal';
import { MarketListingModal } from './MarketListingModal';

interface DentalMarketViewProps {
  profile: UserProfile;
  isAdmin: boolean;
  onNotice: (message: string) => void;
}

type MarketScope = 'browse' | 'favorites' | 'mine';

function toMillis(ts: { toMillis?: () => number } | null | undefined): number {
  if (!ts || typeof ts.toMillis !== 'function') return 0;
  return ts.toMillis();
}

export function DentalMarketView({ profile, isAdmin, onNotice }: DentalMarketViewProps) {
  const { mt, conditionLabel, categoryLabel } = useMarketI18n();
  const { currency: activeCurrency, convert, formatPrice } = useCurrency();

  const defaultSection: MarketSection =
    profile.role === 'lab' ? 'lab_equipment' : 'clinic_equipment';

  const [section, setSection] = useState<MarketSection>(defaultSection);
  const [scope, setScope] = useState<MarketScope>('browse');
  const [publicListings, setPublicListings] = useState<MarketListing[]>([]);
  const [ownListings, setOwnListings] = useState<MarketListing[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [conditionFilter, setConditionFilter] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [hideSold, setHideSold] = useState(false);
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<MarketListing | null>(null);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);

  useEffect(() => {
    const uid = profile.uid;
    setLoading(true);

    const listingsQuery = isAdmin
      ? query(collection(db, 'marketListings'), limit(120))
      : query(
          collection(db, 'marketListings'),
          where('status', 'in', ['active', 'sold']),
          limit(100),
        );

    const unsubPublic = onSnapshot(
      listingsQuery,
      (snap) => {
        setPublicListings(snap.docs.map((d) => d.data() as MarketListing));
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'marketListings');
      },
    );

    const unsubOwn = isAdmin
      ? () => {}
      : onSnapshot(
          query(
            collection(db, 'marketListings'),
            where('ownerUid', '==', uid),
            limit(60),
          ),
          (snap) => {
            setOwnListings(snap.docs.map((d) => d.data() as MarketListing));
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, 'marketListings_own');
          },
        );

    const unsubFavs = onSnapshot(
      query(collection(db, 'users', uid, 'marketFavorites'), limit(120)),
      (snap) => {
        const next = new Set<string>();
        snap.docs.forEach((d) => {
          const data = d.data() as MarketFavorite;
          next.add(data.listingId || d.id);
        });
        setFavoriteIds(next);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/marketFavorites`);
      },
    );

    return () => {
      unsubPublic();
      unsubOwn();
      unsubFavs();
    };
  }, [profile.uid, isAdmin]);

  const allListings = useMemo(() => {
    const byId = new Map<string, MarketListing>();
    publicListings.forEach((item) => byId.set(item.id, item));
    ownListings.forEach((item) => byId.set(item.id, item));
    return Array.from(byId.values()).sort(
      (a, b) => toMillis(b.createdAt) - toMillis(a.createdAt),
    );
  }, [publicListings, ownListings]);

  const selectedListing = useMemo(
    () => allListings.find((l) => l.id === selectedListingId) || null,
    [allListings, selectedListingId],
  );

  const clinicCount = useMemo(
    () => allListings.filter((l) => l.section === 'clinic_equipment' && (isAdmin || l.status !== 'hidden')).length,
    [allListings, isAdmin],
  );

  const labCount = useMemo(
    () => allListings.filter((l) => l.section === 'lab_equipment' && (isAdmin || l.status !== 'hidden')).length,
    [allListings, isAdmin],
  );

  const categoriesForCurrentSection =
    section === 'lab_equipment' ? MARKET_LAB_CATEGORIES : MARKET_CLINIC_CATEGORIES;

  const availableLocations = useMemo(() => {
    const set = new Set<string>();
    allListings.forEach((l) => {
      if (l.location?.trim()) set.add(l.location.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allListings]);

  const filteredListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minNum = minPrice.trim() ? Number(minPrice) : null;
    const maxNum = maxPrice.trim() ? Number(maxPrice) : null;

    return allListings.filter((item) => {
      if (scope === 'favorites' && !favoriteIds.has(item.id)) return false;
      if (scope === 'mine' && item.ownerUid !== profile.uid) return false;
      if (scope === 'browse' && item.section !== section) return false;
      if (scope === 'browse' && !isAdmin && item.status === 'hidden') return false;
      if (hideSold && item.status === 'sold') return false;
      if (scope === 'browse' && categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }
      if (locationFilter !== 'all' && item.location.trim() !== locationFilter) return false;
      if (conditionFilter !== 'all' && item.condition !== conditionFilter) return false;

      if (minNum !== null && Number.isFinite(minNum)) {
        const converted = convert(item.price, item.currency, activeCurrency);
        if (converted < minNum) return false;
      }
      if (maxNum !== null && Number.isFinite(maxNum)) {
        const converted = convert(item.price, item.currency, activeCurrency);
        if (converted > maxNum) return false;
      }

      if (q) {
        const hay = `${item.title} ${item.brand} ${item.category} ${item.location} ${item.description} ${item.ownerName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    allListings,
    scope,
    favoriteIds,
    profile.uid,
    section,
    isAdmin,
    hideSold,
    categoryFilter,
    locationFilter,
    conditionFilter,
    minPrice,
    maxPrice,
    search,
    convert,
    activeCurrency,
  ]);

  const hasActiveFilters = Boolean(
    search.trim() ||
      categoryFilter !== 'all' ||
      locationFilter !== 'all' ||
      conditionFilter !== 'all' ||
      minPrice.trim() ||
      maxPrice.trim() ||
      hideSold,
  );

  const clearFilters = () => {
    setSearch('');
    setCategoryFilter('all');
    setLocationFilter('all');
    setConditionFilter('all');
    setMinPrice('');
    setMaxPrice('');
    setHideSold(false);
  };

  const handleToggleFavorite = async (listingId: string) => {
    const currentlyFavorited = favoriteIds.has(listingId);
    await toggleMarketFavorite({
      uid: profile.uid,
      listingId,
      currentlyFavorited,
    });
    onNotice(currentlyFavorited ? mt.favoriteRemovedMsg : mt.favoriteAddedMsg);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            {mt.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">{mt.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingListing(null);
            setCreateModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          {mt.postBtn}
        </button>
      </div>

      <div className="bg-amber-50/80 border border-amber-200 rounded-xl px-4 py-2.5 text-xs text-amber-900 flex items-center gap-2.5 leading-relaxed">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
        <span>{mt.policyBanner}</span>
      </div>

      {/* Primary Section Switcher + Scope Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="grid grid-cols-2 sm:inline-flex gap-1 p-1 bg-slate-200/75 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setSection('clinic_equipment');
              setScope('browse');
              setCategoryFilter('all');
            }}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              scope === 'browse' && section === 'clinic_equipment'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{mt.sectionClinic}</span>
            <span className="sm:hidden">{mt.sectionClinicShort}</span>
            <span className="font-mono text-[11px] text-teal-700 tabular-nums">{clinicCount}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSection('lab_equipment');
              setScope('browse');
              setCategoryFilter('all');
            }}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              scope === 'browse' && section === 'lab_equipment'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FlaskConical className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{mt.sectionLab}</span>
            <span className="sm:hidden">{mt.sectionLabShort}</span>
            <span className="font-mono text-[11px] text-teal-700 tabular-nums">{labCount}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setScope('favorites')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              scope === 'favorites'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${scope === 'favorites' ? 'fill-current' : ''}`} />
            {mt.favorites}
            {favoriteIds.size > 0 && (
              <span className="font-mono tabular-nums">({favoriteIds.size})</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setScope('mine')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              scope === 'mine'
                ? 'border-teal-600 bg-teal-50 text-teal-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {mt.allMine}
            <span className="font-mono tabular-nums">
              ({allListings.filter((l) => l.ownerUid === profile.uid).length})
            </span>
          </button>
        </div>
      </div>

      {/* Search & Filter Panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={mt.searchPlaceholder}
              className="w-full ps-9 pe-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:border-teal-600 focus:outline-none"
            />
          </div>

          {scope === 'browse' && (
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:border-teal-600 focus:outline-none md:w-52"
            >
              <option value="all">{mt.allCategories}</option>
              {categoriesForCurrentSection.map((cat) => (
                <option key={cat} value={cat}>
                  {categoryLabel(cat)}
                </option>
              ))}
            </select>
          )}

          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:border-teal-600 focus:outline-none md:w-44"
          >
            <option value="all">{mt.allLocations}</option>
            {availableLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowMoreFilters((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showMoreFilters || conditionFilter !== 'all' || minPrice || maxPrice || hideSold
                ? 'border-teal-600 bg-teal-50 text-teal-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {mt.conditionLabel} &amp; {mt.fieldPrice}
          </button>
        </div>

        {showMoreFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2.5 border-t border-slate-200">
            <select
              value={conditionFilter}
              onChange={(e) => setConditionFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="all">{mt.allConditions}</option>
              {MARKET_CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {conditionLabel(c)}
                </option>
              ))}
            </select>

            <input
              type="number"
              min={0}
              dir="ltr"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder={`${mt.minPrice} (${activeCurrency})`}
              className="px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-white"
            />

            <input
              type="number"
              min={0}
              dir="ltr"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder={`${mt.maxPrice} (${activeCurrency})`}
              className="px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-white"
            />

            <div className="flex items-center justify-between gap-2 px-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hideSold}
                  onChange={(e) => setHideSold(e.target.checked)}
                  className="accent-teal-600 rounded"
                />
                {mt.hideSold}
              </label>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
                >
                  {mt.clearFilters}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Listings Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
            >
              <div className="h-40 bg-slate-200" />
              <div className="p-3.5 space-y-2">
                <div className="h-4 bg-slate-200 rounded w-3/4" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
                <div className="h-5 bg-slate-200 rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredListings.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <Package className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-display text-base font-semibold text-slate-900">
            {mt.noListingsTitle}
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {scope === 'favorites'
              ? mt.noFavorites
              : scope === 'mine'
                ? mt.noMine
                : hasActiveFilters
                  ? mt.noListingsFiltered
                  : mt.noListingsEmpty}
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                {mt.clearFilters}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingListing(null);
                setCreateModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {mt.postBtn}
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            {filteredListings.length} {mt.listingsCountSuffix}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredListings.map((item) => {
              const isFav = favoriteIds.has(item.id);
              const isOwner = item.ownerUid === profile.uid;
              const cover = item.photos?.[0];
              const telHref = sanitizeTelHref(item.phone);
              const waHref = sanitizeWhatsAppHref(
                item.whatsapp || item.phone,
                `${mt.whatsappGreeting} ${item.title}`,
              );

              return (
                <article
                  key={item.id}
                  className={`bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-shadow hover:shadow-sm ${
                    item.status === 'sold' ? 'opacity-85' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedListingId(item.id)}
                    className="relative h-40 bg-slate-50 border-b border-slate-100 w-full overflow-hidden flex items-center justify-center cursor-pointer text-start"
                  >
                    {cover ? (
                      <img
                        src={cover}
                        alt={item.title}
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      <Package className="w-9 h-9 text-slate-300" />
                    )}

                    <div className="absolute top-2 start-2 flex items-center gap-1">
                      {item.status === 'sold' && (
                        <span className="px-1.5 py-0.5 text-[10px] font-semibold text-white bg-slate-900/90 rounded">
                          {mt.soldBadge}
                        </span>
                      )}
                      {item.status === 'hidden' && (
                        <span className="px-1.5 py-0.5 text-[10px] font-semibold text-white bg-rose-700/95 rounded">
                          {mt.hiddenBadge}
                        </span>
                      )}
                      {isOwner && item.status === 'active' && (
                        <span className="px-1.5 py-0.5 text-[10px] font-semibold text-white bg-teal-700/90 rounded">
                          {mt.yourListingBadge}
                        </span>
                      )}
                    </div>

                    {item.photos.length > 1 && (
                      <span className="absolute bottom-2 end-2 inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono font-medium text-white bg-slate-900/70 rounded">
                        <ImageIcon className="w-3 h-3" />
                        {item.photos.length}
                      </span>
                    )}
                  </button>

                  <div className="p-3.5 flex-1 flex flex-col gap-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-500 truncate">
                          {categoryLabel(item.category)}
                          {item.brand ? ` · ${item.brand}` : ''}
                        </p>
                        <button
                          type="button"
                          onClick={() => setSelectedListingId(item.id)}
                          className="font-display text-sm font-semibold text-slate-900 hover:text-teal-700 line-clamp-2 text-start mt-0.5 cursor-pointer"
                        >
                          {item.title}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleToggleFavorite(item.id)}
                        className={`p-1.5 rounded-lg shrink-0 transition-colors cursor-pointer ${
                          isFav
                            ? 'text-rose-600 bg-rose-50'
                            : 'text-slate-400 hover:text-rose-600 hover:bg-slate-50'
                        }`}
                        aria-label={mt.favorites}
                      >
                        <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <p
                          className="font-mono text-lg font-bold text-slate-900 tabular-nums"
                          dir="ltr"
                        >
                          {item.price.toLocaleString('en-US')} {item.currency}
                        </p>
                        {activeCurrency !== item.currency && (
                          <p
                            className="font-mono text-[11px] text-slate-500 tabular-nums"
                            dir="ltr"
                          >
                            ≈ {formatPrice(item.price, item.currency)}
                          </p>
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded whitespace-nowrap">
                        {conditionLabel(item.condition)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{item.location}</span>
                      </span>
                      <span className="font-mono text-[11px] shrink-0">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>

                    <div className="mt-auto pt-3 border-t border-slate-100 flex items-center gap-2">
                      {telHref && (
                        <a
                          href={telHref}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5 shrink-0" />
                          {mt.callBtn}
                        </a>
                      )}
                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                          {mt.whatsappBtn}
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedListingId(item.id)}
                        className="px-2.5 py-2 text-xs font-medium text-teal-700 hover:bg-teal-50 rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        {mt.detailsBtn}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {(createModalOpen || editingListing) && (
        <MarketListingModal
          profile={profile}
          defaultSection={section}
          editingListing={editingListing}
          onClose={() => {
            setCreateModalOpen(false);
            setEditingListing(null);
          }}
          onSaved={(msg, targetSection) => {
            setSection(targetSection);
            if (scope === 'favorites') setScope('browse');
            onNotice(msg);
          }}
        />
      )}

      {selectedListing && (
        <MarketDetailModal
          listing={selectedListing}
          profile={profile}
          isAdmin={isAdmin}
          isFavorite={favoriteIds.has(selectedListing.id)}
          onToggleFavorite={(id) => void handleToggleFavorite(id)}
          onEdit={(item) => {
            setSelectedListingId(null);
            setEditingListing(item);
          }}
          onClose={() => setSelectedListingId(null)}
          onNotice={onNotice}
        />
      )}
    </div>
  );
}
