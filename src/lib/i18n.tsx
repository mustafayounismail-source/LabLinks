import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { OrderStatus, RestorationType } from '../types/models';

export type Language = 'en' | 'ar' | 'ku' | 'tr';

export interface LanguageMeta {
  code: Language;
  short: string;
  label: string;
  dir: 'ltr' | 'rtl';
}

export const LANGUAGES: LanguageMeta[] = [
  { code: 'en', short: 'EN', label: 'English', dir: 'ltr' },
  { code: 'ar', short: 'AR', label: 'العربية', dir: 'rtl' },
  { code: 'ku', short: 'KU', label: 'کوردی', dir: 'rtl' },
  { code: 'tr', short: 'TR', label: 'Türkçe', dir: 'ltr' },
];

const STORAGE_KEY = 'dentbridge_lang';

const STATUS_LABELS: Record<Language, Record<OrderStatus, string>> = {
  en: {
    submitted: 'Submitted',
    accepted: 'Accepted',
    in_fabrication: 'In fabrication',
    quality_check: 'Quality check',
    dispatched: 'Dispatched',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  },
  ar: {
    submitted: 'تم الإرسال',
    accepted: 'تم القبول',
    in_fabrication: 'قيد التصنيع',
    quality_check: 'فحص الجودة',
    dispatched: 'تم الشحن',
    delivered: 'تم التسليم',
    cancelled: 'ملغي',
  },
  ku: {
    submitted: 'نێردرا',
    accepted: 'پەسەندکرا',
    in_fabrication: 'لە دروستکردندایە',
    quality_check: 'پشکنینی کوالیتی',
    dispatched: 'بەڕێکرا',
    delivered: 'گەیشت',
    cancelled: 'هەڵوەشێنرایەوە',
  },
  tr: {
    submitted: 'Gönderildi',
    accepted: 'Kabul edildi',
    in_fabrication: 'Üretimde',
    quality_check: 'Kalite kontrol',
    dispatched: 'Kargolandı',
    delivered: 'Teslim edildi',
    cancelled: 'İptal edildi',
  },
};

const RESTORATION_LABELS: Record<Language, Record<RestorationType, string>> = {
  en: {
    'Zirconia Crown': 'Zirconia Crown',
    'E-max Veneer': 'E-max Veneer',
    'PFM Bridge': 'PFM Bridge',
    'Implant Abutment': 'Implant Abutment',
    'Partial Denture': 'Partial Denture',
    'Night Guard': 'Night Guard',
    'Orthodontic Aligner': 'Orthodontic Aligner',
    'Full Arch Prosthesis': 'Full Arch Prosthesis',
  },
  ar: {
    'Zirconia Crown': 'تاج زركونيا',
    'E-max Veneer': 'قشرة إي ماكس',
    'PFM Bridge': 'جسر خزفي معدني',
    'Implant Abutment': 'دعامة زرعة',
    'Partial Denture': 'طقم جزئي',
    'Night Guard': 'واقي ليلي',
    'Orthodontic Aligner': 'مصفف تقويم شفاف',
    'Full Arch Prosthesis': 'تركيبة فك كامل',
  },
  ku: {
    'Zirconia Crown': 'تاجی زیرکۆنیا',
    'E-max Veneer': 'ڤینیری ئێماکس',
    'PFM Bridge': 'پردی سیرامیکی کانزایی',
    'Implant Abutment': 'ئەبتمێنتی چاندنەوە',
    'Partial Denture': 'تاخمێکی نیوەی ددان',
    'Night Guard': 'پارێزەری شەو',
    'Orthodontic Aligner': 'ڕاستکەرەوەی ڕوون',
    'Full Arch Prosthesis': 'چەناگەی تەواو',
  },
  tr: {
    'Zirconia Crown': 'Zirkonyum Kuron',
    'E-max Veneer': 'E-max Laminate',
    'PFM Bridge': 'Metal Destekli Köprü',
    'Implant Abutment': 'İmplant Abutment',
    'Partial Denture': 'Bölümlü Protez',
    'Night Guard': 'Gece Plağı',
    'Orthodontic Aligner': 'Şeffaf Plak',
    'Full Arch Prosthesis': 'Tam Çene Protez',
  },
};

const SPECIALTY_LABELS: Record<Language, Record<string, string>> = {
  en: {
    'Zirconia & Ceramics': 'Zirconia & Ceramics',
    'Veneers & Esthetics': 'Veneers & Esthetics',
    'Implants & Abutments': 'Implants & Abutments',
    'Fixed Bridges': 'Fixed Bridges',
    'Removable Prosthetics': 'Removable Prosthetics',
    Orthodontics: 'Orthodontics',
    'CAD/CAM Milling': 'CAD/CAM Milling',
    'Night Guards & Splints': 'Night Guards & Splints',
  },
  ar: {
    'Zirconia & Ceramics': 'الزركونيا والسيراميك',
    'Veneers & Esthetics': 'القشور والتجميل',
    'Implants & Abutments': 'الزرعات والدعامات',
    'Fixed Bridges': 'الجسور الثابتة',
    'Removable Prosthetics': 'التركيبات المتحركة',
    Orthodontics: 'تقويم الأسنان',
    'CAD/CAM Milling': 'التفريز الرقمي CAD/CAM',
    'Night Guards & Splints': 'الواقيات الليلية والجبائر',
  },
  ku: {
    'Zirconia & Ceramics': 'زیرکۆنیا و سیرامیک',
    'Veneers & Esthetics': 'ڤینیر و جوانکاری',
    'Implants & Abutments': 'چاندنەوە و ئەبتمێنت',
    'Fixed Bridges': 'پردی جێگیر',
    'Removable Prosthetics': 'دروستکراوی گواستراوە',
    Orthodontics: 'ڕاستکردنەوەی ددان',
    'CAD/CAM Milling': 'بڕینی دیجیتاڵی CAD/CAM',
    'Night Guards & Splints': 'پارێزەری شەو و سپلینت',
  },
  tr: {
    'Zirconia & Ceramics': 'Zirkonyum & Seramik',
    'Veneers & Esthetics': 'Laminate & Estetik',
    'Implants & Abutments': 'İmplant & Abutment',
    'Fixed Bridges': 'Sabit Köprüler',
    'Removable Prosthetics': 'Hareketli Protezler',
    Orthodontics: 'Ortodonti',
    'CAD/CAM Milling': 'CAD/CAM Kazıma',
    'Night Guards & Splints': 'Gece Plakları & Splint',
  },
};

export interface Translations {
  common: {
    loadingWorkspace: string;
    signIn: string;
    signUp: string;
    signOut: string;
    cancel: string;
    save: string;
    delete: string;
    search: string;
    all: string;
    verified: string;
    active: string;
    paused: string;
    suspended: string;
    unread: string;
    new: string;
    read: string;
    days: string;
    unit: string;
    units: string;
    upper: string;
    lower: string;
    both: string;
    standard: string;
    urgent: string;
    alerts: string;
    close: string;
    from: string;
    region: string;
    city: string;
    role: string;
    email: string;
    status: string;
    actions: string;
    clinic: string;
    lab: string;
    admin: string;
  };
  nav: {
    overview: string;
    labs: string;
    myLab: string;
    market: string;
    jobs: string;
    orders: string;
    messages: string;
    notifications: string;
    admin: string;
    workflow: string;
    regions: string;
    craftsmanship: string;
    control: string;
  };
  landing: {
    kicker: string;
    heroTitle: string;
    heroSubtitle: string;
    heroImgCaption: string;
    heroImgSub: string;
    authTitleSignIn: string;
    authTitleSignUp: string;
    authSubtitle: string;
    continueGoogle: string;
    signUpGoogle: string;
    connecting: string;
    useEmail: string;
    hideEmail: string;
    fullName: string;
    emailAddress: string;
    password: string;
    passwordPlaceholder: string;
    signInEmail: string;
    createAccount: string;
    forgotPassword: string;
    resetTitle: string;
    resetSubtitle: string;
    sendResetBtn: string;
    sendingResetBtn: string;
    resetSentMsg: string;
    backToSignIn: string;
    orDivider: string;
    anyEmailHint: string;
    rbacNotice: string;
    errInvalidEmailPass: string;
    errEmailDisabled: string;
    errEmailInUse: string;
    errInvalidCred: string;
    errWeakPass: string;
    errTooManyRequests: string;
    errPopupClosed: string;
    errUnauthorizedDomain: string;
    step1Title: string;
    step1Body: string;
    step2Title: string;
    step2Body: string;
    step3Title: string;
    step3Body: string;
    step4Title: string;
    step4Body: string;
    craftHeading: string;
    craftSub: string;
    card1Tag: string;
    card1Title: string;
    card1Body: string;
    card2Tag: string;
    card2Title: string;
    card2Body: string;
    card3Tag: string;
    card3Title: string;
    card3Body: string;
    adminKicker: string;
    adminHeading: string;
    adminBody: string;
    adminFeat1: string;
    adminFeat2: string;
    adminFeat3: string;
    getStarted: string;
    footerTagline: string;
  };
  verify: {
    title: string;
    bodyPrefix: string;
    bodySuffix: string;
    continueBtn: string;
    checkingBtn: string;
    resendBtn: string;
    sendingBtn: string;
    sentTitle: string;
    sentBody: string;
    notVerifiedYet: string;
    spamHint: string;
    senderLabel: string;
  };
  onboarding: {
    kicker: string;
    title: string;
    subtitle: string;
    noRegions: string;
    roleClinicTitle: string;
    roleClinicDesc: string;
    roleLabTitle: string;
    roleLabDesc: string;
    dentistName: string;
    leadContactName: string;
    clinicName: string;
    labName: string;
    serviceRegion: string;
    city: string;
    phonePrivate: string;
    whatsappPrivate: string;
    whatsappPlaceholder: string;
    sameAsPhone: string;
    licenseId: string;
    optional: string;
    practiceFocus: string;
    specialties: string;
    turnaroundDays: string;
    startingPrice: string;
    showcasePhoto: string;
    labOverview: string;
    labOverviewPlaceholder: string;
    completeBtn: string;
    savingBtn: string;
    rolesNotice: string;
  };
  account: {
    editProfileBtn: string;
    modalTitle: string;
    modalSubtitle: string;
    displayNameLabel: string;
    phoneLabel: string;
    whatsappLabel: string;
    noSmsNotice: string;
    saveBtn: string;
    savingBtn: string;
    savedMsg: string;
    securityHeading: string;
    sendResetLinkBtn: string;
    resetSentMsg: string;
    contactCol: string;
  };
  overview: {
    adminKicker: string;
    labKicker: string;
    clinicKicker: string;
    welcome: string;
    openAdmin: string;
    viewIncoming: string;
    orderFromLab: string;
    kpiActiveOrders: string;
    kpiDelivered: string;
    kpiLabsInRegion: string;
    kpiRegisteredLabs: string;
    kpiActiveRegions: string;
    kpiUnreadUpdates: string;
    kpiAlertsWord: string;
    kpiMessagesWord: string;
    kpiOrderVolume: string;
    kpiExcludesCancelled: string;
    recentOrders: string;
    viewAll: string;
    noOrders: string;
    noOrdersAdminHint: string;
    noOrdersClinicHint: string;
    noOrdersLabHint: string;
    labNewOrdersTitle: string;
    labNewOrdersSome: string;
    labNewOrdersNone: string;
    labNewMessagesTitle: string;
    labNewMessagesSome: string;
    labNewMessagesNone: string;
    labAlertsTitle: string;
    labAlertsSome: string;
    labAlertsNone: string;
    incomingOrdersHeading: string;
    labActiveSuffix: string;
    labNewBadge: string;
    liveNotifications: string;
    seeAll: string;
    noNotifications: string;
    duePrefix: string;
    labsServing: string;
    featuredLabs: string;
    fullDirectory: string;
    orderBtn: string;
  };
  labs: {
    title: string;
    subtitle: string;
    myRegion: string;
    allRegions: string;
    searchPlaceholder: string;
    allSpecialties: string;
    noLabsTitle: string;
    noLabsEmpty: string;
    noLabsFiltered: string;
    showAllRegions: string;
    openAdmin: string;
    dayTurnaround: string;
    messageBtn: string;
    placeOrderBtn: string;
    viewLabBtn: string;
  };
  orders: {
    title: string;
    subtitle: string;
    newOrder: string;
    searchPlaceholder: string;
    colOrder: string;
    colClinicLab: string;
    colRestoration: string;
    colStatus: string;
    colDueDate: string;
    colEstimate: string;
    noOrdersTitle: string;
    noOrdersEmpty: string;
    noOrdersFiltered: string;
  };
  orderModal: {
    title: string;
    turnaround: string;
    caseRef: string;
    dueDate: string;
    priority: string;
    urgentFee: string;
    restorationType: string;
    material: string;
    shade: string;
    arch: string;
    fdiTitle: string;
    fdiSubtitle: string;
    selectedCount: string;
    notesLabel: string;
    notesPlaceholder: string;
    estimatedTotal: string;
    submitBtn: string;
    submittingBtn: string;
  };
  orderDrawer: {
    currentStage: string;
    cancelledNotice: string;
    clinicLabel: string;
    labLabel: string;
    caseShade: string;
    duePriority: string;
    materialArch: string;
    estimatedPrice: string;
    fdiTeeth: string;
    trackingCode: string;
    clinicNotes: string;
    noNotes: string;
    labNotes: string;
    messageAboutOrder: string;
    adminUpdateHeading: string;
    labUpdateHeading: string;
    stageLabel: string;
    courierPlaceholder: string;
    labNotesLabel: string;
    labNotesPlaceholder: string;
    timelineMsgLabel: string;
    timelineMsgPlaceholder: string;
    saveUpdateNotify: string;
    savingUpdate: string;
    modifyBeforeFab: string;
    cancelOrder: string;
    saveNotes: string;
    timelineTitle: string;
    noEvents: string;
    savedFeedback: string;
    notesUpdatedFeedback: string;
    cancelledFeedback: string;
  };
  messages: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
    browseLabs: string;
    newThread: string;
    startHint: string;
    composerPlaceholder: string;
    sendBtn: string;
  };
  notifications: {
    title: string;
    subtitle: string;
    markAllRead: string;
    markRead: string;
    emptyTitle: string;
    emptyBody: string;
    recentAlerts: string;
    noAlertsYet: string;
  };
  admin: {
    kicker: string;
    title: string;
    subtitle: string;
    loadSample: string;
    loadingSample: string;
    regions: string;
    labs: string;
    clinics: string;
    orders: string;
    users: string;
    addRegion: string;
    regionName: string;
    code: string;
    country: string;
    coverageNotes: string;
    createRegion: string;
    noRegions: string;
    pause: string;
    activate: string;
    registerLab: string;
    labName: string;
    licenseOptional: string;
    capabilitiesPlaceholder: string;
    addVerifiedLab: string;
    noLabs: string;
    verify: string;
    unverify: string;
    suspend: string;
    restore: string;
    noClinics: string;
    leadDentist: string;
    noOrders: string;
    manage: string;
    noUsers: string;
    nameCol: string;
    sampleLoaded: string;
    sampleExists: string;
  };
  labProfile: {
    backToDirectory: string;
    tabPrices: string;
    tabGallery: string;
    tabAbout: string;
    priceListTitle: string;
    priceListSubtitleOwner: string;
    priceListSubtitleViewer: string;
    baseCurrencyLabel: string;
    convertedHint: string;
    colItem: string;
    colMaterial: string;
    colTurnaround: string;
    colPrice: string;
    colNotes: string;
    colAvailable: string;
    available: string;
    unavailable: string;
    notPricedYet: string;
    orderItemBtn: string;
    savePricesBtn: string;
    savingPricesBtn: string;
    pricesSavedMsg: string;
    galleryTitle: string;
    gallerySubtitleOwner: string;
    gallerySubtitleViewer: string;
    addPhotoTitle: string;
    photoSourceUpload: string;
    photoSourceUrl: string;
    choosePhotoBtn: string;
    imageUrlPlaceholder: string;
    photoTitleLabel: string;
    photoTitlePlaceholder: string;
    photoCategoryLabel: string;
    photoCaptionLabel: string;
    photoCaptionPlaceholder: string;
    uploadPhotoBtn: string;
    uploadingPhotoBtn: string;
    photoAddedMsg: string;
    photoDeletedMsg: string;
    photoTooLargeMsg: string;
    emptyGalleryTitle: string;
    emptyGalleryOwner: string;
    emptyGalleryViewer: string;
    allCategories: string;
    aboutTitle: string;
    licenseLabel: string;
    specialtiesLabel: string;
    turnaroundLabel: string;
    startingFromLabel: string;
    editProfileTitle: string;
    saveProfileBtn: string;
    profileSavedMsg: string;
    ownerBadge: string;
    labRateNote: string;
    exactPriceNote: string;
    estimatedPriceNote: string;
    urgentLabel: string;
  };
}

