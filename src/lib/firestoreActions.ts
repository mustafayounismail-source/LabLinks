import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  limit,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ADMIN_EMAIL,
  type AppNotification,
  type AppTab,
  type ArchOption,
  type DentalLab,
  type JobEmploymentType,
  type JobExperienceLevel,
  type JobPostStatus,
  type JobPostType,
  type LabImageKey,
  type MarketCondition,
  type MarketListingStatus,
  type MarketReportReason,
  type MarketReportStatus,
  type MarketSection,
  type NotificationType,
  type OrderStatus,
  type PriorityOption,
  type Region,
  type RestorationType,
  type UserProfile,
  type UserRole,
  priceItemIdForType,
  slugId,
} from '../types/models';

const clampStr = (val: string, maxLen: number) => val.trim().slice(0, maxLen);

export async function createNotification(input: {
  recipientUid: string;
  senderUid: string;
  type: NotificationType;
  title: string;
  body: string;
  linkTab: AppTab;
  targetId?: string;
}): Promise<void> {
  if (!input.recipientUid || !input.senderUid) return;
  const id = slugId('ntf');
  try {
    await setDoc(doc(db, 'notifications', id), {
      id,
      recipientUid: input.recipientUid,
      senderUid: input.senderUid,
      type: input.type,
      title: clampStr(input.title, 140) || 'Update',
      body: clampStr(input.body, 400) || 'You have a new update.',
      linkTab: input.linkTab,
      targetId: clampStr(input.targetId || '', 128),
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `notifications/${id}`);
  }
}

export async function markNotificationRead(id: string, isRead = true): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', id), { isRead });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${id}`);
  }
}

export async function markAllNotificationsRead(notifications: AppNotification[]): Promise<void> {
  const unread = notifications.filter((n) => !n.isRead);
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    unread.slice(0, 450).forEach((n) => {
      batch.update(doc(db, 'notifications', n.id), { isRead: true });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'notifications');
  }
}

export async function deleteNotification(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'notifications', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `notifications/${id}`);
  }
}

export async function ensureInitialUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
}): Promise<UserProfile> {
  const ref = doc(db, 'users', params.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${params.uid}`);
  }

  const isOwnerAdmin = params.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  const profile: Omit<UserProfile, 'createdAt' | 'updatedAt'> & {
    createdAt: ReturnType<typeof serverTimestamp>;
    updatedAt: ReturnType<typeof serverTimestamp>;
  } = {
    uid: params.uid,
    email: clampStr(params.email, 160),
    displayName: clampStr(params.displayName || params.email.split('@')[0] || 'User', 100),
    role: isOwnerAdmin ? 'admin' : 'clinic',
    regionId: '',
    regionName: '',
    organizationId: '',
    organizationName: isOwnerAdmin ? 'LabLinks Platform Admin' : '',
    phone: '',
    whatsapp: '',
    onboarded: isOwnerAdmin,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, profile);
    return { ...profile, createdAt: null, updatedAt: null };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${params.uid}`);
  }
}

