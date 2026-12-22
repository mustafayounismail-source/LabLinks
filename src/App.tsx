import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  Bell,
  Briefcase,
  ClipboardList,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserCog,
  X,
} from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import {
  checkEmailAdminStatus,
  ensureConversation,
  markNotificationRead,
} from './lib/firestoreActions';
import { useI18n } from './lib/i18n';
import {
  ADMIN_EMAIL,
  formatRelativeTime,
  type AppNotification,
  type AppTab,
  type Conversation,
  type DentalClinic,
  type DentalLab,
  type LabOrder,
  type Region,
  type RestorationType,
  type UserProfile,
} from './types/models';
import { AccountProfileModal } from './components/AccountProfileModal';
import { AdminDashboardView } from './components/AdminDashboardView';
import { BrandMark } from './components/BrandMark';
import { CurrencySwitcher } from './components/CurrencySwitcher';
import { DentalMarketView } from './components/DentalMarketView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { JobsView } from './components/JobsView';
import { LabProfileView } from './components/LabProfileView';
import { LabsDirectoryView } from './components/LabsDirectoryView';
import { LandingAuth } from './components/LandingAuth';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { MessagesView } from './components/MessagesView';
import { NotificationsView } from './components/NotificationsView';
import { OnboardingModal } from './components/OnboardingModal';
import { OrderDetailDrawer } from './components/OrderDetailDrawer';
import { OrderModal } from './components/OrderModal';
import { OrdersView } from './components/OrdersView';
import { OverviewView } from './components/OverviewView';
import { ToastShelf, type ToastItem } from './components/ToastShelf';
import { VerifyEmailScreen } from './components/VerifyEmailScreen';

function getMillis(ts: { toMillis?: () => number } | null | undefined): number {
  if (!ts || typeof ts.toMillis !== 'function') return 0;
  return ts.toMillis();
}