const en: Translations = {
  common: {
    loadingWorkspace: 'Loading workspace...',
    signIn: 'Sign in',
    signUp: 'Sign up',
    signOut: 'Sign out',
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    search: 'Search',
    all: 'All',
    verified: 'Verified',
    active: 'Active',
    paused: 'Paused',
    suspended: 'Suspended',
    unread: 'Unread',
    new: 'New',
    read: 'Read',
    days: 'days',
    unit: 'unit',
    units: 'units',
    upper: 'Upper',
    lower: 'Lower',
    both: 'Both',
    standard: 'Standard',
    urgent: 'Urgent',
    alerts: 'Alerts',
    close: 'Close',
    from: 'From',
    region: 'Region',
    city: 'City',
    role: 'Role',
    email: 'Email',
    status: 'Status',
    actions: 'Actions',
    clinic: 'Clinic',
    lab: 'Lab',
    admin: 'Admin',
  },
  nav: {
    overview: 'Overview',
    labs: 'Regional Labs',
    myLab: 'My Lab Page',
    market: 'Dental X Items',
    jobs: 'Jobs',
    orders: 'Orders',
    messages: 'Messages',
    notifications: 'Notifications',
    admin: 'Admin Control',
    workflow: 'Workflow',
    regions: 'Regions',
    craftsmanship: 'Craftsmanship',
    control: 'Control',
  },
  landing: {
    kicker: 'Regional dental network · Clinic to laboratory',
    heroTitle: 'Connect your dental clinic with trusted labs in your region',
    heroSubtitle:
      'Discover verified dental laboratories by service region, submit restorative prescriptions with FDI tooth selection, track every fabrication milestone in real time, and message ceramists directly.',
    heroImgCaption: 'Direct regional fabrication pipelines',
    heroImgSub:
      'From digital scan submission through milling, loupe inspection, and clinic delivery',
    authTitleSignIn: 'Sign in to LabLinks',
    authTitleSignUp: 'Create your account',
    authSubtitle: 'Clinics, dental labs, and network administrators',
    continueGoogle: 'Continue with Google',
    signUpGoogle: 'Sign up with Google',
    connecting: 'Connecting...',
    useEmail: 'Use email and password',
    hideEmail: 'Hide email form',
    fullName: 'Full name',
    emailAddress: 'Email address',
    password: 'Password',
    passwordPlaceholder: 'At least 6 characters',
    signInEmail: 'Sign in with email',
    createAccount: 'Create account',
    forgotPassword: 'Forgot password?',
    resetTitle: 'Reset your password',
    resetSubtitle: 'Enter your email address and we will send a free password reset link.',
    sendResetBtn: 'Send reset link',
    sendingResetBtn: 'Sending link...',
    resetSentMsg: 'Password reset link sent. Check your inbox and spam folder.',
    backToSignIn: 'Back to sign in',
    orDivider: 'or use email & password',
    anyEmailHint: 'Works with Gmail, Yahoo, Outlook, or any email provider',
    rbacNotice: 'Register as a Dentist / Clinic or Dental Laboratory',
    errInvalidEmailPass: 'Enter a valid email address and a password of at least 6 characters.',
    errEmailDisabled: 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). Use Google Sign-In above until it is turned on.',
    errEmailInUse: 'An account with this email already exists. Switch to Sign in.',
    errInvalidCred: 'Incorrect email or password.',
    errWeakPass: 'Password must be at least 6 characters.',
    errTooManyRequests: 'Too many attempts. Please wait a few minutes and try again.',
    errPopupClosed: 'Sign-in window was closed before completing.',
    errUnauthorizedDomain: 'This domain is not authorized in Firebase Authentication settings.',
    step1Title: 'Regional Matching',
    step1Body:
      'Filter verified dental laboratories by service region or connect with any registered partner across the network.',
    step2Title: 'Precision Prescriptions',
    step2Body:
      'Submit crowns, veneers, bridges, and implants using interactive FDI tooth selection, VITA shades, and due dates.',
    step3Title: 'Live Case Tracking',
    step3Body:
      'Follow every restoration step from submission and fabrication to quality check, dispatch, and clinic delivery.',
    step4Title: 'Instant Alerts & Chat',
    step4Body:
      'Coordinate shades, margins, and courier schedules in real time with live notifications on every update.',
    craftHeading: 'Built for everyday clinic and laboratory coordination',
    craftSub:
      'Replace fragmented emails and phone calls with one structured regional network where every order, message, and verification decision stays organized.',
    card1Tag: 'For Dental Clinics',
    card1Title: 'Submit cases with complete shade and tooth specs',
    card1Body:
      'Choose any registered lab in your region or nationwide, specify exact restoration details, and receive live updates straight in your dashboard.',
    card2Tag: 'For Dental Laboratories',
    card2Title: 'Manage queues, status stages, and direct clinic threads',
    card2Body:
      'Showcase regional specialties and turnaround windows, accept incoming orders, update tracking codes, and keep dentists notified instantly.',
    card3Tag: 'Quality Assurance',
    card3Title: 'Auditable event timelines from intake to delivery',
    card3Body:
      'Every status change creates an immutable timeline record shared between clinic, lab, and platform administrator.',
    adminKicker: 'Platform administration',
    adminHeading: 'Full control over regions, verified labs, clinics, and orders',
    adminBody:
      'Manage active service regions, verify or suspend laboratories and practices, oversee every active restoration order, and resolve status exceptions from one unified command dashboard.',
    adminFeat1: 'Region directory control',
    adminFeat2: 'Lab verification workflow',
    adminFeat3: 'Full order oversight',
    getStarted: 'Get started',
    footerTagline: 'Regional dental laboratory and clinic coordination platform.',
  },
  verify: {
    title: 'Verify your email address',
    bodyPrefix: 'We sent a verification link (not a code) to',
    bodySuffix: 'Click the link to activate secure clinic and lab access, then continue below.',
    continueBtn: 'I verified my email — continue',
    checkingBtn: 'Checking...',
    resendBtn: 'Resend verification email',
    sendingBtn: 'Sending...',
    sentTitle: 'Verification sent',
    sentBody: 'A fresh verification link was sent. Please check your Inbox and Spam/Bulk folder.',
    notVerifiedYet: 'Your email is not verified yet. Open the link in your email first, then click continue again.',
    spamHint: 'Can’t find it? Yahoo and Outlook often place automated verification links in Spam, Junk, or Bulk Mail. Search your mailbox for the sender below (wait 1–2 minutes).',
    senderLabel: 'Sender:',
  },
  onboarding: {
    kicker: 'Account setup',
    title: 'Complete your regional profile',
    subtitle:
      'Select your role and service region so LabLinks can connect you with the right partners.',
    noRegions:
      'No active service regions have been published yet. Please ask the LabLinks administrator to add regions before completing clinic or laboratory registration.',
    roleClinicTitle: 'Dentist / Dental Clinic',
    roleClinicDesc:
      'Browse regional labs, message ceramists, submit and track restorative orders.',
    roleLabTitle: 'Dental Laboratory',
    roleLabDesc:
      'List your lab by region, receive orders, update production status, and chat live.',
    dentistName: 'Dentist full name',
    leadContactName: 'Lead contact name',
    clinicName: 'Clinic / Practice name',
    labName: 'Laboratory name',
    serviceRegion: 'Service region',
    city: 'City',
    phonePrivate: 'Phone number (private)',
    whatsappPrivate: 'WhatsApp number (optional)',
    whatsappPlaceholder: '+964 770 000 0000',
    sameAsPhone: 'Same as phone',
    licenseId: 'License / Registration ID',
    optional: 'Optional',
    practiceFocus: 'Practice focus',
    specialties: 'Specialties',
    turnaroundDays: 'Turnaround (days)',
    startingPrice: 'Starting price',
    showcasePhoto: 'Showcase photo',
    labOverview: 'Laboratory overview',
    labOverviewPlaceholder:
      'Describe your digital workflow, materials, and regional courier pickup options...',
    completeBtn: 'Complete setup',
    savingBtn: 'Setting up workspace...',
    rolesNotice: 'Self-registration is available for Dentist / Dental Clinic or Dental Laboratory accounts only.',
  },
  account: {
    editProfileBtn: 'Account & contact',
    modalTitle: 'Account & contact details',
    modalSubtitle: 'Update your display name, phone number, and WhatsApp contact. No SMS or OTP verification is required.',
    displayNameLabel: 'Full name',
    phoneLabel: 'Phone number',
    whatsappLabel: 'WhatsApp number',
    noSmsNotice: 'Saved directly to your private profile — no SMS or OTP verification used.',
    saveBtn: 'Save changes',
    savingBtn: 'Saving...',
    savedMsg: 'Contact details updated.',
    securityHeading: 'Password & security',
    sendResetLinkBtn: 'Send password reset email',
    resetSentMsg: 'Password reset link sent to your email.',
    contactCol: 'Phone / WhatsApp',
  },
  overview: {
    adminKicker: 'Platform control overview',
    labKicker: 'Dental laboratory',
    clinicKicker: 'Dental clinic',
    welcome: 'Welcome back',
    openAdmin: 'Open admin control',
    viewIncoming: 'View incoming orders',
    orderFromLab: 'Order from a lab',
    kpiActiveOrders: 'Active orders',
    kpiDelivered: 'delivered',
    kpiLabsInRegion: 'Labs in region',
    kpiRegisteredLabs: 'Registered labs',
    kpiActiveRegions: 'active regions',
    kpiUnreadUpdates: 'Unread updates',
    kpiAlertsWord: 'alerts',
    kpiMessagesWord: 'messages',
    kpiOrderVolume: 'Order volume',
    kpiExcludesCancelled: 'Excludes cancelled',
    recentOrders: 'Recent orders',
    viewAll: 'View all',
    noOrders: 'No orders placed yet.',
    noOrdersAdminHint: 'Open Admin Control to create regions or load the sample regional network.',
    noOrdersClinicHint: 'Visit Regional Labs to submit your first restorative case.',
    noOrdersLabHint: 'Incoming orders from dentists will appear here as soon as they arrive.',
    labNewOrdersTitle: 'New orders',
    labNewOrdersSome: 'You have new orders waiting',
    labNewOrdersNone: 'No new orders right now',
    labNewMessagesTitle: 'New messages',
    labNewMessagesSome: 'You have unread messages',
    labNewMessagesNone: 'All messages read',
    labAlertsTitle: 'Notifications',
    labAlertsSome: 'You have new notifications',
    labAlertsNone: 'No new notifications',
    incomingOrdersHeading: 'Incoming orders',
    labActiveSuffix: 'active',
    labNewBadge: 'New',
    liveNotifications: 'Live notifications',
    seeAll: 'See all',
    noNotifications: 'No notifications yet. Updates arrive automatically in real time.',
    duePrefix: 'Due',
    labsServing: 'Labs serving',
    featuredLabs: 'Featured regional laboratories',
    fullDirectory: 'Full directory',
    orderBtn: 'Order',
  },
  labs: {
    title: 'Regional dental labs',
    subtitle:
      'Browse registered laboratories in your region or switch to all regions to message and place orders anywhere on the network.',
    myRegion: 'My region',
    allRegions: 'All regions',
    searchPlaceholder: 'Search labs by name, city, or specialty...',
    allSpecialties: 'All specialties',
    noLabsTitle: 'No matching laboratories found',
    noLabsEmpty: 'No dental laboratories are registered yet.',
    noLabsFiltered:
      'Try clearing your search or switching the region filter to view all registered laboratories.',
    showAllRegions: 'Show all regions',
    openAdmin: 'Open admin dashboard',
    dayTurnaround: 'day turnaround',
    messageBtn: 'Message',
    placeOrderBtn: 'Place order',
    viewLabBtn: 'Prices & gallery',
  },
  orders: {
    title: 'Order tracking',
    subtitle: 'Monitor restorative prescriptions in real time from submission to delivery.',
    newOrder: 'New order',
    searchPlaceholder: 'Search order #, lab, ref...',
    colOrder: 'Order',
    colClinicLab: 'Clinic / Lab',
    colRestoration: 'Restoration',
    colStatus: 'Status',
    colDueDate: 'Due date',
    colEstimate: 'Estimate',
    noOrdersTitle: 'No orders match this view',
    noOrdersEmpty: 'Place your first order from the Regional Labs directory.',
    noOrdersFiltered: 'Clear your filters to see all orders.',
  },
  orderModal: {
    title: 'New restorative order',
    turnaround: 'Standard turnaround',
    caseRef: 'Case reference',
    dueDate: 'Due date',
    priority: 'Priority',
    urgentFee: 'Urgent (+$45)',
    restorationType: 'Restoration type',
    material: 'Material specification',
    shade: 'VITA Shade',
    arch: 'Arch',
    fdiTitle: 'FDI tooth chart selection',
    fdiSubtitle: 'Click tooth positions to include in this prescription',
    selectedCount: 'selected',
    notesLabel: 'Clinical instructions & margin notes',
    notesPlaceholder: 'Occlusion preference, contact tightness, prep notes, digital scan reference...',
    estimatedTotal: 'Estimated total',
    submitBtn: 'Submit order',
    submittingBtn: 'Submitting...',
  },
  orderDrawer: {
    currentStage: 'Current stage',
    cancelledNotice: 'This order was cancelled and is closed to further fabrication changes.',
    clinicLabel: 'Clinic',
    labLabel: 'Dental laboratory',
    caseShade: 'Case reference · Shade',
    duePriority: 'Due date · Priority',
    materialArch: 'Material & arch',
    estimatedPrice: 'Estimated price',
    fdiTeeth: 'FDI teeth',
    trackingCode: 'Courier tracking code',
    clinicNotes: 'Clinic notes',
    noNotes: 'No notes provided.',
    labNotes: 'Lab technician notes',
    messageAboutOrder: 'Message about this order',
    adminUpdateHeading: 'Administrator / Lab status update',
    labUpdateHeading: 'Update production stage',
    stageLabel: 'Stage',
    courierPlaceholder: 'e.g. DBX-77412',
    labNotesLabel: 'Lab notes (visible to clinic)',
    labNotesPlaceholder: 'Sintering progress, margin checks, dispatch ETA...',
    timelineMsgLabel: 'Timeline update message',
    timelineMsgPlaceholder: 'e.g. Porcelain glaze complete, moving to QA.',
    saveUpdateNotify: 'Save update & notify',
    savingUpdate: 'Saving update...',
    modifyBeforeFab: 'Modify before fabrication starts',
    cancelOrder: 'Cancel order',
    saveNotes: 'Save notes',
    timelineTitle: 'Tracking timeline',
    noEvents: 'No timeline events recorded yet.',
    savedFeedback: 'Order updated and notification sent.',
    notesUpdatedFeedback: 'Order notes updated.',
    cancelledFeedback: 'Order cancelled.',
  },
  messages: {
    title: 'Messages',
    subtitle: 'Direct real-time conversations between dental clinics and registered laboratories.',
    emptyTitle: 'No conversations yet',
    emptyBody: 'Select any registered dental laboratory to start a shade consultation or discuss an active case.',
    browseLabs: 'Browse dental labs',
    newThread: 'New thread opened',
    startHint: 'Start the conversation below — messages arrive in real time.',
    composerPlaceholder: 'Write a message about shades, margins, or pickup...',
    sendBtn: 'Send',
  },
  notifications: {
    title: 'Notifications',
    subtitle: 'Live alerts for incoming orders, production milestones, messages, and lab approvals.',
    markAllRead: 'Mark all read',
    markRead: 'Mark read',
    emptyTitle: 'All caught up',
    emptyBody: 'Real-time order updates and messages will appear here as they happen.',
    recentAlerts: 'Recent alerts',
    noAlertsYet: 'No alerts yet.',
  },
  admin: {
    kicker: 'Administrator full control',
    title: 'Platform control dashboard',
    subtitle: 'Manage service regions, verify laboratories and clinics, govern user roles, and oversee all restorative orders.',
    loadSample: 'Load sample regional network',
    loadingSample: 'Loading sample network...',
    regions: 'Regions',
    labs: 'Labs',
    clinics: 'Clinics',
    orders: 'Orders',
    users: 'Users',
    addRegion: 'Add service region',
    regionName: 'Region name',
    code: 'Code',
    country: 'Country',
    coverageNotes: 'Coverage notes',
    createRegion: 'Create region',
    noRegions: 'No regions added yet. Create a region or load the sample regional network above.',
    pause: 'Pause',
    activate: 'Activate',
    registerLab: 'Register dental lab',
    labName: 'Laboratory name',
    licenseOptional: 'License ID (optional)',
    capabilitiesPlaceholder: 'Capabilities overview...',
    addVerifiedLab: 'Add verified lab',
    noLabs: 'No labs registered yet.',
    verify: 'Verify',
    unverify: 'Unverify',
    suspend: 'Suspend',
    restore: 'Restore',
    noClinics: 'No dental clinics registered yet.',
    leadDentist: 'Lead dentist',
    noOrders: 'No orders yet.',
    manage: 'Manage',
    noUsers: 'No users found.',
    nameCol: 'Name',
    sampleLoaded: 'Sample regional network loaded.',
    sampleExists: 'Sample network already exists — regions are populated.',
  },
  labProfile: {
    backToDirectory: 'Back to regional labs',
    tabPrices: 'Price List',
    tabGallery: 'Work Gallery',
    tabAbout: 'About & Details',
    priceListTitle: 'Standardized lab price list',
    priceListSubtitleOwner: 'Fill out the unified pricing form for your lab. Every clinic sees these rates automatically converted to their chosen currency.',
    priceListSubtitleViewer: 'Unified pricing template shared across all LabLinks laboratories for easy comparison.',
    baseCurrencyLabel: 'Lab base currency',
    convertedHint: 'Prices are entered in',
    colItem: 'Restoration',
    colMaterial: 'Material / Spec',
    colTurnaround: 'Days',
    colPrice: 'Unit price',
    colNotes: 'Notes',
    colAvailable: 'Available',
    available: 'Available',
    unavailable: 'Unavailable',
    notPricedYet: 'Not set',
    orderItemBtn: 'Order',
    savePricesBtn: 'Save price list',
    savingPricesBtn: 'Saving...',
    pricesSavedMsg: 'Standardized price list saved and published to clinics.',
    galleryTitle: 'Work photo gallery',
    gallerySubtitleOwner: 'Showcase your crowns, veneers, implants, and digital milling cases to attract clinics.',
    gallerySubtitleViewer: 'Completed clinical cases and craftsmanship samples from this laboratory.',
    addPhotoTitle: 'Add work photo',
    photoSourceUpload: 'Upload from device',
    photoSourceUrl: 'Image URL',
    choosePhotoBtn: 'Choose image file',
    imageUrlPlaceholder: 'https://example.com/photo.jpg',
    photoTitleLabel: 'Case title',
    photoTitlePlaceholder: 'e.g. Anterior E-max Veneers (A1)',
    photoCategoryLabel: 'Category',
    photoCaptionLabel: 'Details / caption (optional)',
    photoCaptionPlaceholder: 'Shade, material, or milling notes...',
    uploadPhotoBtn: 'Add to gallery',
    uploadingPhotoBtn: 'Adding photo...',
    photoAddedMsg: 'Photo added to your lab gallery.',
    photoDeletedMsg: 'Photo removed from gallery.',
    photoTooLargeMsg: 'Unable to process this image. Please try a smaller JPG or PNG file.',
    emptyGalleryTitle: 'No work photos yet',
    emptyGalleryOwner: 'Use the form above to upload your first restoration case photo.',
    emptyGalleryViewer: 'This laboratory has not added gallery photos yet.',
    allCategories: 'All categories',
    aboutTitle: 'Laboratory profile',
    licenseLabel: 'License / registration',
    specialtiesLabel: 'Specialties',
    turnaroundLabel: 'Standard turnaround',
    startingFromLabel: 'Starting from',
    editProfileTitle: 'Edit laboratory details',
    saveProfileBtn: 'Save details',
    profileSavedMsg: 'Laboratory profile updated.',
    ownerBadge: 'Managing your lab',
    labRateNote: 'Base price:',
    exactPriceNote: 'From lab price list',
    estimatedPriceNote: 'Estimated from starting rate',
    urgentLabel: 'Urgent',
  },
};