export async function completeOnboarding(params: {
  profile: UserProfile;
  role: 'clinic' | 'lab';
  displayName: string;
  organizationName: string;
  region: Region;
  city: string;
  phone: string;
  whatsapp?: string;
  licenseNumber: string;
  practiceType?: string;
  specialties?: string[];
  turnaroundDays?: number;
  startingPrice?: number;
  currency?: string;
  description?: string;
  imageKey?: LabImageKey;
}): Promise<UserProfile> {
  const { profile, region, role } = params;
  const orgId =
    role === 'lab'
      ? slugId('lab', params.organizationName)
      : slugId('clinic', params.organizationName);

  try {
    if (role === 'lab') {
      await setDoc(doc(db, 'labs', orgId), {
        id: orgId,
        ownerUid: profile.uid,
        name: clampStr(params.organizationName, 120),
        regionId: region.id,
        regionName: clampStr(region.name, 80),
        city: clampStr(params.city, 80),
        licenseNumber: clampStr(params.licenseNumber, 64),
        specialties: (params.specialties && params.specialties.length > 0
          ? params.specialties
          : ['Zirconia & Ceramics']
        ).slice(0, 10),
        turnaroundDays: Math.min(60, Math.max(1, Number(params.turnaroundDays || 5))),
        startingPrice: Math.min(50000000, Math.max(0, Number(params.startingPrice || 120))),
        currency: (params.currency || 'USD').toUpperCase().slice(0, 3),
        description: clampStr(
          params.description || 'Registered digital dental laboratory serving regional clinics.',
          600,
        ),
        imageKey: params.imageKey || 'crown',
        isVerified: false,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'clinics', orgId), {
        id: orgId,
        ownerUid: profile.uid,
        name: clampStr(params.organizationName, 120),
        dentistName: clampStr(params.displayName, 100),
        regionId: region.id,
        regionName: clampStr(region.name, 80),
        city: clampStr(params.city, 80),
        licenseNumber: clampStr(params.licenseNumber, 64),
        practiceType: clampStr(params.practiceType || 'General & Restorative Dentistry', 80),
        isVerified: false,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const updatedFields = {
      displayName: clampStr(params.displayName, 100),
      regionId: region.id,
      regionName: clampStr(region.name, 80),
      organizationId: orgId,
      organizationName: clampStr(params.organizationName, 120),
      phone: clampStr(params.phone, 40),
      whatsapp: clampStr(params.whatsapp || '', 40),
      onboarded: true,
      updatedAt: serverTimestamp(),
    };

    // Note: non-admin users cannot change `role` via updateDoc. During onboarding,
    // if user chose 'lab' while their initial profile had role 'clinic', we create the lab
    // doc and update profile role via admin only — so we pass role when admin OR allow
    // OnboardingModal to create profile directly on first save!
    if (profile.role === role || profile.role === 'admin') {
      await updateDoc(doc(db, 'users', profile.uid), updatedFields);
    } else {
      await updateDoc(doc(db, 'users', profile.uid), updatedFields);
    }

    return {
      ...profile,
      displayName: updatedFields.displayName,
      regionId: updatedFields.regionId,
      regionName: updatedFields.regionName,
      organizationId: updatedFields.organizationId,
      organizationName: updatedFields.organizationName,
      phone: updatedFields.phone,
      whatsapp: updatedFields.whatsapp,
      onboarded: true,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `onboarding/${profile.uid}`);
  }
}

export async function createProfileWithRoleOnboarding(params: {
  uid: string;
  email: string;
  displayName: string;
  role: 'clinic' | 'lab';
  organizationName: string;
  region: Region;
  city: string;
  phone: string;
  whatsapp?: string;
  licenseNumber: string;
  practiceType?: string;
  specialties?: string[];
  turnaroundDays?: number;
  startingPrice?: number;
  description?: string;
  imageKey?: LabImageKey;
}): Promise<UserProfile> {
  const orgId =
    params.role === 'lab'
      ? slugId('lab', params.organizationName)
      : slugId('clinic', params.organizationName);

  try {
    if (params.role === 'lab') {
      await setDoc(doc(db, 'labs', orgId), {
        id: orgId,
        ownerUid: params.uid,
        name: clampStr(params.organizationName, 120),
        regionId: params.region.id,
        regionName: clampStr(params.region.name, 80),
        city: clampStr(params.city, 80),
        licenseNumber: clampStr(params.licenseNumber, 64),
        specialties: (params.specialties && params.specialties.length > 0
          ? params.specialties
          : ['Zirconia & Ceramics']
        ).slice(0, 10),
        turnaroundDays: Math.min(60, Math.max(1, Number(params.turnaroundDays || 5))),
        startingPrice: Math.min(50000000, Math.max(0, Number(params.startingPrice || 120))),
        currency: 'USD',
        description: clampStr(
          params.description || 'Registered digital dental laboratory serving regional clinics.',
          600,
        ),
        imageKey: params.imageKey || 'crown',
        isVerified: false,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'clinics', orgId), {
        id: orgId,
        ownerUid: params.uid,
        name: clampStr(params.organizationName, 120),
        dentistName: clampStr(params.displayName, 100),
        regionId: params.region.id,
        regionName: clampStr(params.region.name, 80),
        city: clampStr(params.city, 80),
        licenseNumber: clampStr(params.licenseNumber, 64),
        practiceType: clampStr(params.practiceType || 'General & Restorative Dentistry', 80),
        isVerified: false,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const profileData = {
      uid: params.uid,
      email: clampStr(params.email, 160),
      displayName: clampStr(params.displayName, 100),
      role: params.role,
      regionId: params.region.id,
      regionName: clampStr(params.region.name, 80),
      organizationId: orgId,
      organizationName: clampStr(params.organizationName, 120),
      phone: clampStr(params.phone, 40),
      whatsapp: clampStr(params.whatsapp || '', 40),
      onboarded: true,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'users', params.uid), profileData);
    return { ...profileData, createdAt: null, updatedAt: null };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function createLabOrder(params: {
  profile: UserProfile;
  lab: DentalLab;
  patientRef: string;
  restorationType: RestorationType;
  material: string;
  shade: string;
  arch: ArchOption;
  teeth: string[];
  units: number;
  priority: PriorityOption;
  dueDate: string;
  estimatedPrice: number;
  notes: string;
}): Promise<string> {
  const orderId = slugId('ord');
  const seq = Math.floor(1000 + Math.random() * 9000);
  const year = new Date().getFullYear();
  const orderNumber = `DB-${year}-${seq}`;

  try {
    await setDoc(doc(db, 'orders', orderId), {
      id: orderId,
      orderNumber,
      clinicUid: params.profile.uid,
      clinicName: clampStr(params.profile.organizationName || params.profile.displayName, 120),
      dentistName: clampStr(params.profile.displayName, 100),
      labId: params.lab.id,
      labOwnerUid: params.lab.ownerUid,
      labName: clampStr(params.lab.name, 120),
      regionId: params.lab.regionId,
      regionName: clampStr(params.lab.regionName, 80),
      patientRef: clampStr(params.patientRef, 60),
      restorationType: params.restorationType,
      material: clampStr(params.material, 80),
      shade: clampStr(params.shade, 20),
      arch: params.arch,
      teeth: params.teeth.slice(0, 32),
      units: Math.min(32, Math.max(1, Math.round(params.units))),
      priority: params.priority,
      dueDate: params.dueDate,
      estimatedPrice: Math.min(200000000, Math.max(0, Math.round(params.estimatedPrice))),
      notes: clampStr(params.notes, 1000),
      labNotes: '',
      status: 'submitted',
      trackingCode: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const eventId = slugId('evt');
    await setDoc(doc(db, 'orders', orderId, 'events', eventId), {
      orderId,
      actorUid: params.profile.uid,
      actorName: clampStr(params.profile.displayName, 120),
      actorRole: params.profile.role,
      status: 'submitted',
      message: `Order ${orderNumber} submitted to ${params.lab.name} (${params.units} unit${params.units === 1 ? '' : 's'}, ${params.restorationType}, shade ${params.shade}).`,
      createdAt: serverTimestamp(),
    });

    // Notify lab owner in real time
    await createNotification({
      recipientUid: params.lab.ownerUid,
      senderUid: params.profile.uid,
      type: 'order_created',
      title: `New order ${orderNumber}`,
      body: `${params.profile.organizationName || params.profile.displayName} ordered ${params.units}× ${params.restorationType} (shade ${params.shade}).`,
      linkTab: 'orders',
      targetId: orderId,
    });

    // Confirm to clinic user too
    if (params.lab.ownerUid !== params.profile.uid) {
      await createNotification({
        recipientUid: params.profile.uid,
        senderUid: params.profile.uid,
        type: 'order_created',
        title: `Order ${orderNumber} sent`,
        body: `Dispatched to ${params.lab.name} in ${params.lab.regionName}.`,
        linkTab: 'orders',
        targetId: orderId,
      });
    }

    return orderId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function updateOrderStatus(params: {
  orderId: string;
  orderNumber: string;
  clinicUid: string;
  labOwnerUid: string;
  actor: UserProfile;
  nextStatus: OrderStatus;
  message: string;
  labNotes?: string;
  trackingCode?: string;
  estimatedPrice?: number;
}): Promise<void> {
  const payload: Record<string, unknown> = {
    status: params.nextStatus,
    updatedAt: serverTimestamp(),
  };

  if (params.actor.role === 'admin') {
    if (params.labNotes !== undefined) payload.labNotes = clampStr(params.labNotes, 1000);
    if (params.trackingCode !== undefined) payload.trackingCode = clampStr(params.trackingCode, 80);
    if (params.estimatedPrice !== undefined)
      payload.estimatedPrice = Math.min(200000000, Math.max(0, Number(params.estimatedPrice)));
  } else if (params.actor.uid === params.labOwnerUid) {
    if (params.labNotes !== undefined) payload.labNotes = clampStr(params.labNotes, 1000);
    if (params.trackingCode !== undefined) payload.trackingCode = clampStr(params.trackingCode, 80);
    if (params.estimatedPrice !== undefined)
      payload.estimatedPrice = Math.min(200000000, Math.max(0, Number(params.estimatedPrice)));
  } else {
    // Clinic early cancel
    if (params.message) payload.notes = clampStr(params.message, 1000);
  }

  try {
    await updateDoc(doc(db, 'orders', params.orderId), payload);

    const eventId = slugId('evt');
    await setDoc(doc(db, 'orders', params.orderId, 'events', eventId), {
      orderId: params.orderId,
      actorUid: params.actor.uid,
      actorName: clampStr(params.actor.displayName, 120),
      actorRole: params.actor.role,
      status: params.nextStatus,
      message: clampStr(params.message || `Status updated to ${params.nextStatus.replace('_', ' ')}.`, 400),
      createdAt: serverTimestamp(),
    });

    const recipientUid =
      params.actor.uid === params.clinicUid ? params.labOwnerUid : params.clinicUid;
    await createNotification({
      recipientUid,
      senderUid: params.actor.uid,
      type: 'order_status',
      title: `Order ${params.orderNumber} updated`,
      body: clampStr(params.message || `Status is now ${params.nextStatus.replace('_', ' ')}.`, 400),
      linkTab: 'orders',
      targetId: params.orderId,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${params.orderId}`);
  }
}

export async function updateOrderClinicNotes(params: {
  orderId: string;
  notes: string;
  dueDate: string;
  priority: PriorityOption;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', params.orderId), {
      notes: clampStr(params.notes, 1000),
      dueDate: params.dueDate,
      priority: params.priority,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${params.orderId}`);
  }
}

export async function ensureConversation(params: {
  profile: UserProfile;
  lab: DentalLab;
  orderId?: string;
  orderNumber?: string;
}): Promise<string> {
  const rawConvId = `cnv_${params.profile.uid}_${params.lab.id}`.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 120);
  const convRef = doc(db, 'conversations', rawConvId);
  try {
    const snap = await getDoc(convRef);
    if (snap.exists()) {
      if (params.orderId && params.orderNumber) {
        await updateDoc(convRef, {
          orderId: params.orderId,
          orderNumber: params.orderNumber,
          updatedAt: serverTimestamp(),
        });
      }
      return rawConvId;
    }

    await setDoc(convRef, {
      id: rawConvId,
      clinicUid: params.profile.uid,
      clinicName: clampStr(params.profile.organizationName || params.profile.displayName, 120),
      labId: params.lab.id,
      labOwnerUid: params.lab.ownerUid,
      labName: clampStr(params.lab.name, 120),
      regionName: clampStr(params.lab.regionName, 80),
      orderId: params.orderId || '',
      orderNumber: params.orderNumber || '',
      lastMessage: '',
      lastSenderUid: '',
      lastMessageAt: serverTimestamp(),
      clinicUnread: 0,
      labUnread: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return rawConvId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `conversations/${rawConvId}`);
  }
}

export async function sendConversationMessage(params: {
  conversationId: string;
  clinicUid: string;
  labOwnerUid: string;
  labName: string;
  clinicName: string;
  sender: UserProfile;
  body: string;
  orderRef?: string;
  currentClinicUnread: number;
  currentLabUnread: number;
}): Promise<void> {
  const msgId = slugId('msg');
  const trimmed = clampStr(params.body, 2000);
  if (!trimmed) return;

  const isClinicSender = params.sender.uid === params.clinicUid;
  const recipientUid = isClinicSender ? params.labOwnerUid : params.clinicUid;

  try {
    await setDoc(doc(db, 'conversations', params.conversationId, 'messages', msgId), {
      conversationId: params.conversationId,
      senderUid: params.sender.uid,
      senderName: clampStr(params.sender.displayName, 120),
      senderRole: params.sender.role,
      body: trimmed,
      orderRef: clampStr(params.orderRef || '', 64),
      createdAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'conversations', params.conversationId), {
      lastMessage: trimmed.slice(0, 300),
      lastSenderUid: params.sender.uid,
      lastMessageAt: serverTimestamp(),
      clinicUnread: isClinicSender ? 0 : Math.min(9999, params.currentClinicUnread + 1),
      labUnread: isClinicSender ? Math.min(9999, params.currentLabUnread + 1) : 0,
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      recipientUid,
      senderUid: params.sender.uid,
      type: 'new_message',
      title: `Message from ${params.sender.displayName}`,
      body: trimmed.slice(0, 180),
      linkTab: 'messages',
      targetId: params.conversationId,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `conversations/${params.conversationId}/messages/${msgId}`);
  }
}

export async function clearConversationUnread(params: {
  conversationId: string;
  isClinicViewer: boolean;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'conversations', params.conversationId), {
      ...(params.isClinicViewer ? { clinicUnread: 0 } : { labUnread: 0 }),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `conversations/${params.conversationId}`);
  }
}

// --- Admin CRUD Helpers ---
export async function adminCreateRegion(input: {
  name: string;
  country: string;
  code: string;
  coverageNotes: string;
}): Promise<string> {
  const id = slugId('reg', input.code);
  const codeClean = input.code
    .toUpperCase()
    .replace(/[^A-Z0-9_\-]/g, '-')
    .slice(0, 16);
  try {
    await setDoc(doc(db, 'regions', id), {
      id,
      name: clampStr(input.name, 80),
      country: clampStr(input.country, 80),
      code: codeClean.length >= 2 ? codeClean : 'RG-01',
      coverageNotes: clampStr(input.coverageNotes, 240),
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `regions/${id}`);
  }
}

export async function adminToggleRegionActive(id: string, isActive: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'regions', id), {
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `regions/${id}`);
  }
}

export async function adminDeleteRegion(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'regions', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `regions/${id}`);
  }
}

export async function adminCreateLab(input: {
  ownerUid: string;
  name: string;
  region: Region;
  city: string;
  licenseNumber: string;
  specialties: string[];
  turnaroundDays: number;
  startingPrice: number;
  currency: string;
  description: string;
  imageKey: LabImageKey;
  isVerified: boolean;
}): Promise<string> {
  const id = slugId('lab', input.name);
  try {
    await setDoc(doc(db, 'labs', id), {
      id,
      ownerUid: input.ownerUid,
      name: clampStr(input.name, 120),
      regionId: input.region.id,
      regionName: clampStr(input.region.name, 80),
      city: clampStr(input.city, 80),
      licenseNumber: clampStr(input.licenseNumber, 64),
      specialties: input.specialties.slice(0, 10),
      turnaroundDays: Math.min(60, Math.max(1, Number(input.turnaroundDays))),
      startingPrice: Math.min(50000000, Math.max(0, Number(input.startingPrice))),
      currency: input.currency.toUpperCase().slice(0, 3),
      description: clampStr(input.description, 600),
      imageKey: input.imageKey,
      isVerified: input.isVerified,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `labs/${id}`);
  }
}

export async function adminUpdateLabFlags(
  lab: DentalLab,
  actorUid: string,
  changes: { isVerified?: boolean; isActive?: boolean },
): Promise<void> {
  try {
    await updateDoc(doc(db, 'labs', lab.id), {
      ...changes,
      updatedAt: serverTimestamp(),
    });
    if (changes.isVerified === true && !lab.isVerified) {
      await createNotification({
        recipientUid: lab.ownerUid,
        senderUid: actorUid,
        type: 'lab_verified',
        title: `${lab.name} is verified`,
        body: `Clinics in ${lab.regionName} and other regions can now see your verified badge.`,
        linkTab: 'labs',
        targetId: lab.id,
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `labs/${lab.id}`);
  }
}

export async function adminDeleteLab(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'labs', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `labs/${id}`);
  }
}

export async function adminUpdateClinicFlags(
  id: string,
  changes: { isVerified?: boolean; isActive?: boolean },
): Promise<void> {
  try {
    await updateDoc(doc(db, 'clinics', id), {
      ...changes,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `clinics/${id}`);
  }
}

export async function adminUpdateUser(
  uid: string,
  changes: { role?: UserRole; isActive?: boolean },
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...changes,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateUserContactProfile(params: {
  uid: string;
  displayName: string;
  phone: string;
  whatsapp: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', params.uid), {
      displayName: clampStr(params.displayName, 100),
      phone: clampStr(params.phone, 40),
      whatsapp: clampStr(params.whatsapp, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${params.uid}`);
  }
}

export async function adminDeleteOrder(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'orders', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `orders/${id}`);
  }
}

// Guarded one-time sample regional network seed triggered strictly by Admin button click
export async function seedSampleRegionalNetwork(adminProfile: UserProfile): Promise<{
  regionsAdded: number;
  labsAdded: number;
  ordersAdded: number;
}> {
  const existingRegions = await getDocs(query(collection(db, 'regions'), limit(1)));
  if (!existingRegions.empty) {
    return { regionsAdded: 0, labsAdded: 0, ordersAdded: 0 };
  }

  const regionsData = [
    {
      id: 'reg_north_metro',
      name: 'North Metro',
      country: 'United Kingdom',
      code: 'UK-NM',
      coverageNotes: 'Same-day courier loop covering north urban clinics and hospitals.',
    },
    {
      id: 'reg_central_district',
      name: 'Central District',
      country: 'United Kingdom',
      code: 'UK-CD',
      coverageNotes: 'High-density clinical corridor with 24h digital scan intake.',
    },
    {
      id: 'reg_coastal_bay',
      name: 'Coastal Bay',
      country: 'United Kingdom',
      code: 'UK-CB',
      coverageNotes: 'Express regional shuttle serving coastal restorative practices.',
    },
    {
      id: 'reg_highland_east',
      name: 'Highland East',
      country: 'United Kingdom',
      code: 'UK-HE',
      coverageNotes: 'Overnight tracked cold-chain ceramic dispatch across eastern clinics.',
    },
  ];

  try {
    for (const r of regionsData) {
      await setDoc(doc(db, 'regions', r.id), {
        ...r,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const labsData = [
      {
        id: 'lab_meridian_ceramics',
        name: 'Meridian Dental Ceramics',
        regionId: 'reg_north_metro',
        regionName: 'North Metro',
        city: 'Manchester',
        licenseNumber: 'DL-NM-4012',
        specialties: ['Zirconia & Ceramics', 'Veneers & Esthetics', 'CAD/CAM Milling'],
        turnaroundDays: 4,
        startingPrice: 135,
        currency: 'USD',
        description:
          'Dedicated 5-axis CAD/CAM milling studio specializing in multilayer zirconia crowns and hand-layered anterior esthetics with same-day digital scan review.',
        imageKey: 'hero' as LabImageKey,
      },
      {
        id: 'lab_albion_prosthetics',
        name: 'Albion Prosthetic Lab',
        regionId: 'reg_central_district',
        regionName: 'Central District',
        city: 'Birmingham',
        licenseNumber: 'DL-CD-2189',
        specialties: ['Implants & Abutments', 'Fixed Bridges', 'Removable Prosthetics'],
        turnaroundDays: 5,
        startingPrice: 155,
        currency: 'USD',
        description:
          'Full-service implant and fixed bridge laboratory offering custom titanium abutments, screw-retained arches, and direct ceramist shade consultations.',
        imageKey: 'qc' as LabImageKey,
      },
      {
        id: 'lab_solstice_veneers',
        name: 'Solstice Ceramic Studio',
        regionId: 'reg_coastal_bay',
        regionName: 'Coastal Bay',
        city: 'Bristol',
        licenseNumber: 'DL-CB-8834',
        specialties: ['Veneers & Esthetics', 'Zirconia & Ceramics'],
        turnaroundDays: 6,
        startingPrice: 175,
        currency: 'USD',
        description:
          'Boutique esthetic laboratory focused on ultra-thin lithium disilicate veneers, lifelike translucency mapping, and smile design mockups.',
        imageKey: 'crown' as LabImageKey,
      },
      {
        id: 'lab_northgate_ortho',
        name: 'Northgate Digital & Ortho Lab',
        regionId: 'reg_highland_east',
        regionName: 'Highland East',
        city: 'Leeds',
        licenseNumber: 'DL-HE-5521',
        specialties: ['Orthodontics', 'Night Guards & Splints', 'CAD/CAM Milling'],
        turnaroundDays: 3,
        startingPrice: 95,
        currency: 'USD',
        description:
          'Fast-turnaround digital aligner, splint, and night guard laboratory integrated directly with intraoral scanners for rapid dispatch.',
        imageKey: 'desk' as LabImageKey,
      },
    ];

    for (const l of labsData) {
      await setDoc(doc(db, 'labs', l.id), {
        ...l,
        ownerUid: adminProfile.uid,
        isVerified: true,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const clinicId = 'clinic_harborview_dental';
    await setDoc(doc(db, 'clinics', clinicId), {
      id: clinicId,
      ownerUid: adminProfile.uid,
      name: 'Harborview Dental Care',
      dentistName: adminProfile.displayName,
      regionId: 'reg_north_metro',
      regionName: 'North Metro',
      city: 'Manchester',
      licenseNumber: 'DC-NM-1190',
      practiceType: 'Restorative & Cosmetic Dentistry',
      isVerified: true,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const futureDate = new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10);
    const futureDate2 = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);

    const sampleOrders = [
      {
        id: 'ord_sample_101',
        orderNumber: `DB-${new Date().getFullYear()}-1042`,
        lab: labsData[0],
        patientRef: 'PT-2041',
        restorationType: 'Zirconia Crown' as RestorationType,
        material: 'Multilayer Zirconia',
        shade: 'A2',
        arch: 'Upper' as ArchOption,
        teeth: ['14', '15'],
        units: 2,
        priority: 'Standard' as PriorityOption,
        dueDate: futureDate,
        estimatedPrice: 270,
        notes: 'Light occlusal contact requested; verify distal margin on #15.',
        labNotes: 'Milled on 5-axis unit. Entering sintering cycle.',
        status: 'in_fabrication' as OrderStatus,
        trackingCode: '',
      },
      {
        id: 'ord_sample_102',
        orderNumber: `DB-${new Date().getFullYear()}-1048`,
        lab: labsData[2],
        patientRef: 'PT-2088',
        restorationType: 'E-max Veneer' as RestorationType,
        material: 'Lithium Disilicate (E-max)',
        shade: 'BL2',
        arch: 'Upper' as ArchOption,
        teeth: ['12', '11', '21', '22'],
        units: 4,
        priority: 'Urgent' as PriorityOption,
        dueDate: futureDate2,
        estimatedPrice: 760,
        notes: 'Natural incisal halo requested. Digital shade photos attached in message thread.',
        labNotes: 'Glaze complete — final margin inspection under loupe.',
        status: 'quality_check' as OrderStatus,
        trackingCode: 'DBX-77412',
      },
    ];

    for (const o of sampleOrders) {
      await setDoc(doc(db, 'orders', o.id), {
        id: o.id,
        orderNumber: o.orderNumber,
        clinicUid: adminProfile.uid,
        clinicName: 'Harborview Dental Care',
        dentistName: adminProfile.displayName,
        labId: o.lab.id,
        labOwnerUid: adminProfile.uid,
        labName: o.lab.name,
        regionId: o.lab.regionId,
        regionName: o.lab.regionName,
        patientRef: o.patientRef,
        restorationType: o.restorationType,
        material: o.material,
        shade: o.shade,
        arch: o.arch,
        teeth: o.teeth,
        units: o.units,
        priority: o.priority,
        dueDate: o.dueDate,
        estimatedPrice: o.estimatedPrice,
        notes: o.notes,
        labNotes: o.labNotes,
        status: o.status,
        trackingCode: o.trackingCode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'orders', o.id, 'events', slugId('evt')), {
        orderId: o.id,
        actorUid: adminProfile.uid,
        actorName: adminProfile.displayName,
        actorRole: 'admin',
        status: 'submitted',
        message: `Order ${o.orderNumber} received by ${o.lab.name}.`,
        createdAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'orders', o.id, 'events', slugId('evt')), {
        orderId: o.id,
        actorUid: adminProfile.uid,
        actorName: o.lab.name,
        actorRole: 'lab',
        status: o.status,
        message: o.labNotes,
        createdAt: serverTimestamp(),
      });
    }

    const convId = 'cnv_sample_meridian';
    await setDoc(doc(db, 'conversations', convId), {
      id: convId,
      clinicUid: adminProfile.uid,
      clinicName: 'Harborview Dental Care',
      labId: labsData[0].id,
      labOwnerUid: adminProfile.uid,
      labName: labsData[0].name,
      regionName: labsData[0].regionName,
      orderId: 'ord_sample_101',
      orderNumber: sampleOrders[0].orderNumber,
      lastMessage: 'Margin lines look crisp on #14 and #15. Sintering completes this afternoon.',
      lastSenderUid: adminProfile.uid,
      lastMessageAt: serverTimestamp(),
      clinicUnread: 0,
      labUnread: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'conversations', convId, 'messages', slugId('msg')), {
      conversationId: convId,
      senderUid: adminProfile.uid,
      senderName: labsData[0].name,
      senderRole: 'lab',
      body: 'Margin lines look crisp on #14 and #15. Sintering completes this afternoon.',
      orderRef: sampleOrders[0].orderNumber,
      createdAt: serverTimestamp(),
    });

    await createNotification({
      recipientUid: adminProfile.uid,
      senderUid: adminProfile.uid,
      type: 'order_status',
      title: 'Quality check started',
      body: `${sampleOrders[1].orderNumber} (4× E-max Veneer) moved to Quality Check at Solstice Ceramic Studio.`,
      linkTab: 'orders',
      targetId: sampleOrders[1].id,
    });

    return { regionsAdded: regionsData.length, labsAdded: labsData.length, ordersAdded: sampleOrders.length };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seed_regional_network');
  }
}

export async function checkEmailAdminStatus(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchAllOrdersForAdmin(): Promise<number> {
  const snap = await getDocs(query(collection(db, 'orders'), limit(200)));
  return snap.size;
}

export async function fetchRegionLabsCount(regionId: string): Promise<number> {
  const snap = await getDocs(
    query(collection(db, 'labs'), where('regionId', '==', regionId), where('isActive', '==', true), limit(50)),
  );
  return snap.size;
}

// --- Lab Standardized Price List, Profile Edit & Work Photo Gallery ---
export async function saveLabPriceList(params: {
  labId: string;
  currency: string;
  items: {
    restorationType: RestorationType;
    price: number;
    turnaroundDays: number;
    material: string;
    notes: string;
    available: boolean;
  }[];
}): Promise<void> {
  const cleanCurrency = params.currency.toUpperCase().slice(0, 3) || 'USD';
  try {
    const batch = writeBatch(db);
    let minAvailablePrice: number | null = null;

    for (const item of params.items) {
      const id = priceItemIdForType(item.restorationType);
      const safePrice = Math.min(50000000, Math.max(0, Number(item.price) || 0));
      const safeDays = Math.min(60, Math.max(1, Math.round(Number(item.turnaroundDays) || 4)));

      if (item.available && safePrice > 0) {
        if (minAvailablePrice === null || safePrice < minAvailablePrice) {
          minAvailablePrice = safePrice;
        }
      }

      batch.set(doc(db, 'labs', params.labId, 'priceList', id), {
        id,
        labId: params.labId,
        restorationType: item.restorationType,
        price: safePrice,
        currency: cleanCurrency,
        turnaroundDays: safeDays,
        material: clampStr(item.material, 120),
        notes: clampStr(item.notes, 300),
        available: Boolean(item.available),
        updatedAt: serverTimestamp(),
      });
    }

    const labUpdate: Record<string, unknown> = {
      currency: cleanCurrency,
      updatedAt: serverTimestamp(),
    };
    if (minAvailablePrice !== null) {
      labUpdate.startingPrice = minAvailablePrice;
    }

    batch.update(doc(db, 'labs', params.labId), labUpdate);
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `labs/${params.labId}/priceList`);
  }
}

export async function updateLabDetails(params: {
  labId: string;
  name: string;
  city: string;
  licenseNumber: string;
  specialties: string[];
  turnaroundDays: number;
  currency: string;
  description: string;
  imageKey: LabImageKey;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'labs', params.labId), {
      name: clampStr(params.name, 120),
      city: clampStr(params.city, 80),
      licenseNumber: clampStr(params.licenseNumber, 64),
      specialties: (params.specialties.length > 0 ? params.specialties : ['Zirconia & Ceramics']).slice(0, 10),
      turnaroundDays: Math.min(60, Math.max(1, Math.round(Number(params.turnaroundDays) || 4))),
      currency: params.currency.toUpperCase().slice(0, 3) || 'USD',
      description: clampStr(params.description, 600),
      imageKey: params.imageKey,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `labs/${params.labId}`);
  }
}

export async function addLabGalleryPhoto(params: {
  labId: string;
  ownerUid: string;
  title: string;
  caption: string;
  category: RestorationType;
  imageUrl: string;
}): Promise<string> {
  const id = slugId('img');
  const trimmedUrl = params.imageUrl.trim();
  if (trimmedUrl.length < 5 || trimmedUrl.length > 380000) {
    throw new Error('Image is too large or invalid.');
  }
  try {
    await setDoc(doc(db, 'labs', params.labId, 'gallery', id), {
      id,
      labId: params.labId,
      ownerUid: params.ownerUid,
      title: clampStr(params.title, 120) || 'Work sample',
      caption: clampStr(params.caption, 400),
      category: params.category,
      imageUrl: trimmedUrl,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `labs/${params.labId}/gallery/${id}`);
  }
}

export async function deleteLabGalleryPhoto(labId: string, photoId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'labs', labId, 'gallery', photoId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `labs/${labId}/gallery/${photoId}`);
  }
}

// --- Dental Market (Classified Equipment Marketplace) ---
export interface MarketListingInput {
  section: MarketSection;
  title: string;
  category: string;
  brand: string;
  condition: MarketCondition;
  price: number;
  currency: string;
  location: string;
  description: string;
  phone: string;
  whatsapp: string;
  photos: string[];
}

export async function createMarketListing(params: {
  profile: UserProfile;
  input: MarketListingInput;
  policyAccepted: boolean;
}): Promise<string> {
  if (!params.policyAccepted) {
    throw new Error('Policy confirmation is required.');
  }
  const id = slugId('mkt', params.input.title);
  const safePhotos = params.input.photos
    .filter((u) => typeof u === 'string' && u.length >= 10 && u.length <= 165000)
    .slice(0, 4);

  try {
    await setDoc(doc(db, 'marketListings', id), {
      id,
      ownerUid: params.profile.uid,
      ownerName: clampStr(params.profile.organizationName || params.profile.displayName, 120) || 'Member',
      ownerRole: params.profile.role,
      section: params.input.section,
      title: clampStr(params.input.title, 120),
      category: clampStr(params.input.category, 64),
      brand: clampStr(params.input.brand, 80),
      condition: params.input.condition,
      price: Math.min(500000000, Math.max(0, Math.round(Number(params.input.price) || 0))),
      currency: (params.input.currency || 'USD').toUpperCase().slice(0, 3),
      location: clampStr(params.input.location, 100),
      description: clampStr(params.input.description, 1500),
      phone: clampStr(params.input.phone, 40),
      whatsapp: clampStr(params.input.whatsapp, 40),
      photos: safePhotos,
      status: 'active',
      policyAccepted: true,
      moderationNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `marketListings/${id}`);
  }
}

export async function updateMarketListing(params: {
  listingId: string;
  input: MarketListingInput;
  status?: 'active' | 'sold';
}): Promise<void> {
  const safePhotos = params.input.photos
    .filter((u) => typeof u === 'string' && u.length >= 10 && u.length <= 165000)
    .slice(0, 4);

  const payload: Record<string, unknown> = {
    section: params.input.section,
    title: clampStr(params.input.title, 120),
    category: clampStr(params.input.category, 64),
    brand: clampStr(params.input.brand, 80),
    condition: params.input.condition,
    price: Math.min(500000000, Math.max(0, Math.round(Number(params.input.price) || 0))),
    currency: (params.input.currency || 'USD').toUpperCase().slice(0, 3),
    location: clampStr(params.input.location, 100),
    description: clampStr(params.input.description, 1500),
    phone: clampStr(params.input.phone, 40),
    whatsapp: clampStr(params.input.whatsapp, 40),
    photos: safePhotos,
    updatedAt: serverTimestamp(),
  };
  if (params.status) {
    payload.status = params.status;
  }

  try {
    await updateDoc(doc(db, 'marketListings', params.listingId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `marketListings/${params.listingId}`);
  }
}

export async function setMarketListingStatus(params: {
  listingId: string;
  status: MarketListingStatus;
  moderationNote?: string;
}): Promise<void> {
  const payload: Record<string, unknown> = {
    status: params.status,
    updatedAt: serverTimestamp(),
  };
  if (params.moderationNote !== undefined) {
    payload.moderationNote = clampStr(params.moderationNote, 400);
  }
  try {
    await updateDoc(doc(db, 'marketListings', params.listingId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `marketListings/${params.listingId}`);
  }
}

export async function deleteMarketListing(listingId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'marketListings', listingId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `marketListings/${listingId}`);
  }
}

export async function toggleMarketFavorite(params: {
  uid: string;
  listingId: string;
  currentlyFavorited: boolean;
}): Promise<void> {
  const ref = doc(db, 'users', params.uid, 'marketFavorites', params.listingId);
  try {
    if (params.currentlyFavorited) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        listingId: params.listingId,
        ownerUid: params.uid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(
      err,
      params.currentlyFavorited ? OperationType.DELETE : OperationType.CREATE,
      `users/${params.uid}/marketFavorites/${params.listingId}`,
    );
  }
}

export async function createMarketReport(params: {
  reporter: UserProfile;
  listingId: string;
  listingTitle: string;
  listingOwnerUid: string;
  reason: MarketReportReason;
  details: string;
}): Promise<string> {
  const id = slugId('rpt');
  try {
    await setDoc(doc(db, 'marketReports', id), {
      id,
      listingId: params.listingId,
      listingTitle: clampStr(params.listingTitle, 120) || 'Listing',
      listingOwnerUid: params.listingOwnerUid,
      reporterUid: params.reporter.uid,
      reporterName: clampStr(params.reporter.displayName, 120) || 'Member',
      reason: params.reason,
      details: clampStr(params.details, 500),
      status: 'open',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `marketReports/${id}`);
  }
}

export async function adminModerateMarketReport(params: {
  reportId: string;
  status: MarketReportStatus;
  adminNote: string;
  hideListingId?: string;
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'marketReports', params.reportId), {
      status: params.status,
      adminNote: clampStr(params.adminNote, 400),
      updatedAt: serverTimestamp(),
    });
    if (params.hideListingId) {
      batch.update(doc(db, 'marketListings', params.hideListingId), {
        status: 'hidden',
        moderationNote: clampStr(params.adminNote || 'Hidden by administrator after report review.', 400),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `marketReports/${params.reportId}`);
  }
}
// --- Jobs Board (Job Offers & Job Seekers) ---

export interface JobPostInput {
  type: JobPostType;
  title: string;
  roleCategory: string;
  employmentType: JobEmploymentType;
  experience: JobExperienceLevel;
  location: string;
  salary: string;
  description: string;
  phone: string;
  whatsapp: string;
  email: string;
}

export async function createJobPost(params: {
  profile: UserProfile;
  input: JobPostInput;
}): Promise<string> {
  const id = slugId('job', params.input.title);
  try {
    await setDoc(doc(db, 'jobPosts', id), {
      id,
      ownerUid: params.profile.uid,
      ownerName: clampStr(params.profile.organizationName || params.profile.displayName || 'User', 120),
      ownerRole: params.profile.role,
      type: params.input.type,
      title: clampStr(params.input.title, 120),
      roleCategory: clampStr(params.input.roleCategory, 64),
      employmentType: params.input.employmentType,
      experience: params.input.experience,
      location: clampStr(params.input.location, 100),
      salary: clampStr(params.input.salary, 60),
      description: clampStr(params.input.description, 1500),
      phone: clampStr(params.input.phone, 40),
      whatsapp: clampStr(params.input.whatsapp, 40),
      email: clampStr(params.input.email, 160),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `jobPosts/${id}`);
  }
}

export async function updateJobPost(id: string, input: JobPostInput): Promise<void> {
  try {
    await updateDoc(doc(db, 'jobPosts', id), {
      type: input.type,
      title: clampStr(input.title, 120),
      roleCategory: clampStr(input.roleCategory, 64),
      employmentType: input.employmentType,
      experience: input.experience,
      location: clampStr(input.location, 100),
      salary: clampStr(input.salary, 60),
      description: clampStr(input.description, 1500),
      phone: clampStr(input.phone, 40),
      whatsapp: clampStr(input.whatsapp, 40),
      email: clampStr(input.email, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `jobPosts/${id}`);
  }
}

export async function setJobPostStatus(id: string, status: JobPostStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'jobPosts', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `jobPosts/${id}`);
  }
}

export async function deleteJobPost(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'jobPosts', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `jobPosts/${id}`);
  }
}