function DentBridgeWorkspace() {
  const { t } = useI18n();
  useEffect(() => {
    // Use Firebase's default English template for better deliverability on Yahoo/Outlook free tier
    auth.languageCode = 'en';
  }, []);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [isAdminGrant, setIsAdminGrant] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [emailVerifiedOverride, setEmailVerifiedOverride] = useState(false);
  const [initialVerifyNotice, setInitialVerifyNotice] = useState<{
    kind: 'success' | 'warn' | 'error';
    text: string;
  } | null>(null);

  const [regions, setRegions] = useState<Region[]>([]);
  const [regionsLoaded, setRegionsLoaded] = useState(false);
  const [labs, setLabs] = useState<DentalLab[]>([]);
  const [clinics, setClinics] = useState<DentalClinic[]>([]);
  const [orders, setOrders] = useState<LabOrder[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);

  const [orderTargetLab, setOrderTargetLab] = useState<DentalLab | null>(null);
  const [orderInitialRestoration, setOrderInitialRestoration] = useState<RestorationType | undefined>(undefined);
  const [selectedLabId, setSelectedLabId] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const initialNotifLoadDoneRef = useRef(false);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `tst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 5500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setProfile(null);
        setIsAdminGrant(false);
        setRegions([]);
        setRegionsLoaded(false);
        setLabs([]);
        setClinics([]);
        setOrders([]);
        setConversations([]);
        setNotifications([]);
        setAllUsers([]);
        setAccountModalOpen(false);
        setEmailVerifiedOverride(false);
        seenNotifIdsRef.current.clear();
        initialNotifLoadDoneRef.current = false;
      }
    });
    return unsub;
  }, []);

  const isEmailVerified = Boolean(firebaseUser?.emailVerified || emailVerifiedOverride);

  useEffect(() => {
    if (!authReady || !firebaseUser || !isEmailVerified) {
      setProfileLoading(false);
      return;
    }

    let cancelled = false;
    setProfileLoading(true);

    const run = async () => {
      try {
        const hasAdminDoc = await checkEmailAdminStatus(firebaseUser.uid);
        const isBootstrapped =
          (firebaseUser.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase();
        const admin = hasAdminDoc || isBootstrapped;
        if (!cancelled) setIsAdminGrant(admin);

        const userRef = doc(db, 'users', firebaseUser.uid);
        const snap = await getDoc(userRef);
        if (cancelled) return;

        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile(data);
        } else if (admin) {
          const adminProfile: Omit<UserProfile, 'createdAt' | 'updatedAt'> & {
            createdAt: ReturnType<typeof serverTimestamp>;
            updatedAt: ReturnType<typeof serverTimestamp>;
          } = {
            uid: firebaseUser.uid,
            email: (firebaseUser.email || '').slice(0, 160),
            displayName: (firebaseUser.displayName || 'Platform Admin').slice(0, 100),
            role: 'admin',
            regionId: '',
            regionName: '',
            organizationId: '',
            organizationName: 'LabLinks Platform Admin',
            phone: '',
            onboarded: true,
            isActive: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, adminProfile);
          if (!cancelled) {
            setProfile({ ...adminProfile, createdAt: null, updatedAt: null });
          }
        } else {
          setProfile(null);
        }
      } catch (err) {
        if (!cancelled) {
          handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser?.uid, isEmailVerified]);

  const effectiveIsAdmin = Boolean(
    isEmailVerified && (profile?.role === 'admin' || isAdminGrant),
  );

  useEffect(() => {
    if (!authReady || !firebaseUser || !isEmailVerified) return;

    const regQuery = effectiveIsAdmin
      ? query(collection(db, 'regions'), limit(50))
      : query(collection(db, 'regions'), where('isActive', '==', true), limit(50));

    setRegionsLoaded(false);
    const unsubReg = onSnapshot(
      regQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as Region)
          .sort((a, b) => a.name.localeCompare(b.name));
        setRegions(list);
        setRegionsLoaded(true);
      },
      (err) => {
        setRegionsLoaded(true);
        handleFirestoreError(err, OperationType.LIST, 'regions');
      },
    );

    return () => {
      unsubReg();
    };
  }, [authReady, firebaseUser?.uid, isEmailVerified, effectiveIsAdmin]);

  useEffect(() => {
    if (!authReady || !firebaseUser || !isEmailVerified || !profile?.onboarded) {
      setLabs([]);
      return;
    }

    const labQuery = effectiveIsAdmin
      ? query(collection(db, 'labs'), limit(100))
      : profile.role === 'lab'
        ? query(collection(db, 'labs'), where('ownerUid', '==', firebaseUser.uid), limit(10))
        : query(collection(db, 'labs'), where('isActive', '==', true), limit(100));

    const unsubLabs = onSnapshot(
      labQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as DentalLab)
          .sort((a, b) => Number(b.isVerified) - Number(a.isVerified) || a.name.localeCompare(b.name));
        setLabs(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'labs');
      },
    );

    return () => {
      unsubLabs();
    };
  }, [authReady, firebaseUser?.uid, isEmailVerified, effectiveIsAdmin, profile?.onboarded, profile?.role]);

  useEffect(() => {
    if (!authReady || !firebaseUser || !isEmailVerified || !profile?.onboarded) return;
    const uid = firebaseUser.uid;
    const role = profile.role;

    const ordersQuery = effectiveIsAdmin
      ? query(collection(db, 'orders'), limit(100))
      : role === 'lab'
        ? query(collection(db, 'orders'), where('labOwnerUid', '==', uid), limit(100))
        : query(collection(db, 'orders'), where('clinicUid', '==', uid), limit(100));

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as LabOrder)
          .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
        setOrders(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'orders');
      },
    );

    const convQuery = effectiveIsAdmin
      ? query(collection(db, 'conversations'), limit(100))
      : role === 'lab'
        ? query(collection(db, 'conversations'), where('labOwnerUid', '==', uid), limit(100))
        : query(collection(db, 'conversations'), where('clinicUid', '==', uid), limit(100));

    const unsubConvs = onSnapshot(
      convQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as Conversation)
          .sort((a, b) => getMillis(b.lastMessageAt) - getMillis(a.lastMessageAt));
        setConversations(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'conversations');
      },
    );

    const notifQuery = query(
      collection(db, 'notifications'),
      where('recipientUid', '==', uid),
      limit(60),
    );

    const unsubNotifs = onSnapshot(
      notifQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as AppNotification)
          .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
        setNotifications(list);

        if (!initialNotifLoadDoneRef.current) {
          list.forEach((n) => seenNotifIdsRef.current.add(n.id));
          initialNotifLoadDoneRef.current = true;
          return;
        }

        list.forEach((n) => {
          if (!seenNotifIdsRef.current.has(n.id)) {
            seenNotifIdsRef.current.add(n.id);
            if (!n.isRead) {
              pushToast({
                title: n.title,
                body: n.body,
                onClick: () => {
                  void markNotificationRead(n.id, true);
                  setActiveTab(n.linkTab);
                  if (n.linkTab === 'orders' && n.targetId) {
                    setSelectedOrderId(n.targetId);
                  } else if (n.linkTab === 'messages' && n.targetId) {
                    setActiveConversationId(n.targetId);
                  }
                },
              });
            }
          }
        });
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'notifications');
      },
    );

    return () => {
      unsubOrders();
      unsubConvs();
      unsubNotifs();
    };
  }, [authReady, firebaseUser?.uid, isEmailVerified, profile?.onboarded, profile?.role, effectiveIsAdmin, pushToast]);

  useEffect(() => {
    if (!authReady || !isEmailVerified || !effectiveIsAdmin) return;

    const unsubClinics = onSnapshot(
      query(collection(db, 'clinics'), limit(100)),
      (snap) => {
        setClinics(snap.docs.map((d) => d.data() as DentalClinic));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'clinics');
      },
    );

    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), limit(100)),
      (snap) => {
        setAllUsers(snap.docs.map((d) => d.data() as UserProfile));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'users');
      },
    );

    return () => {
      unsubClinics();
      unsubUsers();
    };
  }, [authReady, firebaseUser?.uid, isEmailVerified, effectiveIsAdmin]);

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications],
  );

  const unreadMessages = useMemo(() => {
    if (!profile) return 0;
    return conversations.reduce((acc, c) => {
      return acc + (profile.uid === c.clinicUid ? c.clinicUnread : c.labUnread);
    }, 0);
  }, [conversations, profile]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId],
  );

  const selectedLab = useMemo(
    () => labs.find((l) => l.id === selectedLabId) || null,
    [labs, selectedLabId],
  );

  const myOwnedLab = useMemo(() => {
    if (!profile) return null;
    return (
      labs.find((l) => l.id === profile.organizationId) ||
      labs.find((l) => l.ownerUid === profile.uid) ||
      null
    );
  }, [labs, profile]);

  const openLabProfile = useCallback(
    (lab: DentalLab) => {
      if (profile?.role === 'lab' && lab.ownerUid !== profile.uid) return;
      setSelectedLabId(lab.id);
      setActiveTab('labs');
    },
    [profile?.role, profile?.uid],
  );

  const openOrderModal = useCallback((lab: DentalLab, restorationType?: RestorationType) => {
    setOrderTargetLab(lab);
    setOrderInitialRestoration(restorationType);
  }, []);

  const handleSignOut = async () => {
    await signOut(auth);
    setSelectedLabId(null);
    setActiveTab('overview');
  };

  const handleMessageLab = async (lab: DentalLab) => {
    if (!profile) return;
    const convId = await ensureConversation({ profile, lab });
    setSelectedLabId(null);
    setActiveConversationId(convId);
    setActiveTab('messages');
  };

  const handleMessageFromOrder = async (order: LabOrder) => {
    if (!profile) return;
    const lab = labs.find((l) => l.id === order.labId) || {
      id: order.labId,
      ownerUid: order.labOwnerUid,
      name: order.labName,
      regionId: order.regionId,
      regionName: order.regionName,
      city: '',
      licenseNumber: '',
      specialties: [],
      turnaroundDays: 5,
      startingPrice: 120,
      currency: 'USD',
      description: '',
      imageKey: 'none' as const,
      isVerified: true,
      isActive: true,
    };
    const convId = await ensureConversation({
      profile,
      lab,
      orderId: order.id,
      orderNumber: order.orderNumber,
    });
    setSelectedOrderId(null);
    setActiveConversationId(convId);
    setActiveTab('messages');
  };

  const handleOpenNotification = (n: AppNotification) => {
    if (!n.isRead) void markNotificationRead(n.id, true);
    setNotifPopoverOpen(false);
    if (profile?.role === 'lab' && n.linkTab === 'labs') {
      if (myOwnedLab) {
        setSelectedLabId(myOwnedLab.id);
      } else {
        setSelectedLabId(null);
        setActiveTab('overview');
      }
      return;
    }
    setActiveTab(n.linkTab);
    if (n.linkTab === 'orders' && n.targetId) {
      setSelectedOrderId(n.targetId);
    } else if (n.linkTab === 'messages' && n.targetId) {
      setActiveConversationId(n.targetId);
    }
  };

  if (!authReady || (isEmailVerified && profileLoading)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <BrandMark />
          <p className="text-sm text-slate-500">{t.common.loadingWorkspace}</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <>
        <LandingAuth
          onAuthNotice={(msg) => pushToast({ title: 'LabLinks', body: msg })}
          onVerifyStatus={(notice) => setInitialVerifyNotice(notice)}
        />
        <ToastShelf toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (!isEmailVerified) {
    return (
      <VerifyEmailScreen
        user={firebaseUser}
        initialNotice={initialVerifyNotice}
        onVerified={() => {
          setInitialVerifyNotice(null);
          setEmailVerifiedOverride(true);
        }}
        onSignOut={() => {
          setInitialVerifyNotice(null);
          void handleSignOut();
        }}
      />
    );
  }

  if (!profile || !profile.onboarded) {
    return (
      <OnboardingModal
        uid={firebaseUser.uid}
        email={firebaseUser.email || ''}
        defaultName={firebaseUser.displayName || ''}
        regions={regions}
        regionsLoading={!regionsLoaded}
        onComplete={(created) => {
          setProfile(created);
          pushToast({
            title: created.organizationName,
            body: created.regionName,
          });
        }}
        onSignOut={handleSignOut}
      />
    );
  }

  const navItems: {
    key: AppTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { key: 'overview', label: t.nav.overview, icon: LayoutDashboard },
    ...(profile.role !== 'lab'
      ? [{ key: 'labs' as AppTab, label: t.nav.labs, icon: FlaskConical }]
      : []),
    { key: 'orders', label: t.nav.orders, icon: ClipboardList },
    {
      key: 'messages',
      label: t.nav.messages,
      icon: MessageSquare,
      badge: unreadMessages > 0 ? unreadMessages : undefined,
    },
    {
      key: 'notifications',
      label: t.nav.notifications,
      icon: Bell,
      badge: unreadNotifications > 0 ? unreadNotifications : undefined,
    },
    ...(effectiveIsAdmin
      ? [{ key: 'admin' as AppTab, label: t.nav.admin, icon: ShieldCheck }]
      : []),
  ];

  const activeLabel = selectedLab
    ? selectedLab.name
    : activeTab === 'market'
      ? t.nav.market
      : activeTab === 'jobs'
        ? t.nav.jobs
        : navItems.find((i) => i.key === activeTab)?.label || t.nav.overview;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="hidden lg:flex lg:flex-col w-64 bg-white border-e border-slate-200 shrink-0 sticky top-0 h-screen">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center">
          <BrandMark />
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto clean-scroll">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key && !(item.key === 'labs' && selectedLabId === myOwnedLab?.id && profile.role === 'lab');
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setSelectedLabId(null);
                  setActiveTab(item.key);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="font-mono text-[11px] font-semibold text-teal-700 tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          {profile.role === 'lab' && myOwnedLab && (
            <button
              type="button"
              onClick={() => openLabProfile(myOwnedLab)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                selectedLabId === myOwnedLab.id
                  ? 'bg-teal-50 text-teal-800'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Store className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.nav.myLab}</span>
            </button>
          )}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {profile.displayName}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {profile.role === 'admin'
                ? t.common.admin
                : `${profile.organizationName || profile.role}`}
            </p>
            {profile.regionName && (
              <p className="text-xs text-teal-700 mt-0.5 truncate">{profile.regionName}</p>
            )}
          </div>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setAccountModalOpen(true)}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <UserCog className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.account.editProfileBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 rtl:rotate-180 shrink-0" />
              {t.common.signOut}
            </button>
          </div>
        </div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-slate-950/40 flex">
          <div className="w-64 bg-white h-full border-e border-slate-200 flex flex-col">
            <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
              <BrandMark />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setSelectedLabId(null);
                      setActiveTab(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg cursor-pointer ${
                      active ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="font-mono text-[11px] font-semibold text-teal-700">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
              {profile.role === 'lab' && myOwnedLab && (
                <button
                  type="button"
                  onClick={() => {
                    openLabProfile(myOwnedLab);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg cursor-pointer ${
                    selectedLabId === myOwnedLab.id
                      ? 'bg-teal-50 text-teal-800'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Store className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t.nav.myLab}</span>
                </button>
              )}
            </nav>
            <div className="p-4 border-t border-slate-200 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAccountModalOpen(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <UserCog className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.account.editProfileBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <LogOut className="w-4 h-4 rtl:rotate-180 shrink-0" />
                {t.common.signOut}
              </button>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                LabLinks
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-display font-semibold text-slate-900 truncate">
                {activeLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() => {
                setSelectedLabId(null);
                setActiveTab('market');
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'market' && !selectedLab
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100'
              }`}
              aria-current={activeTab === 'market' && !selectedLab ? 'page' : undefined}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span dir="ltr">{t.nav.market}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedLabId(null);
                setActiveTab('jobs');
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'jobs' && !selectedLab
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
              aria-current={activeTab === 'jobs' && !selectedLab ? 'page' : undefined}
            >
              <Briefcase className="w-4 h-4 shrink-0" />
              <span>{t.nav.jobs}</span>
            </button>
            <CurrencySwitcher compact />
            <LanguageSwitcher compact />
            <button
              type="button"
              onClick={() => setNotifPopoverOpen((v) => !v)}
              className="relative inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              aria-label={t.common.alerts}
            >
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">{t.common.alerts}</span>
              {unreadNotifications > 0 && (
                <span className="font-mono text-[11px] font-semibold text-teal-700 tabular-nums">
                  ({unreadNotifications})
                </span>
              )}
            </button>

            {notifPopoverOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setNotifPopoverOpen(false)}
                />
                <div className="fixed sm:absolute end-4 sm:end-0 top-16 sm:top-12 z-40 w-[calc(100vw-2rem)] sm:w-80 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                    <p className="font-display text-sm font-semibold text-slate-900">
                      {t.notifications.recentAlerts}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifPopoverOpen(false);
                        setActiveTab('notifications');
                      }}
                      className="text-xs font-medium text-teal-700 cursor-pointer"
                    >
                      {t.overview.viewAll}
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto clean-scroll divide-y divide-slate-200">
                    {notifications.length === 0 ? (
                      <p className="p-5 text-xs text-slate-500 text-center">
                        {t.notifications.noAlertsYet}
                      </p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleOpenNotification(n)}
                          className={`w-full text-start p-3.5 hover:bg-slate-50 transition-colors cursor-pointer ${
                            n.isRead ? '' : 'bg-teal-50/40'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span className={n.isRead ? '' : 'text-teal-700 font-semibold'}>
                              {n.isRead ? t.common.read : t.common.new}
                            </span>
                            <span className="font-mono tabular-nums">
                              {formatRelativeTime(n.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-slate-900 mt-0.5 truncate">
                            {n.title}
                          </p>
                          <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">
                            {n.body}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {selectedLab ? (
            <LabProfileView
              lab={selectedLab}
              profile={profile}
              onBack={() => setSelectedLabId(null)}
              onOrderLab={openOrderModal}
              onMessageLab={handleMessageLab}
              onNotice={(message) => pushToast({ title: selectedLab.name, body: message })}
            />
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewView
                  profile={profile}
                  regions={regions}
                  labs={labs}
                  orders={orders}
                  notifications={notifications}
                  unreadMessages={unreadMessages}
                  onNavigate={(tab) => {
                    setSelectedLabId(null);
                    setActiveTab(tab);
                  }}
                  onSelectOrder={(o) => setSelectedOrderId(o.id)}
                  onViewLab={openLabProfile}
                  onOrderLab={(lab) => openOrderModal(lab)}
                  onOpenNotification={handleOpenNotification}
                />
              )}

              {activeTab === 'labs' && profile.role !== 'lab' && (
                <LabsDirectoryView
                  profile={profile}
                  regions={regions}
                  labs={labs}
                  onViewLab={openLabProfile}
                  onOrderLab={(lab) => openOrderModal(lab)}
                  onMessageLab={handleMessageLab}
                  onGoToAdmin={() => setActiveTab('admin')}
                />
              )}

              {activeTab === 'labs' && profile.role === 'lab' && (
                <OverviewView
                  profile={profile}
                  regions={regions}
                  labs={labs}
                  orders={orders}
                  notifications={notifications}
                  unreadMessages={unreadMessages}
                  onNavigate={(tab) => {
                    setSelectedLabId(null);
                    setActiveTab(tab === 'labs' ? 'overview' : tab);
                  }}
                  onSelectOrder={(o) => setSelectedOrderId(o.id)}
                  onViewLab={openLabProfile}
                  onOrderLab={(lab) => openOrderModal(lab)}
                  onOpenNotification={handleOpenNotification}
                />
              )}

              {activeTab === 'market' && (
                <DentalMarketView
                  profile={profile}
                  isAdmin={effectiveIsAdmin}
                  onNotice={(message) => pushToast({ title: t.nav.market, body: message })}
                />
              )}

              {activeTab === 'jobs' && (
                <JobsView
                  profile={profile}
                  isAdmin={effectiveIsAdmin}
                  onNotice={(message) => pushToast({ title: t.nav.jobs, body: message })}
                />
              )}

              {activeTab === 'orders' && (
                <OrdersView
                  profile={profile}
                  orders={orders}
                  labs={labs}
                  onSelectOrder={(o) => setSelectedOrderId(o.id)}
                  onBrowseLabs={() => {
                    setSelectedLabId(null);
                    setActiveTab('labs');
                  }}
                />
              )}

              {activeTab === 'messages' && (
                <MessagesView
                  profile={profile}
                  conversations={conversations}
                  activeConversationId={activeConversationId}
                  onSelectConversation={(id) => setActiveConversationId(id)}
                  onBrowseLabs={() => {
                    setSelectedLabId(null);
                    setActiveTab('labs');
                  }}
                />
              )}

              {activeTab === 'notifications' && (
                <NotificationsView
                  notifications={notifications}
                  onOpenNotification={handleOpenNotification}
                />
              )}

              {activeTab === 'admin' && effectiveIsAdmin && (
                <AdminDashboardView
                  profile={profile}
                  regions={regions}
                  labs={labs}
                  clinics={clinics}
                  orders={orders}
                  users={allUsers}
                  onSelectOrder={(o) => setSelectedOrderId(o.id)}
                  onViewLab={openLabProfile}
                  onNotice={(message) => pushToast({ title: t.common.admin, body: message })}
                />
              )}
            </>
          )}
        </main>
      </div>

      {orderTargetLab && (
        <OrderModal
          profile={profile}
          lab={orderTargetLab}
          initialRestorationType={orderInitialRestoration}
          onClose={() => {
            setOrderTargetLab(null);
            setOrderInitialRestoration(undefined);
          }}
          onCreated={(orderId) => {
            setOrderTargetLab(null);
            setOrderInitialRestoration(undefined);
            setSelectedLabId(null);
            setActiveTab('orders');
            setSelectedOrderId(orderId);
            pushToast({
              title: t.orderModal.submitBtn,
              body: t.orderDrawer.savedFeedback,
            });
          }}
        />
      )}

      {selectedOrder && (
        <OrderDetailDrawer
          order={selectedOrder}
          labCurrency={labs.find((l) => l.id === selectedOrder.labId)?.currency || 'USD'}
          profile={profile}
          onClose={() => setSelectedOrderId(null)}
          onMessagePartner={handleMessageFromOrder}
        />
      )}

      {accountModalOpen && profile && (
        <AccountProfileModal
          profile={profile}
          onClose={() => setAccountModalOpen(false)}
          onUpdated={(partial) =>
            setProfile((prev) => (prev ? { ...prev, ...partial } : prev))
          }
          onNotice={(message) => pushToast({ title: t.account.modalTitle, body: message })}
        />
      )}

      <ToastShelf toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DentBridgeWorkspace />
    </ErrorBoundary>
  );
}