const ar: Translations = {
  common: {
    loadingWorkspace: 'جاري تحميل مساحة العمل...',
    signIn: 'تسجيل الدخول',
    signUp: 'إنشاء حساب',
    signOut: 'تسجيل الخروج',
    cancel: 'إلغاء',
    save: 'حفظ',
    delete: 'حذف',
    search: 'بحث',
    all: 'الكل',
    verified: 'موثق',
    active: 'نشط',
    paused: 'متوقف مؤقتاً',
    suspended: 'معلق',
    unread: 'غير مقروء',
    new: 'جديد',
    read: 'مقروء',
    days: 'أيام',
    unit: 'وحدة',
    units: 'وحدات',
    upper: 'علوي',
    lower: 'سفلي',
    both: 'كلاهما',
    standard: 'عادي',
    urgent: 'عاجل',
    alerts: 'التنبيهات',
    close: 'إغلاق',
    from: 'ابتداءً من',
    region: 'المنطقة',
    city: 'المدينة',
    role: 'الدور',
    email: 'البريد الإلكتروني',
    status: 'الحالة',
    actions: 'الإجراءات',
    clinic: 'عيادة',
    lab: 'مختبر',
    admin: 'مدير',
  },
  nav: {
    overview: 'نظرة عامة',
    labs: 'مختبرات المنطقة',
    myLab: 'صفحة مختبري',
    market: 'Dental X Items',
    jobs: 'الوظائف',
    orders: 'الطلبات',
    messages: 'الرسائل',
    notifications: 'الإشعارات',
    admin: 'لوحة الإدارة',
    workflow: 'آلية العمل',
    regions: 'المناطق',
    craftsmanship: 'الجودة',
    control: 'التحكم',
  },
  landing: {
    kicker: 'شبكة أسنان إقليمية · من العيادة إلى المختبر',
    heroTitle: 'اربط عيادة الأسنان بمختبرات موثوقة في منطقتك',
    heroSubtitle:
      'اكتشف مختبرات الأسنان الموثقة حسب المنطقة، أرسل طلبات التركيبات مع مخطط الأسنان الرقمي FDI، وتابع مراحل التصنيع مباشرة وتواصل مع الفنيين فوراً.',
    heroImgCaption: 'مسارات تصنيع إقليمية مباشرة',
    heroImgSub: 'من إرسال المسح الرقمي حتى التفريز والفحص المجهري والتسليم للعيادة',
    authTitleSignIn: 'تسجيل الدخول إلى LabLinks',
    authTitleSignUp: 'أنشئ حسابك',
    authSubtitle: 'للعيادات ومختبرات الأسنان وإدارة الشبكة',
    continueGoogle: 'المتابعة عبر Google',
    signUpGoogle: 'التسجيل عبر Google',
    connecting: 'جاري الاتصال...',
    useEmail: 'استخدم البريد الإلكتروني وكلمة المرور',
    hideEmail: 'إخفاء نموذج البريد',
    fullName: 'الاسم الكامل',
    emailAddress: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    passwordPlaceholder: '6 أحرف على الأقل',
    signInEmail: 'دخول بالبريد الإلكتروني',
    createAccount: 'إنشاء حساب',
    forgotPassword: 'نسيت كلمة المرور؟',
    resetTitle: 'استعادة كلمة المرور',
    resetSubtitle: 'أدخل بريدك الإلكتروني وسنرسل لك رابطاً مجانياً لإعادة تعيين كلمة المرور.',
    sendResetBtn: 'إرسال رابط الاستعادة',
    sendingResetBtn: 'جاري الإرسال...',
    resetSentMsg: 'تم إرسال رابط إعادة التعيين. تحقق من بريدك الوارد والرسائل غير المرغوب فيها.',
    backToSignIn: 'العودة لتسجيل الدخول',
    orDivider: 'أو عبر البريد الإلكتروني وكلمة المرور',
    anyEmailHint: 'يدعم Gmail و Yahoo و Outlook وأي بريد إلكتروني آخر',
    rbacNotice: 'التسجيل متاح كطبيب أسنان / عيادة أو مختبر أسنان فقط',
    errInvalidEmailPass: 'أدخل بريداً إلكترونياً صحيحاً وكلمة مرور من 6 أحرف على الأقل.',
    errEmailDisabled: 'تسجيل الدخول بالبريد وكلمة المرور غير مفعّل بعد في Firebase Console (Authentication → Sign-in method → Email/Password). يمكنك الدخول عبر Google حالياً.',
    errEmailInUse: 'هذا البريد مسجل بالفعل. انتقل إلى تسجيل الدخول.',
    errInvalidCred: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    errWeakPass: 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.',
    errTooManyRequests: 'محاولات كثيرة. يرجى الانتظار بضع دقائق والمحاولة مجدداً.',
    errPopupClosed: 'تم إغلاق نافذة تسجيل الدخول قبل الإكمال.',
    errUnauthorizedDomain: 'هذا النطاق غير مصرح به في إعدادات Firebase Authentication.',
    step1Title: 'ربط حسب المنطقة',
    step1Body: 'صفِّ المختبرات الموثقة حسب منطقتك أو تواصل مع أي مختبر مسجل في الشبكة.',
    step2Title: 'وصفات دقيقة',
    step2Body: 'أرسل التيجان والقشور والجسور والزرعات عبر اختيار الأسنان FDI والألوان VITA.',
    step3Title: 'تتبع مباشر',
    step3Body: 'تابع كل مرحلة من الإرسال والتصنيع حتى فحص الجودة والشحن والتسليم.',
    step4Title: 'تنبيهات ومحادثة فورية',
    step4Body: 'نسّق الألوان والحواف ومواعيد التوصيل مباشرة مع إشعارات لحظية.',
    craftHeading: 'مصمم لتنسيق يومي سلس بين العيادة والمختبر',
    craftSub: 'استبدل الرسائل المتفرقة والمكالمات بشبكة منظمة تجمع الطلبات والمحادثات والتوثيق في مكان واحد.',
    card1Tag: 'لعيادات الأسنان',
    card1Title: 'أرسل الحالات مع كامل تفاصيل اللون والأسنان',
    card1Body: 'اختر أي مختبر مسجل وحدد تفاصيل التركيبة وتلقَّ التحديثات مباشرة في لوحتك.',
    card2Tag: 'لمختبرات الأسنان',
    card2Title: 'إدارة الطوابير والمراحل والمحادثات المباشرة',
    card2Body: 'اعرض تخصصاتك ومواعيد التسليم واقبل الطلبات وحدّث رموز التتبع فوراً.',
    card3Tag: 'ضمان الجودة',
    card3Title: 'سجل زمني موثق من الاستلام حتى التسليم',
    card3Body: 'كل تغيير في الحالة ينشئ سجلاً واضحاً يظهر للعيادة والمختبر والإدارة.',
    adminKicker: 'إدارة المنصة',
    adminHeading: 'تحكم كامل بالمناطق والمختبرات والعيادات والطلبات',
    adminBody: 'أدر مناطق الخدمة، وثّق المختبرات والعيادات، راقب جميع الطلبات وعالج الاستثناءات من لوحة واحدة.',
    adminFeat1: 'إدارة دليل المناطق',
    adminFeat2: 'توثيق المختبرات',
    adminFeat3: 'إشراف كامل على الطلبات',
    getStarted: 'ابدأ الآن',
    footerTagline: 'منصة إقليمية لتنسيق العمل بين مختبرات وعيادات الأسنان.',
  },
  verify: {
    title: 'تأكيد بريدك الإلكتروني',
    bodyPrefix: 'أرسلنا رابط تفعيل (وليس رمزاً رقمياً) إلى',
    bodySuffix: 'افتح الرابط لتفعيل حسابك بأمان ثم اضغط متابعة أدناه.',
    continueBtn: 'تم تأكيد بريدي — متابعة',
    checkingBtn: 'جاري التحقق...',
    resendBtn: 'إعادة إرسال رابط التفعيل',
    sendingBtn: 'جاري الإرسال...',
    sentTitle: 'تم الإرسال',
    sentBody: 'تم إرسال رابط تفعيل جديد. يرجى فحص صندوق الوارد ومجلد الرسائل غير المرغوب فيها (Spam / Bulk).',
    notVerifiedYet: 'لم يتم تأكيد البريد الإلكتروني بعد. افتح رابط التفعيل في رسالتك أولاً ثم اضغط متابعة.',
    spamHint: 'لم تجد الرسالة؟ غالباً ما يضع بريد Yahoo و Outlook رسائل التفعيل التلقائية داخل مجلد الرسائل غير المرغوب فيها (Spam / Junk / Bulk). انتظر دقيقة إلى دقيقتين وابحث عن عنوان المرسل التالي:',
    senderLabel: 'المرسل:',
  },
  onboarding: {
    kicker: 'إعداد الحساب',
    title: 'أكمل ملفك الإقليمي',
    subtitle: 'اختر دورك ومنطقة الخدمة ليتم ربطك بالشركاء المناسبين.',
    noRegions: 'لا توجد مناطق خدمة نشطة حالياً. يرجى التواصل مع مدير المنصة لإضافة المناطق أولاً.',
    roleClinicTitle: 'طبيب / عيادة أسنان',
    roleClinicDesc: 'تصفح المختبرات، تواصل مع الفنيين، وأرسل وتتبع الطلبات.',
    roleLabTitle: 'مختبر أسنان',
    roleLabDesc: 'اعرض مختبرك حسب المنطقة، استقبل الطلبات، وحدّث مراحل الإنتاج.',
    dentistName: 'اسم طبيب الأسنان',
    leadContactName: 'اسم المسؤول',
    clinicName: 'اسم العيادة',
    labName: 'اسم المختبر',
    serviceRegion: 'منطقة الخدمة',
    city: 'المدينة',
    phonePrivate: 'رقم الهاتف (خاص بحسابك)',
    whatsappPrivate: 'رقم واتساب (اختياري)',
    whatsappPlaceholder: '+964 770 000 0000',
    sameAsPhone: 'نفس رقم الهاتف',
    licenseId: 'رقم الترخيص',
    optional: 'اختياري',
    practiceFocus: 'تخصص العيادة',
    specialties: 'التخصصات',
    turnaroundDays: 'مدة التسليم (أيام)',
    startingPrice: 'السعر الابتدائي',
    showcasePhoto: 'صورة العرض',
    labOverview: 'نبذة عن المختبر',
    labOverviewPlaceholder: 'اشرح سير العمل الرقمي والمواد وخيارات التوصيل...',
    completeBtn: 'إكمال الإعداد',
    savingBtn: 'جاري إعداد الحساب...',
    rolesNotice: 'التسجيل الذاتي متاح فقط لحسابات طبيب الأسنان / العيادة أو مختبر الأسنان.',
  },
  account: {
    editProfileBtn: 'الحساب والتواصل',
    modalTitle: 'بيانات الحساب والتواصل',
    modalSubtitle: 'حدّث اسمك ورقم هاتفك ورقم واتساب مباشرة دون الحاجة لتحقق SMS أو OTP.',
    displayNameLabel: 'الاسم الكامل',
    phoneLabel: 'رقم الهاتف',
    whatsappLabel: 'رقم واتساب',
    noSmsNotice: 'يُحفظ مباشرة في ملفك الشخصي الخاص دون إرسال رسائل SMS أو OTP.',
    saveBtn: 'حفظ التغييرات',
    savingBtn: 'جاري الحفظ...',
    savedMsg: 'تم تحديث بيانات التواصل بنجاح.',
    securityHeading: 'كلمة المرور والأمان',
    sendResetLinkBtn: 'إرسال رابط تغيير كلمة المرور',
    resetSentMsg: 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.',
    contactCol: 'الهاتف / واتساب',
  },
  overview: {
    adminKicker: 'ملخص إدارة المنصة',
    labKicker: 'مختبر أسنان',
    clinicKicker: 'عيادة أسنان',
    welcome: 'مرحباً بعودتك',
    openAdmin: 'فتح لوحة الإدارة',
    viewIncoming: 'عرض الطلبات الواردة',
    orderFromLab: 'اطلب من مختبر',
    kpiActiveOrders: 'الطلبات النشطة',
    kpiDelivered: 'مكتمل',
    kpiLabsInRegion: 'مختبرات منطقتك',
    kpiRegisteredLabs: 'المختبرات المسجلة',
    kpiActiveRegions: 'مناطق نشطة',
    kpiUnreadUpdates: 'تحديثات غير مقروءة',
    kpiAlertsWord: 'إشعار',
    kpiMessagesWord: 'رسالة',
    kpiOrderVolume: 'حجم الطلبات',
    kpiExcludesCancelled: 'باستثناء الملغاة',
    recentOrders: 'أحدث الطلبات',
    viewAll: 'عرض الكل',
    noOrders: 'لا توجد طلبات بعد.',
    noOrdersAdminHint: 'افتح لوحة الإدارة لإضافة المناطق أو تحميل شبكة تجريبية.',
    noOrdersClinicHint: 'تصفح مختبرات المنطقة لتقديم أول طلب.',
    noOrdersLabHint: 'ستظهر طلبات أطباء الأسنان الجديدة هنا فور وصولها.',
    labNewOrdersTitle: 'طلبات جديدة',
    labNewOrdersSome: 'لديك طلبات جديدة بانتظار المراجعة',
    labNewOrdersNone: 'لا توجد طلبات جديدة حالياً',
    labNewMessagesTitle: 'رسائل جديدة',
    labNewMessagesSome: 'لديك رسائل جديدة غير مقروءة',
    labNewMessagesNone: 'جميع الرسائل مقروءة',
    labAlertsTitle: 'الإشعارات',
    labAlertsSome: 'لديك إشعارات جديدة',
    labAlertsNone: 'لا توجد إشعارات جديدة',
    incomingOrdersHeading: 'الطلبات الواردة',
    labActiveSuffix: 'نشط',
    labNewBadge: 'جديد',
    liveNotifications: 'الإشعارات المباشرة',
    seeAll: 'عرض الكل',
    noNotifications: 'لا توجد إشعارات بعد. ستظهر التحديثات هنا فوراً.',
    duePrefix: 'التسليم',
    labsServing: 'مختبرات تخدم',
    featuredLabs: 'مختبرات مميزة في الشبكة',
    fullDirectory: 'الدليل الكامل',
    orderBtn: 'طلب',
  },
  labs: {
    title: 'مختبرات الأسنان الإقليمية',
    subtitle: 'تصفح المختبرات في منطقتك أو اعرض كل المناطق للتواصل وإرسال الطلبات لأي مختبر مسجل.',
    myRegion: 'منطقتي',
    allRegions: 'كل المناطق',
    searchPlaceholder: 'ابحث باسم المختبر أو المدينة أو التخصص...',
    allSpecialties: 'جميع التخصصات',
    noLabsTitle: 'لا توجد مختبرات مطابقة',
    noLabsEmpty: 'لم يتم تسجيل أي مختبرات أسنان بعد.',
    noLabsFiltered: 'حاول مسح البحث أو اختيار كل المناطق.',
    showAllRegions: 'عرض كل المناطق',
    openAdmin: 'فتح لوحة الإدارة',
    dayTurnaround: 'أيام تسليم',
    messageBtn: 'مراسلة',
    placeOrderBtn: 'إرسال طلب',
    viewLabBtn: 'الأسعار والمعرض',
  },
  orders: {
    title: 'تتبع الطلبات',
    subtitle: 'تابع طلبات التركيبات في الوقت الفعلي من الإرسال حتى التسليم.',
    newOrder: 'طلب جديد',
    searchPlaceholder: 'ابحث برقم الطلب أو المختبر...',
    colOrder: 'الطلب',
    colClinicLab: 'العيادة / المختبر',
    colRestoration: 'التركيبة',
    colStatus: 'الحالة',
    colDueDate: 'تاريخ التسليم',
    colEstimate: 'التكلفة التقديرية',
    noOrdersTitle: 'لا توجد طلبات مطابقة',
    noOrdersEmpty: 'قدّم أول طلب من دليل المختبرات الإقليمية.',
    noOrdersFiltered: 'امسح الفلاتر لعرض جميع الطلبات.',
  },
  orderModal: {
    title: 'طلب تركيبة جديد',
    turnaround: 'المدة القياسية',
    caseRef: 'مرجع الحالة',
    dueDate: 'تاريخ التسليم',
    priority: 'الأولوية',
    urgentFee: 'عاجل (+$45)',
    restorationType: 'نوع التركيبة',
    material: 'المادة',
    shade: 'اللون (VITA)',
    arch: 'الفك',
    fdiTitle: 'اختيار الأسنان (مخطط FDI)',
    fdiSubtitle: 'اضغط على أرقام الأسنان لتضمينها في الطلب',
    selectedCount: 'مختار',
    notesLabel: 'الملاحظات السريرية وتعليمات الحواف',
    notesPlaceholder: 'تفضيلات الإطباق والتماس وملاحظات التحضير...',
    estimatedTotal: 'الإجمالي التقديري',
    submitBtn: 'إرسال الطلب',
    submittingBtn: 'جاري الإرسال...',
  },
  orderDrawer: {
    currentStage: 'المرحلة الحالية',
    cancelledNotice: 'تم إلغاء هذا الطلب وأصبح مغلقاً أمام التعديلات.',
    clinicLabel: 'العيادة',
    labLabel: 'المختبر',
    caseShade: 'مرجع الحالة · اللون',
    duePriority: 'التسليم · الأولوية',
    materialArch: 'المادة والفك',
    estimatedPrice: 'السعر التقديري',
    fdiTeeth: 'الأسنان (FDI)',
    trackingCode: 'رمز تتبع الشحن',
    clinicNotes: 'ملاحظات العيادة',
    noNotes: 'لا توجد ملاحظات.',
    labNotes: 'ملاحظات الفني',
    messageAboutOrder: 'مراسلة حول هذا الطلب',
    adminUpdateHeading: 'تحديث الحالة (إدارة / مختبر)',
    labUpdateHeading: 'تحديث مرحلة الإنتاج',
    stageLabel: 'المرحلة',
    courierPlaceholder: 'مثال: DBX-77412',
    labNotesLabel: 'ملاحظات المختبر (تظهر للعيادة)',
    labNotesPlaceholder: 'حالة التلبيد، فحص الحواف، موعد الشحن...',
    timelineMsgLabel: 'رسالة السجل الزمني',
    timelineMsgPlaceholder: 'مثال: اكتمل التزجيج، انتقل لفحص الجودة.',
    saveUpdateNotify: 'حفظ وإرسال إشعار',
    savingUpdate: 'جاري الحفظ...',
    modifyBeforeFab: 'تعديل قبل بدء التصنيع',
    cancelOrder: 'إلغاء الطلب',
    saveNotes: 'حفظ الملاحظات',
    timelineTitle: 'سجل التتبع',
    noEvents: 'لا توجد تحديثات مسجلة بعد.',
    savedFeedback: 'تم تحديث الطلب وإرسال الإشعار.',
    notesUpdatedFeedback: 'تم حفظ ملاحظات الطلب.',
    cancelledFeedback: 'تم إلغاء الطلب.',
  },
  messages: {
    title: 'الرسائل',
    subtitle: 'محادثات مباشرة ولحظية بين عيادات الأسنان والمختبرات المسجلة.',
    emptyTitle: 'لا توجد محادثات بعد',
    emptyBody: 'اختر أي مختبر مسجل لبدء استشارة حول الألوان أو متابعة حالة نشطة.',
    browseLabs: 'تصفح المختبرات',
    newThread: 'محادثة جديدة',
    startHint: 'ابدأ المحادثة أدناه — تصل الرسائل فوراً.',
    composerPlaceholder: 'اكتب رسالة حول الألوان أو الحواف أو الاستلام...',
    sendBtn: 'إرسال',
  },
  notifications: {
    title: 'الإشعارات',
    subtitle: 'تنبيهات لحظية للطلبات الجديدة ومراحل الإنتاج والرسائل وتوثيق المختبرات.',
    markAllRead: 'تحديد الكل كمقروء',
    markRead: 'كمقروء',
    emptyTitle: 'لا توجد إشعارات جديدة',
    emptyBody: 'ستظهر تحديثات الطلبات والرسائل هنا فور حدوثها.',
    recentAlerts: 'أحدث التنبيهات',
    noAlertsYet: 'لا توجد تنبيهات بعد.',
  },
  admin: {
    kicker: 'صلاحيات الإدارة الكاملة',
    title: 'لوحة التحكم الإدارية',
    subtitle: 'إدارة المناطق وتوثيق المختبرات والعيادات والتحكم بالأدوار ومتابعة كل الطلبات.',
    loadSample: 'تحميل شبكة مناطق تجريبية',
    loadingSample: 'جاري تحميل الشبكة...',
    regions: 'المناطق',
    labs: 'المختبرات',
    clinics: 'العيادات',
    orders: 'الطلبات',
    users: 'المستخدمون',
    addRegion: 'إضافة منطقة خدمة',
    regionName: 'اسم المنطقة',
    code: 'الرمز',
    country: 'الدولة',
    coverageNotes: 'ملاحظات التغطية',
    createRegion: 'إنشاء المنطقة',
    noRegions: 'لا توجد مناطق بعد. أضف منطقة أو حمّل الشبكة التجريبية.',
    pause: 'إيقاف مؤقت',
    activate: 'تفعيل',
    registerLab: 'تسجيل مختبر أسنان',
    labName: 'اسم المختبر',
    licenseOptional: 'رقم الترخيص (اختياري)',
    capabilitiesPlaceholder: 'نبذة عن القدرات والتجهيزات...',
    addVerifiedLab: 'إضافة مختبر موثق',
    noLabs: 'لا توجد مختبرات مسجلة بعد.',
    verify: 'توثيق',
    unverify: 'إلغاء التوثيق',
    suspend: 'تعليق',
    restore: 'استعادة',
    noClinics: 'لا توجد عيادات مسجلة بعد.',
    leadDentist: 'الطبيب المسؤول',
    noOrders: 'لا توجد طلبات بعد.',
    manage: 'إدارة',
    noUsers: 'لا يوجد مستخدمون.',
    nameCol: 'الاسم',
    sampleLoaded: 'تم تحميل الشبكة التجريبية بنجاح.',
    sampleExists: 'الشبكة التجريبية موجودة مسبقاً.',
  },
  labProfile: {
    backToDirectory: 'العودة إلى دليل المختبرات',
    tabPrices: 'قائمة الأسعار',
    tabGallery: 'معرض الأعمال',
    tabAbout: 'نبذة وتفاصيل',
    priceListTitle: 'قائمة الأسعار الموحدة للمختبر',
    priceListSubtitleOwner: 'املأ الفورمة الموحدة لأسعار مختبرك. ستظهر الأسعار لجميع العيادات محوّلة تلقائياً إلى العملة التي تختارها العيادة.',
    priceListSubtitleViewer: 'نموذج أسعار ثابت وموحّد لجميع المختبرات لسهولة المقارنة بين الخدمات.',
    baseCurrencyLabel: 'عملة المختبر الأساسية',
    convertedHint: 'يتم إدخال الأسعار بعملة',
    colItem: 'نوع التركيبة',
    colMaterial: 'المادة / المواصفات',
    colTurnaround: 'الأيام',
    colPrice: 'سعر الوحدة',
    colNotes: 'ملاحظات',
    colAvailable: 'متوفر',
    available: 'متوفر',
    unavailable: 'غير متوفر',
    notPricedYet: 'غير محدد',
    orderItemBtn: 'اطلب الآن',
    savePricesBtn: 'حفظ قائمة الأسعار',
    savingPricesBtn: 'جاري الحفظ...',
    pricesSavedMsg: 'تم حفظ قائمة الأسعار الموحدة ونشرها للعيادات بنجاح.',
    galleryTitle: 'معرض صور الأعمال',
    gallerySubtitleOwner: 'أضف صوراً لأعمال مختبرك من تيجان وقشور وزراعات لتظهر لأطباء الأسنان.',
    gallerySubtitleViewer: 'نماذج حقيقية من أعمال وحالات هذا المختبر.',
    addPhotoTitle: 'إضافة صورة عمل جديدة',
    photoSourceUpload: 'رفع من الجهاز',
    photoSourceUrl: 'رابط صورة',
    choosePhotoBtn: 'اختر صورة من جهازك',
    imageUrlPlaceholder: 'https://example.com/photo.jpg',
    photoTitleLabel: 'عنوان الحالة',
    photoTitlePlaceholder: 'مثال: قشور إي ماكس أمامية (A1)',
    photoCategoryLabel: 'التصنيف',
    photoCaptionLabel: 'تفاصيل / وصف (اختياري)',
    photoCaptionPlaceholder: 'اللون، المادة، أو ملاحظات التصنيع...',
    uploadPhotoBtn: 'إضافة إلى المعرض',
    uploadingPhotoBtn: 'جاري الإضافة...',
    photoAddedMsg: 'تمت إضافة الصورة إلى معرض مختبرك.',
    photoDeletedMsg: 'تم حذف الصورة من المعرض.',
    photoTooLargeMsg: 'تعذّر معالجة الصورة. جرّب صورة أصغر بصيغة JPG أو PNG.',
    emptyGalleryTitle: 'لا توجد صور في المعرض بعد',
    emptyGalleryOwner: 'استخدم النموذج أعلاه لإضافة أول صورة من أعمال مختبرك.',
    emptyGalleryViewer: 'لم يضف هذا المختبر صوراً لأعماله بعد.',
    allCategories: 'كل التصنيفات',
    aboutTitle: 'ملف المختبر',
    licenseLabel: 'رقم الترخيص',
    specialtiesLabel: 'التخصصات',
    turnaroundLabel: 'مدة التسليم القياسية',
    startingFromLabel: 'ابتداءً من',
    editProfileTitle: 'تعديل بيانات المختبر',
    saveProfileBtn: 'حفظ التعديلات',
    profileSavedMsg: 'تم تحديث بيانات المختبر بنجاح.',
    ownerBadge: 'أنت تدير هذا المختبر',
    labRateNote: 'السعر الأصلي:',
    exactPriceNote: 'من قائمة أسعار المختبر',
    estimatedPriceNote: 'تقديري من السعر الابتدائي',
    urgentLabel: 'عاجل',
  },
};

const ku: Translations = {
  common: {
    loadingWorkspace: 'بارکردنی ژینگەی کار...',
    signIn: 'چوونەژوورەوە',
    signUp: 'خۆتۆمارکردن',
    signOut: 'چوونەدەرەوە',
    cancel: 'پاشگەزبوونەوە',
    save: 'پاشەکەوتکردن',
    delete: 'سڕینەوە',
    search: 'گەڕان',
    all: 'هەموو',
    verified: 'پشتڕاستکراوە',
    active: 'چالاک',
    paused: 'ڕاگیراو',
    suspended: 'هەڵپەسێردراو',
    unread: 'نەخوێندراو',
    new: 'نوێ',
    read: 'خوێندراو',
    days: 'ڕۆژ',
    unit: 'دانە',
    units: 'دانە',
    upper: 'سەرەوە',
    lower: 'خوارەوە',
    both: 'هەردووک',
    standard: 'ئاسایی',
    urgent: 'بەپەلە',
    alerts: 'ئاگادارییەکان',
    close: 'داخستن',
    from: 'لە',
    region: 'ناوچە',
    city: 'شار',
    role: 'ڕۆڵ',
    email: 'ئیمەیڵ',
    status: 'بارودۆخ',
    actions: 'کردارەکان',
    clinic: 'نۆرینگە',
    lab: 'تاقیگە',
    admin: 'بەڕێوەبەر',
  },
  nav: {
    overview: 'پوختە',
    labs: 'تاقیگەکانی ناوچە',
    myLab: 'پەڕەی تاقیگەکەم',
    market: 'Dental X Items',
    jobs: 'کارەکان',
    orders: 'داواکارییەکان',
    messages: 'پەیامەکان',
    notifications: 'ئاگادارییەکان',
    admin: 'کۆنتڕۆڵی بەڕێوەبەر',
    workflow: 'ڕێچکەی کار',
    regions: 'ناوچەکان',
    craftsmanship: 'کوالیتی',
    control: 'کۆنتڕۆڵ',
  },
  landing: {
    kicker: 'تۆڕی ددانسازی ناوچەیی · لە نۆرینگەوە بۆ تاقیگە',
    heroTitle: 'نۆرینگەکەت ببەستەرەوە بە تاقیگە باوەڕپێکراوەکانی ناوچەکەت',
    heroSubtitle:
      'تاقیگە پشتڕاستکراوەکانی ددان بەپێی ناوچە بدۆزەرەوە، داواکاری بە دیاریکردنی ددانی FDI بنێرە، هەموو قۆناغەکانی دروستکردن بەشێوەی ڕاستەوخۆ بەدواداچوون بکە و پەیوەندی ڕاستەوخۆ بگرە.',
    heroImgCaption: 'ڕێچکەی دروستکردنی ڕاستەوخۆی ناوچەیی',
    heroImgSub: 'لە ناردنی سکانی دیجیتاڵەوە تا بڕین و پشکنین و گەیاندن بۆ نۆرینگە',
    authTitleSignIn: 'چوونەژوورەوە بۆ LabLinks',
    authTitleSignUp: 'هەژمارەکەت دروست بکە',
    authSubtitle: 'بۆ نۆرینگە و تاقیگەکانی ددان و بەڕێوەبەران',
    continueGoogle: 'بەردەوامبوون لەگەڵ Google',
    signUpGoogle: 'تۆمارکردن لەگەڵ Google',
    connecting: 'پەیوەندیکردن...',
    useEmail: 'بەکارهێنانی ئیمەیڵ و وشەی نهێنی',
    hideEmail: 'شاردنەوەی فۆڕمی ئیمەیڵ',
    fullName: 'ناوی تەواو',
    emailAddress: 'ناونیشانی ئیمەیڵ',
    password: 'وشەی نهێنی',
    passwordPlaceholder: 'لانیکەم ٦ پیت یان ژمارە',
    signInEmail: 'چوونەژوورەوە بە ئیمەیڵ',
    createAccount: 'دروستکردنی هەژمار',
    forgotPassword: 'وشەی نهێنیت لەبیرچووە؟',
    resetTitle: 'گەڕاندنەوەی وشەی نهێنی',
    resetSubtitle: 'ئیمەیڵەکەت بنووسە بۆ ئەوەی بەستەرێکی بێبەرامبەری گۆڕینی وشەی نهێنیت بۆ بنێرین.',
    sendResetBtn: 'ناردنی بەستەر',
    sendingResetBtn: 'نێردراوە...',
    resetSentMsg: 'بەستەر نێردرا. ئیمەیڵەکەت بپشکنە.',
    backToSignIn: 'گەڕانەوە بۆ چوونەژوورەوە',
    orDivider: 'یان بە ئیمەیڵ و وشەی نهێنی',
    anyEmailHint: 'لەگەڵ Gmail و Yahoo و Outlook و هەر ئیمەیڵێکی تر کاردەکات',
    rbacNotice: 'تۆمارکردن تەنها وەک پزیشکی ددان / نۆرینگە یان تاقیگە',
    errInvalidEmailPass: 'ئیمەیڵێکی دروست و وشەی نهێنییەک لانیکەم 6 پیت بنووسە.',
    errEmailDisabled: 'چوونەژوورەوە بە ئیمەیڵ لە Firebase Console چالاک نەکراوە. تکایە Google بەکاربهێنە.',
    errEmailInUse: 'ئەم ئیمەیڵە پێشتر تۆمارکراوە.',
    errInvalidCred: 'ئیمەیڵ یان وشەی نهێنی هەڵەیە.',
    errWeakPass: 'وشەی نهێنی دەبێت لانیکەم 6 پیت بێت.',
    errTooManyRequests: 'هەوڵی زۆر دراوە. تکایە کەمێک چاوەڕوان بە.',
    errPopupClosed: 'پەنجەرەی چوونەژوورەوە داخرا.',
    errUnauthorizedDomain: 'ئەم دۆمەینە ڕێگەپێدراو نییە لە Firebase.',
    step1Title: 'گونجاندنی ناوچەیی',
    step1Body: 'تاقیگە پشتڕاستکراوەکان بەپێی ناوچە بپاڵێوە یان پەیوەندی بە هەر تاقیگەیەکی تۆمارکراو بکە.',
    step2Title: 'داواکاری ورد',
    step2Body: 'تاج، ڤینیر، پرد و چاندنەوە بنێرە بە دیاریکردنی ددانی FDI و ڕەنگی VITA.',
    step3Title: 'بەدواداچوونی ڕاستەوخۆ',
    step3Body: 'لە ناردن و دروستکردنەوە تا پشکنینی کوالیتی و ناردن و گەیشتن بەدواداچوون بکە.',
    step4Title: 'ئاگاداری و چاتی خێرا',
    step4Body: 'ڕەنگ و کاتی گەیاندن ڕاستەوخۆ ڕێکبخە لەگەڵ ئاگاداری خێرا.',
    craftHeading: 'بۆ هاوکاری ڕۆژانەی نۆرینگە و تاقیگە دروستکراوە',
    craftSub: 'پەیوەندی پچڕپچڕ بگۆڕە بە تۆڕێکی ڕێکخراو کە داواکاری و نامە و پشتڕاستکردنەوە لە یەک شوێن کۆدەکاتەوە.',
    card1Tag: 'بۆ نۆرینگەکانی ددان',
    card1Title: 'کەیسەکان بنێرە بە وردەکاری ڕەنگ و ددان',
    card1Body: 'هەر تاقیگەیەک هەڵبژێرە، وردەکاری دیاری بکە و نوێکارییەکان ڕاستەوخۆ ببینە.',
    card2Tag: 'بۆ تاقیگەکانی ددان',
    card2Title: 'بەڕێوەبردنی کار و قۆناغەکان و چات',
    card2Body: 'تایبەتمەندییەکانت نمایش بکە، داواکاری وەربگرە و کۆدی گەیاندن نوێ بکەرەوە.',
    card3Tag: 'دڵنیایی کوالیتی',
    card3Title: 'تۆماری ڕوون لە وەرگرتنەوە تا گەیاندن',
    card3Body: 'هەر گۆڕانکارییەک تۆمارێکی جێگیر دروست دەکات بۆ نۆرینگە و تاقیگە و بەڕێوەبەر.',
    adminKicker: 'بەڕێوەبردنی پلاتفۆرم',
    adminHeading: 'کۆنتڕۆڵی تەواو بەسەر ناوچە و تاقیگە و نۆرینگە و داواکارییەکان',
    adminBody: 'ناوچەکان بەڕێوە ببە، تاقیگە و نۆرینگە پشتڕاست بکەرەوە و هەموو داواکارییەکان لە یەک شوێن ببینە.',
    adminFeat1: 'بەڕێوەبردنی ناوچەکان',
    adminFeat2: 'پشتڕاستکردنەوەی تاقیگە',
    adminFeat3: 'چاودێری تەواوی داواکاری',
    getStarted: 'دەست پێبکە',
    footerTagline: 'پلاتفۆرمی ناوچەیی بۆ پەیوەندی نێوان تاقیگە و نۆرینگەکانی ددان.',
  },
  verify: {
    title: 'ئیمەیڵەکەت پشتڕاست بکەرەوە',
    bodyPrefix: 'بەستەرێکی پشتڕاستکردنەوەمان (نەک کۆد) نارد بۆ',
    bodySuffix: 'کلیک لە بەستەرەکە بکە بۆ چالاککردنی هەژمارەکەت و پاشان بەردەوامبە.',
    continueBtn: 'ئیمەیڵەکەم پشتڕاست کردەوە — بەردەوامبە',
    checkingBtn: 'دەپشکنرێت...',
    resendBtn: 'دووبارە ناردنی بەستەری پشتڕاستکردنەوە',
    sendingBtn: 'دەنێردرێت...',
    sentTitle: 'بەستەر نێردرا',
    sentBody: 'بەستەرێکی نوێ نێردرا. تکایە سندووقی هاتوو و فۆڵدەری Spam بپشکنە.',
    notVerifiedYet: 'ئیمەیڵەکەت هێشتا پشتڕاست نەکراوەتەوە. سەرەتا کلیک لە بەستەری ناو ئیمەیڵەکەت بکە.',
    spamHint: 'نەتدۆزییەوە؟ زۆرجار Yahoo و Outlook پەیامەکانی پشتڕاستکردنەوە دەخەنە فۆڵدەری Spam / Junk. ١ بۆ ٢ خولەک چاوەڕوان بە و بۆ ئەم ناونیشانە بگەڕێ:',
    senderLabel: 'نێردەر:',
  },
  onboarding: {
    kicker: 'ڕێکخستنی هەژمار',
    title: 'زانیارییە ناوچەییەکانت تەواو بکە',
    subtitle: 'ڕۆڵ و ناوچەی خزمەتگوزاریت هەڵبژێرە بۆ بەستنەوەت بە هاوبەشە گونجاوەکان.',
    noRegions: 'هێشتا هیچ ناوچەیەکی چالاک زیاد نەکراوە. تکایە بە بەڕێوەبەر بڵێ ناوچە زیاد بکات.',
    roleClinicTitle: 'پزیشک / نۆرینگەی ددان',
    roleClinicDesc: 'تاقیگەکان ببینە، پەیام بنێرە و داواکارییەکان بنێرە و بەدواداچوون بکە.',
    roleLabTitle: 'تاقیگەی ددان',
    roleLabDesc: 'تاقیگەکەت تۆمار بکە، داواکاری وەربگرە و قۆناغەکانی کار نوێ بکەرەوە.',
    dentistName: 'ناوی تەواوی پزیشک',
    leadContactName: 'ناوی بەرپرس',
    clinicName: 'ناوی نۆرینگە',
    labName: 'ناوی تاقیگە',
    serviceRegion: 'ناوچەی خزمەتگوزاری',
    city: 'شار',
    phonePrivate: 'ژمارەی تەلەفۆن (تایبەت)',
    whatsappPrivate: 'ژمارەی واتسئاپ (ئارەزوومەندانە)',
    whatsappPlaceholder: '+964 770 000 0000',
    sameAsPhone: 'هەمان ژمارەی تەلەفۆن',
    licenseId: 'ژمارەی مۆڵەت',
    optional: 'ئارەزوومەندانە',
    practiceFocus: 'جۆری کارکردنی نۆرینگە',
    specialties: 'تایبەتمەندییەکان',
    turnaroundDays: 'کاتی تەواوکردن (ڕۆژ)',
    startingPrice: 'نرخی سەرەتایی',
    showcasePhoto: 'وێنەی تاقیگە',
    labOverview: 'ناساندنی تاقیگە',
    labOverviewPlaceholder: 'شێوازی کاری دیجیتاڵی و کەرەستەکان و گەیاندن بنووسە...',
    completeBtn: 'تەواوکردنی ڕێکخستن',
    savingBtn: 'خەریکی ڕێکخستنە...',
    rolesNotice: 'تۆمارکردن تەنها بۆ پزیشکی ددان / نۆرینگە یان تاقیگەی ددان بەردەستە.',
  },
  account: {
    editProfileBtn: 'هەژمار و پەیوەندی',
    modalTitle: 'زانیاری هەژمار و پەیوەندی',
    modalSubtitle: 'ناو، ژمارەی تەلەفۆن و واتسئاپەکەت نوێ بکەرەوە بێ پێویستی بە SMS یان OTP.',
    displayNameLabel: 'ناوی تەواو',
    phoneLabel: 'ژمارەی تەلەفۆن',
    whatsappLabel: 'ژمارەی واتسئاپ',
    noSmsNotice: 'ڕاستەوخۆ پاشەکەوت دەبێت بێ SMS یان OTP.',
    saveBtn: 'پاشەکەوتکردن',
    savingBtn: 'پاشەکەوت دەکرێت...',
    savedMsg: 'زانیاری پەیوەندی نوێکرایەوە.',
    securityHeading: 'وشەی نهێنی و ئاسایش',
    sendResetLinkBtn: 'ناردنی بەستەری گۆڕینی وشەی نهێنی',
    resetSentMsg: 'بەستەر بۆ ئیمەیڵەکەت نێردرا.',
    contactCol: 'تەلەفۆن / واتسئاپ',
  },
  overview: {
    adminKicker: 'پوختەی بەڕێوەبردنی پلاتفۆرم',
    labKicker: 'تاقیگەی ددان',
    clinicKicker: 'نۆرینگەی ددان',
    welcome: 'بەخێربێیتەوە',
    openAdmin: 'کردنەوەی کۆنتڕۆڵی بەڕێوەبەر',
    viewIncoming: 'بینینی داواکارییە هاتووەکان',
    orderFromLab: 'داواکاری لە تاقیگە',
    kpiActiveOrders: 'داواکارییە چالاکەکان',
    kpiDelivered: 'گەیشتوو',
    kpiLabsInRegion: 'تاقیگەکانی ناوچە',
    kpiRegisteredLabs: 'تاقیگە تۆمارکراوەکان',
    kpiActiveRegions: 'ناوچەی چالاک',
    kpiUnreadUpdates: 'نوێکاری نەخوێندراو',
    kpiAlertsWord: 'ئاگاداری',
    kpiMessagesWord: 'پەیام',
    kpiOrderVolume: 'قەبارەی داواکاری',
    kpiExcludesCancelled: 'جگە لە هەڵوەشاوەکان',
    recentOrders: 'دواین داواکارییەکان',
    viewAll: 'هەموو ببینە',
    noOrders: 'هێشتا هیچ داواکارییەک نەنێردراوە.',
    noOrdersAdminHint: 'کۆنتڕۆڵی بەڕێوەبەر بکەرەوە بۆ زیادکردنی ناوچە یان تۆڕی نموونەیی.',
    noOrdersClinicHint: 'سەردانی تاقیگەکانی ناوچە بکە بۆ ناردنی یەکەم داواکاری.',
    noOrdersLabHint: 'داواکارییە نوێیەکانی پزیشکان لێرە دەردەکەون هەرکە بگەن.',
    labNewOrdersTitle: 'داواکاری نوێ',
    labNewOrdersSome: 'داواکاری نوێت هەیە',
    labNewOrdersNone: 'هیچ داواکارییەکی نوێ نییە',
    labNewMessagesTitle: 'پەیامی نوێ',
    labNewMessagesSome: 'پەیامی نەخوێندراوەت هەیە',
    labNewMessagesNone: 'هەموو پەیامەکان خوێندراونەتەوە',
    labAlertsTitle: 'ئاگادارییەکان',
    labAlertsSome: 'ئاگاداری نوێت هەیە',
    labAlertsNone: 'هیچ ئاگادارییەکی نوێ نییە',
    incomingOrdersHeading: 'داواکارییە هاتووەکان',
    labActiveSuffix: 'چالاک',
    labNewBadge: 'نوێ',
    liveNotifications: 'ئاگادارییە ڕاستەوخۆکان',
    seeAll: 'هەموو ببینە',
    noNotifications: 'هێشتا هیچ ئاگادارییەک نییە.',
    duePrefix: 'بەرواری گەیاندن',
    labsServing: 'تاقیگەکانی ناوچەی',
    featuredLabs: 'تاقیگە هەڵبژێردراوەکان',
    fullDirectory: 'ڕێبەری تەواو',
    orderBtn: 'داواکاری',
  },
  labs: {
    title: 'تاقیگەکانی ددانی ناوچە',
    subtitle: 'تاقیگەکانی ناوچەکەت ببینە یان بگۆڕە بۆ هەموو ناوچەکان بۆ ناردنی پەیام و داواکاری.',
    myRegion: 'ناوچەکەم',
    allRegions: 'هەموو ناوچەکان',
    searchPlaceholder: 'گەڕان بەپێی ناو، شار یان تایبەتمەندی...',
    allSpecialties: 'هەموو تایبەتمەندییەکان',
    noLabsTitle: 'هیچ تاقیگەیەک نەدۆزرایەوە',
    noLabsEmpty: 'هێشتا هیچ تاقیگەیەک تۆمار نەکراوە.',
    noLabsFiltered: 'گەڕانەکەت پاک بکەرەوە یان هەموو ناوچەکان هەڵبژێرە.',
    showAllRegions: 'پیشاندانی هەموو ناوچەکان',
    openAdmin: 'کردنەوەی بەڕێوەبەرایەتی',
    dayTurnaround: 'ڕۆژ بۆ تەواوکردن',
    messageBtn: 'پەیام',
    placeOrderBtn: 'ناردنی داواکاری',
    viewLabBtn: 'نرخ و گالەری',
  },
  orders: {
    title: 'بەدواداچوونی داواکاری',
    subtitle: 'لە ناردنەوە تا گەیشتن بەشێوەی ڕاستەوخۆ چاودێری داواکارییەکان بکە.',
    newOrder: 'داواکاری نوێ',
    searchPlaceholder: 'گەڕان بە ژمارە، تاقیگە، نۆرینگە...',
    colOrder: 'داواکاری',
    colClinicLab: 'نۆرینگە / تاقیگە',
    colRestoration: 'جۆری کار',
    colStatus: 'بارودۆخ',
    colDueDate: 'بەرواری گەیاندن',
    colEstimate: 'نرخی مەزەندەکراو',
    noOrdersTitle: 'هیچ داواکارییەک نەدۆزرایەوە',
    noOrdersEmpty: 'یەکەم داواکاریت لە تاقیگەکانی ناوچە بنێرە.',
    noOrdersFiltered: 'پاڵاوتنەکان پاک بکەرەوە.',
  },
  orderModal: {
    title: 'داواکاری نوێ',
    turnaround: 'کاتی ئاسایی',
    caseRef: 'کۆدی کەیس',
    dueDate: 'بەرواری گەیاندن',
    priority: 'گرنگی',
    urgentFee: 'بەپەلە (+$45)',
    restorationType: 'جۆری کار',
    material: 'ماددە',
    shade: 'ڕەنگ (VITA)',
    arch: 'چەناگە',
    fdiTitle: 'هەڵبژاردنی ددانەکان (FDI)',
    fdiSubtitle: 'کلیک لە ژمارەی ددانەکان بکە بۆ زیادکردنیان',
    selectedCount: 'هەڵبژێردراو',
    notesLabel: 'تێبینییە پزیشکییەکان',
    notesPlaceholder: 'تێبینی پەیوەندی و لێوار و سکانی دیجیتاڵ...',
    estimatedTotal: 'کۆی گشتی مەزەندەکراو',
    submitBtn: 'ناردنی داواکاری',
    submittingBtn: 'خەریکی ناردنە...',
  },
  orderDrawer: {
    currentStage: 'قۆناغی ئێستا',
    cancelledNotice: 'ئەم داواکارییە هەڵوەشێنراوەتەوە و داخراوە.',
    clinicLabel: 'نۆرینگە',
    labLabel: 'تاقیگە',
    caseShade: 'کۆدی کەیس · ڕەنگ',
    duePriority: 'بەروار · گرنگی',
    materialArch: 'ماددە و چەناگە',
    estimatedPrice: 'نرخی مەزەندەکراو',
    fdiTeeth: 'ددانەکان (FDI)',
    trackingCode: 'کۆدی گەیاندن',
    clinicNotes: 'تێبینی نۆرینگە',
    noNotes: 'هیچ تێبینییەک نییە.',
    labNotes: 'تێبینی تاقیگە',
    messageAboutOrder: 'پەیام دەربارەی ئەم داواکارییە',
    adminUpdateHeading: 'نوێکردنەوەی بارودۆخ (بەڕێوەبەر / تاقیگە)',
    labUpdateHeading: 'نوێکردنەوەی قۆناغی دروستکردن',
    stageLabel: 'قۆناغ',
    courierPlaceholder: 'نموونە: DBX-77412',
    labNotesLabel: 'تێبینی تاقیگە (نۆرینگە دەیبیینێت)',
    labNotesPlaceholder: 'بەرەوپێشچوونی کار و کاتی گەیاندن...',
    timelineMsgLabel: 'پەیامی هێڵی کات',
    timelineMsgPlaceholder: 'نموونە: کارەکە تەواو بوو و نێردرا بۆ پشکنین.',
    saveUpdateNotify: 'پاشەکەوت و ئاگادارکردنەوە',
    savingUpdate: 'خەریکی پاشەکەوتە...',
    modifyBeforeFab: 'گۆڕانکاری پێش دەستپێکردن',
    cancelOrder: 'هەڵوەشاندنەوەی داواکاری',
    saveNotes: 'پاشەکەوتی تێبینی',
    timelineTitle: 'هێڵی کاتی بەدواداچوون',
    noEvents: 'هێشتا هیچ ڕووداوێک تۆمار نەکراوە.',
    savedFeedback: 'داواکاری نوێکرایەوە و ئاگاداری نێردرا.',
    notesUpdatedFeedback: 'تێبینییەکان پاشەکەوت کران.',
    cancelledFeedback: 'داواکاری هەڵوەشێنرایەوە.',
  },
  messages: {
    title: 'پەیامەکان',
    subtitle: 'گفتوگۆی ڕاستەوخۆ لە نێوان نۆرینگە و تاقیگە تۆمارکراوەکان.',
    emptyTitle: 'هێشتا هیچ گفتوگۆیەک نییە',
    emptyBody: 'هەر تاقیگەیەک هەڵبژێرە بۆ دەستپێکردنی گفتوگۆ.',
    browseLabs: 'تاقیگەکان ببینە',
    newThread: 'گفتوگۆی نوێ',
    startHint: 'لە خوارەوە نامەکەت بنووسە — پەیامەکان ڕاستەوخۆ دەگەن.',
    composerPlaceholder: 'پەیامێک دەربارەی ڕەنگ یان گەیاندن بنووسە...',
    sendBtn: 'ناردن',
  },
  notifications: {
    title: 'ئاگادارییەکان',
    subtitle: 'ئاگاداری ڕاستەوخۆ بۆ داواکاری نوێ و گۆڕینی قۆناغ و پەیامەکان.',
    markAllRead: 'هەموو وەک خوێندراو نیشان بدە',
    markRead: 'خوێندراو',
    emptyTitle: 'هیچ ئاگادارییەکی نوێ نییە',
    emptyBody: 'نوێکارییەکانی داواکاری و پەیامەکان لێرە دەردەکەون.',
    recentAlerts: 'دواین ئاگادارییەکان',
    noAlertsYet: 'هێشتا هیچ ئاگادارییەک نییە.',
  },
  admin: {
    kicker: 'دەسەڵاتی تەواوی بەڕێوەبەر',
    title: 'داشبۆردی کۆنتڕۆڵی پلاتفۆرم',
    subtitle: 'بەڕێوەبردنی ناوچەکان و پشتڕاستکردنەوەی تاقیگە و نۆرینگەکان و چاودێری هەموو داواکارییەکان.',
    loadSample: 'بارکردنی تۆڕی نموونەیی',
    loadingSample: 'خەریکی بارکردنە...',
    regions: 'ناوچەکان',
    labs: 'تاقیگەکان',
    clinics: 'نۆرینگەکان',
    orders: 'داواکارییەکان',
    users: 'بەکارهێنەران',
    addRegion: 'زیادکردنی ناوچە',
    regionName: 'ناوی ناوچە',
    code: 'کۆد',
    country: 'وڵات',
    coverageNotes: 'تێبینی ناوچە',
    createRegion: 'دروستکردنی ناوچە',
    noRegions: 'هێشتا ناوچە زیاد نەکراوە.',
    pause: 'ڕاگرتن',
    activate: 'چالاککردن',
    registerLab: 'تۆمارکردنی تاقیگە',
    labName: 'ناوی تاقیگە',
    licenseOptional: 'ژمارەی مۆڵەت (ئارەزوومەندانە)',
    capabilitiesPlaceholder: 'تواناکانی تاقیگە...',
    addVerifiedLab: 'زیادکردنی تاقیگەی پشتڕاستکراو',
    noLabs: 'هێشتا تاقیگە نییە.',
    verify: 'پشتڕاستکردنەوە',
    unverify: 'لابردنی پشتڕاستکردنەوە',
    suspend: 'هەڵپەساردن',
    restore: 'گەڕاندنەوە',
    noClinics: 'هێشتا نۆرینگە نییە.',
    leadDentist: 'پزیشکی سەرەکی',
    noOrders: 'هێشتا داواکاری نییە.',
    manage: 'بەڕێوەبردن',
    noUsers: 'بەکارهێنەر نییە.',
    nameCol: 'ناو',
    sampleLoaded: 'تۆڕی نموونەیی بارکرا.',
    sampleExists: 'تۆڕی نموونەیی پێشتر هەیە.',
  },
  labProfile: {
    backToDirectory: 'گەڕانەوە بۆ تاقیگەکان',
    tabPrices: 'لیستی نرخەکان',
    tabGallery: 'گالەری کارەکان',
    tabAbout: 'دەربارە و وردەکاری',
    priceListTitle: 'لیستی نرخی یەکگرتووی تاقیگە',
    priceListSubtitleOwner: 'فۆڕمی یەکگرتووی نرخەکانی تاقیگەکەت پڕبکەرەوە. هەموو نۆرینگەکان نرخەکان بە دراوی هەڵبژێردراوی خۆیان دەبینن.',
    priceListSubtitleViewer: 'فۆڕمێکی یەکگرتووی نرخ بۆ هەموو تاقیگەکان بۆ بەراوردکردنی ئاسان.',
    baseCurrencyLabel: 'دراوی سەرەکی تاقیگە',
    convertedHint: 'نرخەکان تۆمار دەکرێن بە دراوی',
    colItem: 'جۆری کار',
    colMaterial: 'کەرەستە / جۆر',
    colTurnaround: 'ڕۆژ',
    colPrice: 'نرخی دانە',
    colNotes: 'تێبینی',
    colAvailable: 'بەردەستە',
    available: 'بەردەستە',
    unavailable: 'بەردەست نییە',
    notPricedYet: 'دیاری نەکراوە',
    orderItemBtn: 'داواکردن',
    savePricesBtn: 'پاشەکەوتکردنی نرخەکان',
    savingPricesBtn: 'پاشەکەوت دەکرێت...',
    pricesSavedMsg: 'لیستی نرخەکان پاشەکەوتکرا و بڵاوکرایەوە.',
    galleryTitle: 'گالەری وێنەی کارەکان',
    gallerySubtitleOwner: 'وێنەی تاج، ڤینیر و کارەکانی تاقیگەکەت زیاد بکە بۆ نۆرینگەکان.',
    gallerySubtitleViewer: 'نموونەی کارە ئەنجامدراوەکانی ئەم تاقیگەیە.',
    addPhotoTitle: 'زیادکردنی وێنەی نوێ',
    photoSourceUpload: 'بارکردن لە ئامێرەوە',
    photoSourceUrl: 'بەستەری وێنە',
    choosePhotoBtn: 'وێنەیەک هەڵبژێرە',
    imageUrlPlaceholder: 'https://example.com/photo.jpg',
    photoTitleLabel: 'ناونیشانی کار',
    photoTitlePlaceholder: 'نموونە: ڤینیری ئێماکس (A1)',
    photoCategoryLabel: 'هاوپۆل',
    photoCaptionLabel: 'وردەکاری (ئارەزوومەندانە)',
    photoCaptionPlaceholder: 'ڕەنگ، کەرەستە، یان تێبینی...',
    uploadPhotoBtn: 'زیادکردن بۆ گالەری',
    uploadingPhotoBtn: 'زیاد دەکرێت...',
    photoAddedMsg: 'وێنەکە زیادکرا بۆ گالەری.',
    photoDeletedMsg: 'وێنەکە سڕایەوە.',
    photoTooLargeMsg: 'نەتوانرا وێنەکە باربکرێت. وێنەیەکی بچووکتر تاقی بکەرەوە.',
    emptyGalleryTitle: 'هێشتا هیچ وێنەیەک نییە',
    emptyGalleryOwner: 'فۆڕمی سەرەوە بەکاربهێنە بۆ زیادکردنی یەکەم وێنەی کارەکەت.',
    emptyGalleryViewer: 'ئەم تاقیگەیە هێشتا وێنەی زیادی نەکردووە.',
    allCategories: 'هەموو جۆرەکان',
    aboutTitle: 'پڕۆفایلی تاقیگە',
    licenseLabel: 'ژمارەی مۆڵەت',
    specialtiesLabel: 'پسپۆڕییەکان',
    turnaroundLabel: 'ماوەی گەیاندن',
    startingFromLabel: 'دەستپێک لە',
    editProfileTitle: 'دەستکاریکردنی زانیاری تاقیگە',
    saveProfileBtn: 'پاشەکەوتکردن',
    profileSavedMsg: 'زانیاری تاقیگە نوێکرایەوە.',
    ownerBadge: 'تۆ بەڕێوەبەری ئەم تاقیگەیەیت',
    labRateNote: 'نرخی بنەڕەتی:',
    exactPriceNote: 'لە لیستی نرخی تاقیگە',
    estimatedPriceNote: 'مەزەندەکراو لە نرخی سەرەتا',
    urgentLabel: 'بەپەلە',
  },
};

const tr: Translations = {
  common: {
    loadingWorkspace: 'Çalışma alanı yükleniyor...',
    signIn: 'Giriş yap',
    signUp: 'Kayıt ol',
    signOut: 'Çıkış yap',
    cancel: 'İptal',
    save: 'Kaydet',
    delete: 'Sil',
    search: 'Ara',
    all: 'Tümü',
    verified: 'Doğrulanmış',
    active: 'Aktif',
    paused: 'Duraklatıldı',
    suspended: 'Askıda',
    unread: 'Okunmamış',
    new: 'Yeni',
    read: 'Okundu',
    days: 'gün',
    unit: 'birim',
    units: 'birim',
    upper: 'Üst',
    lower: 'Alt',
    both: 'Her ikisi',
    standard: 'Standart',
    urgent: 'Acil',
    alerts: 'Bildirimler',
    close: 'Kapat',
    from: 'Başlangıç',
    region: 'Bölge',
    city: 'Şehir',
    role: 'Rol',
    email: 'E-posta',
    status: 'Durum',
    actions: 'İşlemler',
    clinic: 'Klinik',
    lab: 'Laboratuvar',
    admin: 'Yönetici',
  },
  nav: {
    overview: 'Genel Bakış',
    labs: 'Bölgesel Laboratuvarlar',
    myLab: 'Laboratuvar Sayfam',
    market: 'Dental X Items',
    jobs: 'İş İlanları',
    orders: 'Siparişler',
    messages: 'Mesajlar',
    notifications: 'Bildirimler',
    admin: 'Yönetici Paneli',
    workflow: 'İş Akışı',
    regions: 'Bölgeler',
    craftsmanship: 'Kalite',
    control: 'Kontrol',
  },
  landing: {
    kicker: 'Bölgesel diş ağı · Klinikten laboratuvara',
    heroTitle: 'Diş kliniğinizi bölgenizdeki güvenilir laboratuvarlara bağlayın',
    heroSubtitle:
      'Hizmet bölgesine göre doğrulanmış diş laboratuvarlarını keşfedin, FDI diş seçimiyle restoratif sipariş oluşturun, üretim aşamalarını canlı takip edin ve teknisyenlerle doğrudan mesajlaşın.',
    heroImgCaption: 'Doğrudan bölgesel üretim hatları',
    heroImgSub: 'Dijital taramadan kazımaya, mikroskop kontrolüne ve kliniğe teslimata kadar',
    authTitleSignIn: "LabLinks'e giriş yap",
    authTitleSignUp: 'Hesabınızı oluşturun',
    authSubtitle: 'Klinikler, diş laboratuvarları ve ağ yöneticileri',
    continueGoogle: 'Google ile devam et',
    signUpGoogle: 'Google ile kayıt ol',
    connecting: 'Bağlanıyor...',
    useEmail: 'E-posta ve şifre kullan',
    hideEmail: 'E-posta formunu gizle',
    fullName: 'Ad soyad',
    emailAddress: 'E-posta adresi',
    password: 'Şifre',
    passwordPlaceholder: 'En az 6 karakter',
    signInEmail: 'E-posta ile giriş yap',
    createAccount: 'Hesap oluştur',
    forgotPassword: 'Şifremi unuttum?',
    resetTitle: 'Şifrenizi sıfırlayın',
    resetSubtitle: 'E-posta adresinizi girin, ücretsiz şifre sıfırlama bağlantısı gönderelim.',
    sendResetBtn: 'Sıfırlama bağlantısı gönder',
    sendingResetBtn: 'Gönderiliyor...',
    resetSentMsg: 'Şifre sıfırlama bağlantısı gönderildi. Gelen kutunuzu kontrol edin.',
    backToSignIn: 'Girişe dön',
    orDivider: 'veya e-posta ve şifre kullanın',
    anyEmailHint: 'Gmail, Yahoo, Outlook ve tüm e-posta sağlayıcıları desteklenir',
    rbacNotice: 'Yalnızca Diş Hekimi / Klinik veya Diş Laboratuvarı olarak kayıt olun',
    errInvalidEmailPass: 'Geçerli bir e-posta ve en az 6 karakterli bir şifre girin.',
    errEmailDisabled: 'E-posta/Şifre girişi Firebase Console içinde henüz etkinleştirilmedi. Şimdilik Google ile giriş yapın.',
    errEmailInUse: 'Bu e-posta zaten kayıtlı. Giriş yap sekmesine geçin.',
    errInvalidCred: 'E-posta veya şifre hatalı.',
    errWeakPass: 'Şifre en az 6 karakter olmalıdır.',
    errTooManyRequests: 'Çok fazla deneme. Lütfen birkaç dakika bekleyin.',
    errPopupClosed: 'Giriş penceresi tamamlanmadan kapatıldı.',
    errUnauthorizedDomain: 'Bu alan adı Firebase Authentication ayarlarında yetkilendirilmemiş.',
    step1Title: 'Bölgesel Eşleştirme',
    step1Body: 'Doğrulanmış laboratuvarları bölgeye göre filtreleyin veya ağdaki herhangi bir kayıtlı laboratuvara ulaşın.',
    step2Title: 'Hassas Reçeteler',
    step2Body: 'FDI diş seçimi, VITA renkleri ve teslim tarihleriyle kuron, laminate, köprü ve implant siparişi verin.',
    step3Title: 'Canlı Sipariş Takibi',
    step3Body: 'Gönderimden üretime, kalite kontrolden kargo ve teslimata kadar her adımı izleyin.',
    step4Title: 'Anlık Bildirim ve Sohbet',
    step4Body: 'Renk, kenar ve kurye planlarını anlık bildirimlerle eş zamanlı koordine edin.',
    craftHeading: 'Günlük klinik ve laboratuvar koordinasyonu için tasarlandı',
    craftSub: 'Dağınık e-posta ve telefon trafiğini, her sipariş ve mesajın düzenli kaldığı tek bir bölgesel ağla değiştirin.',
    card1Tag: 'Diş Klinikleri İçin',
    card1Title: 'Eksiksiz renk ve diş bilgileriyle vaka gönderin',
    card1Body: 'Bölgenizdeki veya tüm ağdaki kayıtlı laboratuvarları seçin ve canlı güncellemeleri panelinizde görün.',
    card2Tag: 'Diş Laboratuvarları İçin',
    card2Title: 'Sipariş sırasını, aşamaları ve klinik mesajlarını yönetin',
    card2Body: 'Uzmanlık alanlarınızı ve teslim sürelerinizi paylaşın, siparişleri kabul edip kargo kodu ekleyin.',
    card3Tag: 'Kalite Güvencesi',
    card3Title: 'Kabulden teslimata izlenebilir zaman çizelgesi',
    card3Body: 'Her durum değişikliği klinik, laboratuvar ve yöneticiyle paylaşılan değiştirilemez bir kayıt oluşturur.',
    adminKicker: 'Platform yönetimi',
    adminHeading: 'Bölgeler, doğrulanmış laboratuvarlar, klinikler ve siparişler üzerinde tam kontrol',
    adminBody: 'Aktif bölgeleri yönetin, laboratuvarları ve klinikleri doğrulayın, tüm siparişleri denetleyin.',
    adminFeat1: 'Bölge dizini kontrolü',
    adminFeat2: 'Laboratuvar doğrulama süreci',
    adminFeat3: 'Tam sipariş gözetimi',
    getStarted: 'Başlayın',
    footerTagline: 'Bölgesel diş laboratuvarı ve klinik koordinasyon platformu.',
  },
  verify: {
    title: 'E-posta adresinizi doğrulayın',
    bodyPrefix: 'Doğrulama bağlantısı (kod değil) şu adrese gönderildi:',
    bodySuffix: 'Güvenli erişimi etkinleştirmek için bağlantıya tıklayın ve aşağıdan devam edin.',
    continueBtn: 'E-postamı doğruladım — devam et',
    checkingBtn: 'Kontrol ediliyor...',
    resendBtn: 'Doğrulama e-postasını tekrar gönder',
    sendingBtn: 'Gönderiliyor...',
    sentTitle: 'Bağlantı gönderildi',
    sentBody: 'Yeni bir doğrulama bağlantısı gönderildi. Gelen kutunuzu ve Spam/Gereksiz klasörünü kontrol edin.',
    notVerifiedYet: 'E-posta adresiniz henüz doğrulanmadı. Önce e-postadaki bağlantıyı açın, ardından tekrar devam edin.',
    spamHint: 'Bulamıyor musunuz? Yahoo ve Outlook otomatik doğrulama e-postalarını sık sık Spam/Gereksiz klasörüne taşır. 1–2 dakika bekleyip aşağıdaki göndereni arayın:',
    senderLabel: 'Gönderen:',
  },
  onboarding: {
    kicker: 'Hesap kurulumu',
    title: 'Bölgesel profilinizi tamamlayın',
    subtitle: 'LabLinks’in sizi doğru ortaklarla bağlaması için rolünüzü ve bölgenizi seçin.',
    noRegions: 'Henüz aktif hizmet bölgesi eklenmemiş. Lütfen yöneticinin bölge eklemesini bekleyin.',
    roleClinicTitle: 'Diş Hekimi / Klinik',
    roleClinicDesc: 'Bölgesel laboratuvarları inceleyin, mesajlaşın, sipariş verip takip edin.',
    roleLabTitle: 'Diş Laboratuvarı',
    roleLabDesc: 'Laboratuvarınızı bölgeye kaydedin, sipariş alın ve üretim aşamalarını güncelleyin.',
    dentistName: 'Hekim ad soyad',
    leadContactName: 'Yetkili ad soyad',
    clinicName: 'Klinik adı',
    labName: 'Laboratuvar adı',
    serviceRegion: 'Hizmet bölgesi',
    city: 'Şehir',
    phonePrivate: 'Telefon (hesabınıza özel)',
    whatsappPrivate: 'WhatsApp numarası (isteğe bağlı)',
    whatsappPlaceholder: '+90 555 000 00 00',
    sameAsPhone: 'Telefonla aynı',
    licenseId: 'Ruhsat / Kayıt No',
    optional: 'İsteğe bağlı',
    practiceFocus: 'Klinik odağı',
    specialties: 'Uzmanlıklar',
    turnaroundDays: 'Teslim süresi (gün)',
    startingPrice: 'Başlangıç fiyatı',
    showcasePhoto: 'Vitrin fotoğrafı',
    labOverview: 'Laboratuvar özeti',
    labOverviewPlaceholder: 'Dijital iş akışınızı, malzemelerinizi ve bölgesel kurye seçeneklerinizi açıklayın...',
    completeBtn: 'Kurulumu tamamla',
    savingBtn: 'Çalışma alanı hazırlanıyor...',
    rolesNotice: 'Kayıt yalnızca Diş Hekimi / Klinik veya Diş Laboratuvarı hesapları içindir.',
  },
  account: {
    editProfileBtn: 'Hesap ve iletişim',
    modalTitle: 'Hesap ve iletişim bilgileri',
    modalSubtitle: 'Adınızı, telefon ve WhatsApp numaranızı SMS veya OTP olmadan güncelleyin.',
    displayNameLabel: 'Ad soyad',
    phoneLabel: 'Telefon numarası',
    whatsappLabel: 'WhatsApp numarası',
    noSmsNotice: 'SMS veya OTP doğrulaması kullanılmaz; doğrudan profilinize kaydedilir.',
    saveBtn: 'Kaydet',
    savingBtn: 'Kaydediliyor...',
    savedMsg: 'İletişim bilgileri güncellendi.',
    securityHeading: 'Şifre ve güvenlik',
    sendResetLinkBtn: 'Şifre sıfırlama e-postası gönder',
    resetSentMsg: 'Şifre sıfırlama bağlantısı e-postanıza gönderildi.',
    contactCol: 'Telefon / WhatsApp',
  },
  overview: {
    adminKicker: 'Platform kontrol özeti',
    labKicker: 'Diş laboratuvarı',
    clinicKicker: 'Diş kliniği',
    welcome: 'Tekrar hoş geldiniz',
    openAdmin: 'Yönetici panelini aç',
    viewIncoming: 'Gelen siparişleri gör',
    orderFromLab: 'Laboratuvardan sipariş ver',
    kpiActiveOrders: 'Aktif siparişler',
    kpiDelivered: 'teslim edildi',
    kpiLabsInRegion: 'Bölgedeki laboratuvarlar',
    kpiRegisteredLabs: 'Kayıtlı laboratuvarlar',
    kpiActiveRegions: 'aktif bölge',
    kpiUnreadUpdates: 'Okunmamış güncellemeler',
    kpiAlertsWord: 'bildirim',
    kpiMessagesWord: 'mesaj',
    kpiOrderVolume: 'Sipariş hacmi',
    kpiExcludesCancelled: 'İptal edilenler hariç',
    recentOrders: 'Son siparişler',
    viewAll: 'Tümünü gör',
    noOrders: 'Henüz sipariş oluşturulmadı.',
    noOrdersAdminHint: 'Bölge eklemek veya örnek ağı yüklemek için Yönetici Panelini açın.',
    noOrdersClinicHint: 'İlk siparişinizi vermek için Bölgesel Laboratuvarlar bölümüne gidin.',
    noOrdersLabHint: 'Hekimlerden gelen yeni siparişler burada görünecektir.',
    labNewOrdersTitle: 'Yeni siparişler',
    labNewOrdersSome: 'Bekleyen yeni siparişleriniz var',
    labNewOrdersNone: 'Şu anda yeni sipariş yok',
    labNewMessagesTitle: 'Yeni mesajlar',
    labNewMessagesSome: 'Okunmamış mesajlarınız var',
    labNewMessagesNone: 'Tüm mesajlar okundu',
    labAlertsTitle: 'Bildirimler',
    labAlertsSome: 'Yeni bildirimleriniz var',
    labAlertsNone: 'Yeni bildirim yok',
    incomingOrdersHeading: 'Gelen siparişler',
    labActiveSuffix: 'aktif',
    labNewBadge: 'Yeni',
    liveNotifications: 'Canlı bildirimler',
    seeAll: 'Tümünü gör',
    noNotifications: 'Henüz bildirim yok. Güncellemeler anlık olarak burada görünür.',
    duePrefix: 'Teslim',
    labsServing: 'Hizmet veren laboratuvarlar:',
    featuredLabs: 'Öne çıkan bölgesel laboratuvarlar',
    fullDirectory: 'Tüm dizin',
    orderBtn: 'Sipariş ver',
  },
  labs: {
    title: 'Bölgesel diş laboratuvarları',
    subtitle: 'Bölgenizdeki kayıtlı laboratuvarları inceleyin veya tüm bölgelere geçerek istediğiniz laboratuvara ulaşın.',
    myRegion: 'Bölgem',
    allRegions: 'Tüm bölgeler',
    searchPlaceholder: 'Ad, şehir veya uzmanlığa göre ara...',
    allSpecialties: 'Tüm uzmanlıklar',
    noLabsTitle: 'Eşleşen laboratuvar bulunamadı',
    noLabsEmpty: 'Henüz kayıtlı diş laboratuvarı yok.',
    noLabsFiltered: 'Aramayı temizleyin veya tüm bölgeleri seçin.',
    showAllRegions: 'Tüm bölgeleri göster',
    openAdmin: 'Yönetici panelini aç',
    dayTurnaround: 'gün teslimat',
    messageBtn: 'Mesaj',
    placeOrderBtn: 'Sipariş ver',
    viewLabBtn: 'Fiyatlar & galeri',
  },
  orders: {
    title: 'Sipariş takibi',
    subtitle: 'Restoratif reçeteleri gönderimden teslimata kadar canlı takip edin.',
    newOrder: 'Yeni sipariş',
    searchPlaceholder: 'Sipariş no, lab, ref ara...',
    colOrder: 'Sipariş',
    colClinicLab: 'Klinik / Laboratuvar',
    colRestoration: 'Restorasyon',
    colStatus: 'Durum',
    colDueDate: 'Teslim tarihi',
    colEstimate: 'Tahmini tutar',
    noOrdersTitle: 'Bu görünüme uygun sipariş yok',
    noOrdersEmpty: 'Bölgesel Laboratuvarlar dizininden ilk siparişinizi verin.',
    noOrdersFiltered: 'Tüm siparişleri görmek için filtreleri temizleyin.',
  },
  orderModal: {
    title: 'Yeni restoratif sipariş',
    turnaround: 'Standart teslimat',
    caseRef: 'Vaka referansı',
    dueDate: 'Teslim tarihi',
    priority: 'Öncelik',
    urgentFee: 'Acil (+$45)',
    restorationType: 'Restorasyon türü',
    material: 'Malzeme',
    shade: 'VITA Rengi',
    arch: 'Çene',
    fdiTitle: 'FDI diş şeması seçimi',
    fdiSubtitle: 'Reçeteye eklenecek diş numaralarına tıklayın',
    selectedCount: 'seçildi',
    notesLabel: 'Klinik talimatlar ve kenar notları',
    notesPlaceholder: 'Oklüzyon tercihi, temas sıklığı, dijital tarama notları...',
    estimatedTotal: 'Tahmini toplam',
    submitBtn: 'Siparişi gönder',
    submittingBtn: 'Gönderiliyor...',
  },
  orderDrawer: {
    currentStage: 'Mevcut aşama',
    cancelledNotice: 'Bu sipariş iptal edildi ve düzenlemeye kapatıldı.',
    clinicLabel: 'Klinik',
    labLabel: 'Diş laboratuvarı',
    caseShade: 'Vaka referansı · Renk',
    duePriority: 'Teslim tarihi · Öncelik',
    materialArch: 'Malzeme ve çene',
    estimatedPrice: 'Tahmini fiyat',
    fdiTeeth: 'FDI dişler',
    trackingCode: 'Kargo takip kodu',
    clinicNotes: 'Klinik notları',
    noNotes: 'Not eklenmemiş.',
    labNotes: 'Teknisyen notları',
    messageAboutOrder: 'Bu sipariş hakkında mesaj gönder',
    adminUpdateHeading: 'Yönetici / Laboratuvar durum güncellemesi',
    labUpdateHeading: 'Üretim aşamasını güncelle',
    stageLabel: 'Aşama',
    courierPlaceholder: 'ör. DBX-77412',
    labNotesLabel: 'Laboratuvar notları (klinik görür)',
    labNotesPlaceholder: 'Sinterleme, kenar kontrolü, kargo bilgisi...',
    timelineMsgLabel: 'Zaman çizelgesi mesajı',
    timelineMsgPlaceholder: 'ör. Glazür tamamlandı, kalite kontrole alındı.',
    saveUpdateNotify: 'Kaydet ve bildir',
    savingUpdate: 'Kaydediliyor...',
    modifyBeforeFab: 'Üretim başlamadan önce düzenle',
    cancelOrder: 'Siparişi iptal et',
    saveNotes: 'Notları kaydet',
    timelineTitle: 'Takip zaman çizelgesi',
    noEvents: 'Henüz zaman çizelgesi kaydı yok.',
    savedFeedback: 'Sipariş güncellendi ve bildirim gönderildi.',
    notesUpdatedFeedback: 'Sipariş notları güncellendi.',
    cancelledFeedback: 'Sipariş iptal edildi.',
  },
  messages: {
    title: 'Mesajlar',
    subtitle: 'Diş klinikleri ile kayıtlı laboratuvarlar arasında anlık doğrudan mesajlaşma.',
    emptyTitle: 'Henüz sohbet yok',
    emptyBody: 'Renk danışmanlığı veya aktif bir vaka için herhangi bir laboratuvar seçin.',
    browseLabs: 'Laboratuvarlara göz at',
    newThread: 'Yeni sohbet açıldı',
    startHint: 'Aşağıdan mesaj yazın — mesajlar anlık ulaşır.',
    composerPlaceholder: 'Renk, kenar veya teslimat hakkında yazın...',
    sendBtn: 'Gönder',
  },
  notifications: {
    title: 'Bildirimler',
    subtitle: 'Yeni siparişler, üretim aşamaları, mesajlar ve doğrulamalar için canlı uyarılar.',
    markAllRead: 'Tümünü okundu işaretle',
    markRead: 'Okundu',
    emptyTitle: 'Her şey güncel',
    emptyBody: 'Canlı sipariş ve mesaj güncellemeleri burada görünecek.',
    recentAlerts: 'Son bildirimler',
    noAlertsYet: 'Henüz bildirim yok.',
  },
  admin: {
    kicker: 'Tam yönetici kontrolü',
    title: 'Platform kontrol paneli',
    subtitle: 'Bölgeleri yönetin, laboratuvar ve klinikleri doğrulayın, kullanıcı rollerini ve tüm siparişleri denetleyin.',
    loadSample: 'Örnek bölgesel ağı yükle',
    loadingSample: 'Örnek ağ yükleniyor...',
    regions: 'Bölgeler',
    labs: 'Laboratuvarlar',
    clinics: 'Klinikler',
    orders: 'Siparişler',
    users: 'Kullanıcılar',
    addRegion: 'Hizmet bölgesi ekle',
    regionName: 'Bölge adı',
    code: 'Kod',
    country: 'Ülke',
    coverageNotes: 'Kapsama notları',
    createRegion: 'Bölge oluştur',
    noRegions: 'Henüz bölge eklenmemiş. Sol taraftan ekleyin veya örnek ağı yükleyin.',
    pause: 'Duraklat',
    activate: 'Etkinleştir',
    registerLab: 'Laboratuvar kaydet',
    labName: 'Laboratuvar adı',
    licenseOptional: 'Ruhsat No (isteğe bağlı)',
    capabilitiesPlaceholder: 'Yetenek ve ekipman özeti...',
    addVerifiedLab: 'Doğrulanmış lab ekle',
    noLabs: 'Henüz kayıtlı laboratuvar yok.',
    verify: 'Doğrula',
    unverify: 'Doğrulamayı kaldır',
    suspend: 'Askıya al',
    restore: 'Geri yükle',
    noClinics: 'Henüz kayıtlı klinik yok.',
    leadDentist: 'Sorumlu hekim',
    noOrders: 'Henüz sipariş yok.',
    manage: 'Yönet',
    noUsers: 'Kullanıcı bulunamadı.',
    nameCol: 'Ad',
    sampleLoaded: 'Örnek bölgesel ağ yüklendi.',
    sampleExists: 'Örnek ağ zaten mevcut.',
  },
  labProfile: {
    backToDirectory: 'Laboratuvarlara dön',
    tabPrices: 'Fiyat Listesi',
    tabGallery: 'Çalışma Galerisi',
    tabAbout: 'Hakkında',
    priceListTitle: 'Standart laboratuvar fiyat listesi',
    priceListSubtitleOwner: 'Laboratuvarınız için ortak fiyat formunu doldurun. Klinikler fiyatları seçtikleri para biriminde otomatik görür.',
    priceListSubtitleViewer: 'Kolay karşılaştırma için tüm laboratuvarlarda ortak kullanılan standart fiyat şablonu.',
    baseCurrencyLabel: 'Laboratuvar para birimi',
    convertedHint: 'Fiyat giriş para birimi:',
    colItem: 'Restorasyon',
    colMaterial: 'Malzeme / Özellik',
    colTurnaround: 'Gün',
    colPrice: 'Birim fiyat',
    colNotes: 'Notlar',
    colAvailable: 'Mevcut',
    available: 'Mevcut',
    unavailable: 'Yok',
    notPricedYet: 'Girilmedi',
    orderItemBtn: 'Sipariş ver',
    savePricesBtn: 'Fiyat listesini kaydet',
    savingPricesBtn: 'Kaydediliyor...',
    pricesSavedMsg: 'Fiyat listesi kaydedildi ve kliniklere yayınlandı.',
    galleryTitle: 'Çalışma fotoğraf galerisi',
    gallerySubtitleOwner: 'Klinikleri çekmek için kuron, laminate, implant ve CAD/CAM çalışmalarınızı paylaşın.',
    gallerySubtitleViewer: 'Bu laboratuvarın tamamladığı vaka ve işçilik örnekleri.',
    addPhotoTitle: 'Çalışma fotoğrafı ekle',
    photoSourceUpload: 'Cihazdan yükle',
    photoSourceUrl: 'Görsel bağlantısı',
    choosePhotoBtn: 'Görsel dosyası seç',
    imageUrlPlaceholder: 'https://example.com/photo.jpg',
    photoTitleLabel: 'Vaka başlığı',
    photoTitlePlaceholder: 'ör. Ön E-max Laminate (A1)',
    photoCategoryLabel: 'Kategori',
    photoCaptionLabel: 'Açıklama (isteğe bağlı)',
    photoCaptionPlaceholder: 'Renk, malzeme veya üretim notları...',
    uploadPhotoBtn: 'Galeriye ekle',
    uploadingPhotoBtn: 'Ekleniyor...',
    photoAddedMsg: 'Fotoğraf galeriye eklendi.',
    photoDeletedMsg: 'Fotoğraf galeriden kaldırıldı.',
    photoTooLargeMsg: 'Görsel işlenemedi. Daha küçük bir JPG veya PNG dosyası deneyin.',
    emptyGalleryTitle: 'Henüz fotoğraf yok',
    emptyGalleryOwner: 'İlk vaka fotoğrafınızı yüklemek için yukarıdaki formu kullanın.',
    emptyGalleryViewer: 'Bu laboratuvar henüz galeri fotoğrafı eklememiş.',
    allCategories: 'Tüm kategoriler',
    aboutTitle: 'Laboratuvar profili',
    licenseLabel: 'Ruhsat / Kayıt No',
    specialtiesLabel: 'Uzmanlıklar',
    turnaroundLabel: 'Standart teslim',
    startingFromLabel: 'Başlangıç',
    editProfileTitle: 'Laboratuvar bilgilerini düzenle',
    saveProfileBtn: 'Bilgileri kaydet',
    profileSavedMsg: 'Laboratuvar profili güncellendi.',
    ownerBadge: 'Bu laboratuvarı yönetiyorsunuz',
    labRateNote: 'Temel fiyat:',
    exactPriceNote: 'Fiyat listesinden',
    estimatedPriceNote: 'Başlangıç fiyatından tahmini',
    urgentLabel: 'Acil',
  },
};

const DICTIONARIES: Record<Language, Translations> = { en, ar, ku, tr };

interface I18nContextValue {
  lang: Language;
  dir: 'ltr' | 'rtl';
  setLang: (lang: Language) => void;
  t: Translations;
  statusLabel: (status: OrderStatus) => string;
  restorationLabel: (type: RestorationType) => string;
  specialtyLabel: (spec: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  const saved = window.localStorage.getItem(STORAGE_KEY) as Language | null;
  if (saved && saved in DICTIONARIES) return saved;
  return 'en';
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(getInitialLanguage);

  const meta = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage failure
    }
  }, [lang, meta.dir]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      dir: meta.dir,
      setLang,
      t: DICTIONARIES[lang],
      statusLabel: (status) => STATUS_LABELS[lang][status] || status,
      restorationLabel: (type) => RESTORATION_LABELS[lang][type] || type,
      specialtyLabel: (spec) => SPECIALTY_LABELS[lang][spec] || spec,
    }),
    [lang, meta.dir, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
