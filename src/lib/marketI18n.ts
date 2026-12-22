import { useMemo } from 'react';
import { useI18n, type Language } from './i18n';
import type {
  MarketCondition,
  MarketListingStatus,
  MarketReportReason,
  MarketReportStatus,
  MarketSection,
} from '../types/models';

export interface MarketTranslations {
  title: string;
  subtitle: string;
  postBtn: string;
  editTitle: string;
  newTitle: string;
  formSubtitle: string;
  sectionClinic: string;
  sectionLab: string;
  sectionClinicShort: string;
  sectionLabShort: string;
  allMine: string;
  favorites: string;
  browseTab: string;
  searchPlaceholder: string;
  allCategories: string;
  allConditions: string;
  allLocations: string;
  minPrice: string;
  maxPrice: string;
  clearFilters: string;
  hideSold: string;
  policyBanner: string;
  policyCheckLabel: string;
  policyRequiredError: string;
  prohibitedKeywordError: string;
  fieldSection: string;
  fieldTitle: string;
  fieldTitlePlaceholder: string;
  fieldCategory: string;
  fieldBrand: string;
  fieldBrandPlaceholder: string;
  fieldCondition: string;
  fieldPrice: string;
  fieldCurrency: string;
  fieldLocation: string;
  fieldLocationPlaceholder: string;
  fieldDescription: string;
  fieldDescriptionPlaceholder: string;
  fieldPhone: string;
  fieldWhatsapp: string;
  sameAsPhone: string;
  fieldPhotos: string;
  photosHint: string;
  addPhotosBtn: string;
  compressingPhotos: string;
  maxPhotosError: string;
  photoErrorPrefix: string;
  removePhoto: string;
  publishBtn: string;
  publishingBtn: string;
  saveChangesBtn: string;
  savingChangesBtn: string;
  publishedMsg: string;
  updatedMsg: string;
  deletedMsg: string;
  markedSoldMsg: string;
  markedActiveMsg: string;
  favoriteAddedMsg: string;
  favoriteRemovedMsg: string;
  callBtn: string;
  whatsappBtn: string;
  detailsBtn: string;
  markSoldBtn: string;
  markAvailableBtn: string;
  editBtn: string;
  deleteBtn: string;
  confirmDelete: string;
  reportBtn: string;
  reportTitle: string;
  reportSubtitle: string;
  reportReasonLabel: string;
  reportDetailsLabel: string;
  reportDetailsPlaceholder: string;
  submitReportBtn: string;
  reportSentMsg: string;
  noListingsTitle: string;
  noListingsEmpty: string;
  noListingsFiltered: string;
  noFavorites: string;
  noMine: string;
  soldBadge: string;
  hiddenBadge: string;
  yourListingBadge: string;
  postedBy: string;
  brandLabel: string;
  locationLabel: string;
  conditionLabel: string;
  categoryLabel: string;
  descriptionLabel: string;
  contactSeller: string;
  noContactNotice: string;
  whatsappGreeting: string;
  listingsCountSuffix: string;
  adminSectionTab: string;
  adminReportsHeading: string;
  adminListingsHeading: string;
  adminNoReports: string;
  adminNoListings: string;
  adminHideListing: string;
  adminRestoreListing: string;
  adminDismissReport: string;
  adminMarkReviewed: string;
  adminRemoveListing: string;
  adminModNotePlaceholder: string;
  adminReportedBy: string;
  adminHiddenNotice: string;
  adminModeratedMsg: string;
  requiredFieldsError: string;
}

const EN: MarketTranslations = {
  title: 'Dental X Items',
  subtitle: 'Buy and sell used dental clinic and laboratory equipment directly — free, fast, and organized.',
  postBtn: 'Post listing',
  editTitle: 'Edit equipment listing',
  newTitle: 'Post used dental equipment',
  formSubtitle: 'Free classified ad visible to all verified clinics and dental labs on LabLinks.',
  sectionClinic: 'Dental Clinic Equipment',
  sectionLab: 'Dental Laboratory Equipment',
  sectionClinicShort: 'Clinic Equipment',
  sectionLabShort: 'Lab Equipment',
  allMine: 'My listings',
  favorites: 'Saved',
  browseTab: 'Browse',
  searchPlaceholder: 'Search equipment, brand, or city...',
  allCategories: 'All categories',
  allConditions: 'All conditions',
  allLocations: 'All locations',
  minPrice: 'Min price',
  maxPrice: 'Max price',
  clearFilters: 'Clear filters',
  hideSold: 'Hide sold',
  policyBanner: 'Permitted dental & laboratory equipment only. Medications, anesthetics, patient records, controlled substances, and hazardous waste are strictly prohibited.',
  policyCheckLabel: 'I confirm this listing contains permitted dental/lab equipment only — no medications, patient records, or hazardous materials.',
  policyRequiredError: 'Please confirm the permitted-equipment policy before publishing.',
  prohibitedKeywordError: 'This listing appears to mention a restricted item:',
  fieldSection: 'Marketplace section',
  fieldTitle: 'Product name',
  fieldTitlePlaceholder: 'e.g. Woodpecker Ultrasonic Scaler UDS-P',
  fieldCategory: 'Category',
  fieldBrand: 'Brand',
  fieldBrandPlaceholder: 'e.g. NSK, Sirona, Ivoclar, Woodpecker',
  fieldCondition: 'Condition',
  fieldPrice: 'Price',
  fieldCurrency: 'Currency',
  fieldLocation: 'Location / City',
  fieldLocationPlaceholder: 'e.g. Baghdad — Al-Mansour',
  fieldDescription: 'Description',
  fieldDescriptionPlaceholder: 'Age, usage hours, included accessories, warranty, or inspection notes...',
  fieldPhone: 'Phone number',
  fieldWhatsapp: 'WhatsApp number',
  sameAsPhone: 'Same as phone',
  fieldPhotos: 'Photos (up to 4)',
  photosHint: 'Uploaded images are automatically compressed to save storage and load fast.',
  addPhotosBtn: 'Add photos',
  compressingPhotos: 'Compressing photos...',
  maxPhotosError: 'You can attach up to 4 photos per listing.',
  photoErrorPrefix: 'Could not add photo:',
  removePhoto: 'Remove photo',
  publishBtn: 'Publish listing',
  publishingBtn: 'Publishing...',
  saveChangesBtn: 'Save changes',
  savingChangesBtn: 'Saving...',
  publishedMsg: 'Your listing is now live on Dental X Items.',
  updatedMsg: 'Listing updated.',
  deletedMsg: 'Listing deleted.',
  markedSoldMsg: 'Listing marked as sold.',
  markedActiveMsg: 'Listing marked as available.',
  favoriteAddedMsg: 'Saved to favorites.',
  favoriteRemovedMsg: 'Removed from favorites.',
  callBtn: 'Call',
  whatsappBtn: 'WhatsApp',
  detailsBtn: 'Details',
  markSoldBtn: 'Mark as sold',
  markAvailableBtn: 'Mark available',
  editBtn: 'Edit',
  deleteBtn: 'Delete',
  confirmDelete: 'Confirm delete?',
  reportBtn: 'Report',
  reportTitle: 'Report listing',
  reportSubtitle: 'Flag prohibited, misleading, or fraudulent listings for administrator review.',
  reportReasonLabel: 'Reason',
  reportDetailsLabel: 'Additional details (optional)',
  reportDetailsPlaceholder: 'Explain why this listing should be reviewed...',
  submitReportBtn: 'Submit report',
  reportSentMsg: 'Report submitted for administrator moderation.',
  noListingsTitle: 'No matching listings',
  noListingsEmpty: 'No equipment has been posted in this section yet. Be the first to publish a free listing.',
  noListingsFiltered: 'Try clearing your search or adjusting the filters.',
  noFavorites: 'You have not saved any listings yet. Tap the heart icon on any item to bookmark it.',
  noMine: 'You have not posted any listings yet.',
  soldBadge: 'Sold',
  hiddenBadge: 'Hidden by admin',
  yourListingBadge: 'Your listing',
  postedBy: 'Seller',
  brandLabel: 'Brand',
  locationLabel: 'Location',
  conditionLabel: 'Condition',
  categoryLabel: 'Category',
  descriptionLabel: 'Description',
  contactSeller: 'Contact seller directly',
  noContactNotice: 'No phone or WhatsApp number provided.',
  whatsappGreeting: 'Hello, I saw your listing on LabLinks Dental X Items:',
  listingsCountSuffix: 'listings',
  adminSectionTab: 'Market Moderation',
  adminReportsHeading: 'Reported listings',
  adminListingsHeading: 'All marketplace listings',
  adminNoReports: 'No moderation reports submitted yet.',
  adminNoListings: 'No marketplace listings posted yet.',
  adminHideListing: 'Hide',
  adminRestoreListing: 'Restore',
  adminDismissReport: 'Dismiss',
  adminMarkReviewed: 'Mark reviewed',
  adminRemoveListing: 'Hide & remove',
  adminModNotePlaceholder: 'Optional moderation note...',
  adminReportedBy: 'Reported by',
  adminHiddenNotice: 'This listing was hidden by a platform administrator.',
  adminModeratedMsg: 'Moderation action saved.',
  requiredFieldsError: 'Please fill in product name (min 3 characters), category, location, and at least a phone or WhatsApp number.',
};

const AR: MarketTranslations = {
  title: 'Dental X Items',
  subtitle: 'بيع وشراء أجهزة ومعدات عيادات ومختبرات الأسنان المستعملة مباشرة — مجاني، سريع ومنظم.',
  postBtn: 'إضافة إعلان',
  editTitle: 'تعديل إعلان المعدات',
  newTitle: 'نشر جهاز أو معدات مستعملة',
  formSubtitle: 'إعلان مجاني يظهر لجميع العيادات ومختبرات الأسنان الموثقة على LabLinks.',
  sectionClinic: 'معدات عيادات الأسنان',
  sectionLab: 'معدات مختبرات الأسنان',
  sectionClinicShort: 'معدات العيادات',
  sectionLabShort: 'معدات المختبرات',
  allMine: 'إعلاناتي',
  favorites: 'المفضلة',
  browseTab: 'تصفح',
  searchPlaceholder: 'ابحث باسم الجهاز أو الماركة أو المدينة...',
  allCategories: 'كل الفئات',
  allConditions: 'كل الحالات',
  allLocations: 'كل المواقع',
  minPrice: 'أقل سعر',
  maxPrice: 'أعلى سعر',
  clearFilters: 'مسح الفلاتر',
  hideSold: 'إخفاء المباع',
  policyBanner: 'مخصص فقط لمعدات عيادات ومختبرات الأسنان المسموح بها. يُمنع نشر الأدوية أو المخدرات أو سجلات المرضى أو المواد الخطرة.',
  policyCheckLabel: 'أؤكد أن هذا الإعلان يحتوي على معدات أسنان أو مختبر مسموح بها فقط ولا يشمل أدوية أو سجلات مرضى أو مواد خطرة.',
  policyRequiredError: 'يرجى تأكيد الالتزام بسياسة المعدات المسموح بها قبل النشر.',
  prohibitedKeywordError: 'يبدو أن الإعلان يحتوي على مادة مقيدة:',
  fieldSection: 'قسم السوق',
  fieldTitle: 'اسم المنتج',
  fieldTitlePlaceholder: 'مثال: جهاز سكلير Woodpecker UDS-P',
  fieldCategory: 'الفئة',
  fieldBrand: 'الماركة',
  fieldBrandPlaceholder: 'مثال: NSK، Sirona، Ivoclar، Woodpecker',
  fieldCondition: 'الحالة',
  fieldPrice: 'السعر',
  fieldCurrency: 'العملة',
  fieldLocation: 'الموقع / المدينة',
  fieldLocationPlaceholder: 'مثال: بغداد — المنصور',
  fieldDescription: 'الوصف',
  fieldDescriptionPlaceholder: 'مدة الاستخدام، الملحقات المرفقة، الضمان، أو ملاحظات الفحص...',
  fieldPhone: 'رقم الهاتف',
  fieldWhatsapp: 'رقم واتساب',
  sameAsPhone: 'نفس الهاتف',
  fieldPhotos: 'الصور (حتى 4 صور)',
  photosHint: 'يتم ضغط الصور المرفوعة تلقائياً لتقليل المساحة وتسريع التصفح.',
  addPhotosBtn: 'إضافة صور',
  compressingPhotos: 'جاري ضغط الصور...',
  maxPhotosError: 'يمكنك إرفاق 4 صور كحد أقصى لكل إعلان.',
  photoErrorPrefix: 'تعذر إضافة الصورة:',
  removePhoto: 'حذف الصورة',
  publishBtn: 'نشر الإعلان',
  publishingBtn: 'جاري النشر...',
  saveChangesBtn: 'حفظ التعديلات',
  savingChangesBtn: 'جاري الحفظ...',
  publishedMsg: 'تم نشر إعلانك في Dental X Items.',
  updatedMsg: 'تم تحديث الإعلان.',
  deletedMsg: 'تم حذف الإعلان.',
  markedSoldMsg: 'تم تحديد الإعلان كمباع.',
  markedActiveMsg: 'تم إعادة الإعلان كمتاح.',
  favoriteAddedMsg: 'تم الحفظ في المفضلة.',
  favoriteRemovedMsg: 'تمت الإزالة من المفضلة.',
  callBtn: 'اتصال',
  whatsappBtn: 'واتساب',
  detailsBtn: 'التفاصيل',
  markSoldBtn: 'تم البيع',
  markAvailableBtn: 'إعادة كمتاح',
  editBtn: 'تعديل',
  deleteBtn: 'حذف',
  confirmDelete: 'تأكيد الحذف؟',
  reportBtn: 'إبلاغ',
  reportTitle: 'الإبلاغ عن إعلان',
  reportSubtitle: 'أبلغ الإدارة عن أي إعلان مخالف أو مضلل أو مشبوه لمراجعته.',
  reportReasonLabel: 'سبب البلاغ',
  reportDetailsLabel: 'تفاصيل إضافية (اختياري)',
  reportDetailsPlaceholder: 'اشرح سبب الإبلاغ عن هذا الإعلان...',
  submitReportBtn: 'إرسال البلاغ',
  reportSentMsg: 'تم إرسال البلاغ لمراجعة الإدارة.',
  noListingsTitle: 'لا توجد إعلانات مطابقة',
  noListingsEmpty: 'لا توجد معدات منشورة في هذا القسم بعد. كن أول من ينشر إعلاناً مجانياً.',
  noListingsFiltered: 'جرّب مسح البحث أو تعديل الفلاتر.',
  noFavorites: 'لم تقم بحفظ أي إعلانات بعد. اضغط على أيقونة القلب لحفظ الإعلان.',
  noMine: 'لم تقم بنشر أي إعلانات بعد.',
  soldBadge: 'مباع',
  hiddenBadge: 'مخفي من الإدارة',
  yourListingBadge: 'إعلانك',
  postedBy: 'البائع',
  brandLabel: 'الماركة',
  locationLabel: 'الموقع',
  conditionLabel: 'الحالة',
  categoryLabel: 'الفئة',
  descriptionLabel: 'الوصف',
  contactSeller: 'تواصل مع البائع مباشرة',
  noContactNotice: 'لم تتم إضافة رقم هاتف أو واتساب.',
  whatsappGreeting: 'مرحباً، شاهدت إعلانك في Dental X Items:',
  listingsCountSuffix: 'إعلان',
  adminSectionTab: 'إشراف السوق',
  adminReportsHeading: 'البلاغات الواردة',
  adminListingsHeading: 'جميع إعلانات السوق',
  adminNoReports: 'لا توجد بلاغات حالياً.',
  adminNoListings: 'لا توجد إعلانات في السوق بعد.',
  adminHideListing: 'إخفاء',
  adminRestoreListing: 'إظهار',
  adminDismissReport: 'رفض البلاغ',
  adminMarkReviewed: 'تمت المراجعة',
  adminRemoveListing: 'إخفاء الإعلان',
  adminModNotePlaceholder: 'ملاحظة إشرافية اختيارية...',
  adminReportedBy: 'بلاغ من',
  adminHiddenNotice: 'تم إخفاء هذا الإعلان من قبل إدارة المنصة.',
  adminModeratedMsg: 'تم حفظ قرار الإشراف.',
  requiredFieldsError: 'يرجى إدخال اسم المنتج (3 أحرف على الأقل) والفئة والموقع ورقم هاتف أو واتساب واحد على الأقل.',
};

const KU: MarketTranslations = {
  title: 'Dental X Items',
  subtitle: 'کڕین و فرۆشتنی ئامێری بەکارهاتووی نۆرینگە و تاقیگەی ددان بە شێوەیەکی ڕاستەوخۆ و بێ بەرامبەر.',
  postBtn: 'بڵاوکردنەوەی ڕیکلام',
  editTitle: 'دەستکاریکردنی ڕیکلام',
  newTitle: 'بڵاوکردنەوەی ئامێری ددان',
  formSubtitle: 'ڕیکلامی بێبەرامبەر بۆ هەموو نۆرینگە و تاقیگەکان لە LabLinks.',
  sectionClinic: 'ئامێری نۆرینگەی ددان',
  sectionLab: 'ئامێری تاقیگەی ددان',
  sectionClinicShort: 'ئامێری نۆرینگە',
  sectionLabShort: 'ئامێری تاقیگە',
  allMine: 'ڕیکلامەکانم',
  favorites: 'دڵخوازەکان',
  browseTab: 'گەڕان',
  searchPlaceholder: 'گەڕان بە ناوی ئامێر، براند یان شار...',
  allCategories: 'هەموو پۆلەکان',
  allConditions: 'هەموو دۆخەکان',
  allLocations: 'هەموو شوێنەکان',
  minPrice: 'کەمترین نرخ',
  maxPrice: 'زۆرترین نرخ',
  clearFilters: 'سڕینەوەی فلتەر',
  hideSold: 'شاردنەوەی فرۆشراو',
  policyBanner: 'تەنها بۆ ئامێری ڕێگەپێدراوی نۆرینگە و تاقیگە. دەرمان و بەڵگەی نەخۆش و ماددەی مەترسیدار قەدەغەن.',
  policyCheckLabel: 'دڵنیاییم دەکەمەوە کە ئەم ڕیکلامە تەنها ئامێری ددان/تاقیگەی ڕێگەپێدراوە.',
  policyRequiredError: 'تکایە سەرەتا یاسای ئامێرە ڕێگەپێدراوەکان پەسەند بکە.',
  prohibitedKeywordError: 'ئەم ڕیکلامە وشەی قەدەغەکراوی تێدایە:',
  fieldSection: 'بەشی بازاڕ',
  fieldTitle: 'ناوی کاڵا',
  fieldTitlePlaceholder: 'نموونە: سکەیلەری Woodpecker UDS-P',
  fieldCategory: 'پۆل',
  fieldBrand: 'براند',
  fieldBrandPlaceholder: 'نموونە: NSK, Sirona, Ivoclar',
  fieldCondition: 'دۆخ',
  fieldPrice: 'نرخ',
  fieldCurrency: 'دراو',
  fieldLocation: 'شوێن / شار',
  fieldLocationPlaceholder: 'نموونە: هەولێر / سلێمانی',
  fieldDescription: 'وردەکاری',
  fieldDescriptionPlaceholder: 'تەمەن، بەکارهێنان، پاشکۆکان و تێبینی...',
  fieldPhone: 'ژمارەی تەلەفۆن',
  fieldWhatsapp: 'ژمارەی واتساپ',
  sameAsPhone: 'هەمان تەلەفۆن',
  fieldPhotos: 'وێنەکان (تا 4 وێنە)',
  photosHint: 'وێنەکان خۆکارانە دەپەسترێنەوە بۆ خێراترکردنی بارکردن.',
  addPhotosBtn: 'زیادکردنی وێنە',
  compressingPhotos: 'پەستنی وێنەکان...',
  maxPhotosError: 'دەتوانیت تا 4 وێنە دابنێیت.',
  photoErrorPrefix: 'نەتوانرا وێنەکە زیاد بکرێت:',
  removePhoto: 'لابردنی وێنە',
  publishBtn: 'بڵاوکردنەوە',
  publishingBtn: 'بڵاودەکرێتەوە...',
  saveChangesBtn: 'پاشەکەوتکردن',
  savingChangesBtn: 'پاشەکەوت دەکرێت...',
  publishedMsg: 'ڕیکلامەکەت بڵاوکرایەوە.',
  updatedMsg: 'ڕیکلام نوێکرایەوە.',
  deletedMsg: 'ڕیکلام سڕایەوە.',
  markedSoldMsg: 'وەک فرۆشراو نیشانکرا.',
  markedActiveMsg: 'وەک بەردەست نیشانکرا.',
  favoriteAddedMsg: 'خرایە دڵخوازەکان.',
  favoriteRemovedMsg: 'لە دڵخوازەکان لابرا.',
  callBtn: 'پەیوەندی',
  whatsappBtn: 'واتساپ',
  detailsBtn: 'وردەکاری',
  markSoldBtn: 'فرۆشرا',
  markAvailableBtn: 'بەردەستە',
  editBtn: 'دەستکاری',
  deleteBtn: 'سڕینەوە',
  confirmDelete: 'دڵنیای لە سڕینەوە؟',
  reportBtn: 'ڕاپۆرت',
  reportTitle: 'ڕاپۆرتکردنی ڕیکلام',
  reportSubtitle: 'ڕیکلامی نایاسایی یان هەڵخەڵەتێنەر بۆ بەڕێوەبەر بنێرە.',
  reportReasonLabel: 'هۆکار',
  reportDetailsLabel: 'وردەکاری (ئارەزوومەندانە)',
  reportDetailsPlaceholder: 'هۆکاری ڕاپۆرتەکە بنووسە...',
  submitReportBtn: 'ناردنی ڕاپۆرت',
  reportSentMsg: 'ڕاپۆرت نێردرا بۆ بەڕێوەبەر.',
  noListingsTitle: 'هیچ ڕیکلامێک نەدۆزرایەوە',
  noListingsEmpty: 'هێشتا هیچ ئامێرێک لەم بەشەدا نییە.',
  noListingsFiltered: 'گەڕان یان فلتەرەکان پاک بکەرەوە.',
  noFavorites: 'هێشتا هیچت هەڵنەگرتووە.',
  noMine: 'هێشتا هیچ ڕیکلامێکت نییە.',
  soldBadge: 'فرۆشرا',
  hiddenBadge: 'شاردراوەتەوە',
  yourListingBadge: 'ڕیکلامی تۆ',
  postedBy: 'فرۆشیار',
  brandLabel: 'براند',
  locationLabel: 'شوێن',
  conditionLabel: 'دۆخ',
  categoryLabel: 'پۆل',
  descriptionLabel: 'وردەکاری',
  contactSeller: 'پەیوەندی ڕاستەوخۆ بە فرۆشیار',
  noContactNotice: 'هیچ ژمارەیەک نەنووسراوە.',
  whatsappGreeting: 'سڵاو، ڕیکلامەکەتم لە Dental X Items بینی:',
  listingsCountSuffix: 'ڕیکلام',
  adminSectionTab: 'چاودێری بازاڕ',
  adminReportsHeading: 'ڕاپۆرتەکان',
  adminListingsHeading: 'هەموو ڕیکلامەکان',
  adminNoReports: 'هیچ ڕاپۆرتێک نییە.',
  adminNoListings: 'هیچ ڕیکلامێک نییە.',
  adminHideListing: 'شاردنەوە',
  adminRestoreListing: 'پیشاندان',
  adminDismissReport: 'ڕەتکردنەوە',
  adminMarkReviewed: 'بینرا',
  adminRemoveListing: 'شاردنەوەی ڕیکلام',
  adminModNotePlaceholder: 'تێبینی بەڕێوەبەر...',
  adminReportedBy: 'ڕاپۆرت لەلایەن',
  adminHiddenNotice: 'ئەم ڕیکلامە لەلایەن بەڕێوەبەرەوە شاردراوەتەوە.',
  adminModeratedMsg: 'بڕیار پاشەکەوتکرا.',
  requiredFieldsError: 'تکایە ناو، پۆل، شوێن و تەلەفۆن یان واتساپ پڕبکەرەوە.',
};

const TR: MarketTranslations = {
  title: 'Dental X Items',
  subtitle: 'İkinci el klinik ve laboratuvar ekipmanlarını doğrudan alın ve satın — ücretsiz ve düzenli.',
  postBtn: 'İlan ver',
  editTitle: 'İlanı düzenle',
  newTitle: 'İkinci el dental ekipman ilanı ver',
  formSubtitle: 'LabLinks üzerindeki tüm doğrulanmış klinik ve laboratuvarlara açık ücretsiz ilan.',
  sectionClinic: 'Diş Kliniği Ekipmanları',
  sectionLab: 'Diş Laboratuvarı Ekipmanları',
  sectionClinicShort: 'Klinik Ekipmanı',
  sectionLabShort: 'Lab Ekipmanı',
  allMine: 'İlanlarım',
  favorites: 'Favoriler',
  browseTab: 'Keşfet',
  searchPlaceholder: 'Ekipman, marka veya şehir ara...',
  allCategories: 'Tüm kategoriler',
  allConditions: 'Tüm durumlar',
  allLocations: 'Tüm konumlar',
  minPrice: 'Min fiyat',
  maxPrice: 'Maks fiyat',
  clearFilters: 'Filtreleri temizle',
  hideSold: 'Satılanları gizle',
  policyBanner: 'Yalnızca izin verilen diş ve laboratuvar ekipmanları. İlaç, anestezi, hasta kaydı ve tehlikeli atıklar yasaktır.',
  policyCheckLabel: 'Bu ilanın yalnızca izin verilen dental/lab ekipmanı içerdiğini onaylıyorum.',
  policyRequiredError: 'Lütfen yayınlamadan önce ekipman politikasını onaylayın.',
  prohibitedKeywordError: 'Bu ilanda kısıtlı bir ürün geçiyor:',
  fieldSection: 'Pazar bölümü',
  fieldTitle: 'Ürün adı',
  fieldTitlePlaceholder: 'ör. Woodpecker Ultrasonik Skaler UDS-P',
  fieldCategory: 'Kategori',
  fieldBrand: 'Marka',
  fieldBrandPlaceholder: 'ör. NSK, Sirona, Ivoclar',
  fieldCondition: 'Durum',
  fieldPrice: 'Fiyat',
  fieldCurrency: 'Para birimi',
  fieldLocation: 'Konum / Şehir',
  fieldLocationPlaceholder: 'ör. İstanbul — Kadıköy',
  fieldDescription: 'Açıklama',
  fieldDescriptionPlaceholder: 'Yaşı, kullanım durumu, aksesuarlar, garanti veya bakım notları...',
  fieldPhone: 'Telefon numarası',
  fieldWhatsapp: 'WhatsApp numarası',
  sameAsPhone: 'Telefonla aynı',
  fieldPhotos: 'Fotoğraflar (en fazla 4)',
  photosHint: 'Yüklenen fotoğraflar depolama alanından tasarruf için otomatik sıkıştırılır.',
  addPhotosBtn: 'Fotoğraf ekle',
  compressingPhotos: 'Sıkıştırılıyor...',
  maxPhotosError: 'Her ilan için en fazla 4 fotoğraf ekleyebilirsiniz.',
  photoErrorPrefix: 'Fotoğraf eklenemedi:',
  removePhoto: 'Kaldır',
  publishBtn: 'İlanı yayınla',
  publishingBtn: 'Yayınlanıyor...',
  saveChangesBtn: 'Değişiklikleri kaydet',
  savingChangesBtn: 'Kaydediliyor...',
  publishedMsg: 'İlanınız Dental X Items’da yayınlandı.',
  updatedMsg: 'İlan güncellendi.',
  deletedMsg: 'İlan silindi.',
  markedSoldMsg: 'Satıldı olarak işaretlendi.',
  markedActiveMsg: 'Tekrar satışa açıldı.',
  favoriteAddedMsg: 'Favorilere eklendi.',
  favoriteRemovedMsg: 'Favorilerden çıkarıldı.',
  callBtn: 'Ara',
  whatsappBtn: 'WhatsApp',
  detailsBtn: 'Detaylar',
  markSoldBtn: 'Satıldı',
  markAvailableBtn: 'Satışa aç',
  editBtn: 'Düzenle',
  deleteBtn: 'Sil',
  confirmDelete: 'Silinsin mi?',
  reportBtn: 'Bildir',
  reportTitle: 'İlanı bildir',
  reportSubtitle: 'Yasaklı veya yanıltıcı ilanları yönetici incelemesine gönderin.',
  reportReasonLabel: 'Neden',
  reportDetailsLabel: 'Ek açıklama (isteğe bağlı)',
  reportDetailsPlaceholder: 'İnceleme nedenini yazın...',
  submitReportBtn: 'Bildirimi gönder',
  reportSentMsg: 'Bildirim yönetici incelemesine gönderildi.',
  noListingsTitle: 'Eşleşen ilan yok',
  noListingsEmpty: 'Bu bölümde henüz ekipman ilanı yok.',
  noListingsFiltered: 'Aramayı veya filtreleri temizlemeyi deneyin.',
  noFavorites: 'Henüz favori ilanınız yok.',
  noMine: 'Henüz ilan yayınlamadınız.',
  soldBadge: 'Satıldı',
  hiddenBadge: 'Yönetici gizledi',
  yourListingBadge: 'Sizin ilanınız',
  postedBy: 'Satıcı',
  brandLabel: 'Marka',
  locationLabel: 'Konum',
  conditionLabel: 'Durum',
  categoryLabel: 'Kategori',
  descriptionLabel: 'Açıklama',
  contactSeller: 'Satıcıyla doğrudan iletişime geçin',
  noContactNotice: 'Telefon veya WhatsApp bilgisi yok.',
  whatsappGreeting: 'Merhaba, LabLinks Dental X Items ilanınızı gördüm:',
  listingsCountSuffix: 'ilan',
  adminSectionTab: 'Pazar Denetimi',
  adminReportsHeading: 'Bildirilen ilanlar',
  adminListingsHeading: 'Tüm pazar ilanları',
  adminNoReports: 'Henüz bildirim yok.',
  adminNoListings: 'Henüz ilan yok.',
  adminHideListing: 'Gizle',
  adminRestoreListing: 'Geri getir',
  adminDismissReport: 'Reddet',
  adminMarkReviewed: 'İncelendi',
  adminRemoveListing: 'İlanı gizle',
  adminModNotePlaceholder: 'İsteğe bağlı denetim notu...',
  adminReportedBy: 'Bildiren',
  adminHiddenNotice: 'Bu ilan platform yöneticisi tarafından gizlendi.',
  adminModeratedMsg: 'Denetim işlemi kaydedildi.',
  requiredFieldsError: 'Ürün adı, kategori, konum ve en az bir telefon/WhatsApp numarası zorunludur.',
};

const DICTS: Record<Language, MarketTranslations> = { en: EN, ar: AR, ku: KU, tr: TR };

const CONDITION_LABELS: Record<Language, Record<MarketCondition, string>> = {
  en: {
    new: 'New / Unused',
    like_new: 'Like new',
    good: 'Good condition',
    fair: 'Fair / Visible wear',
    for_parts: 'For parts / Repair',
  },
  ar: {
    new: 'جديد / غير مستخدم',
    like_new: 'شبه جديد',
    good: 'حالة جيدة',
    fair: 'مقبول / آثار استخدام',
    for_parts: 'للصيانة / قطع غيار',
  },
  ku: {
    new: 'نوێ',
    like_new: 'وەک نوێ',
    good: 'باش',
    fair: 'مامناوەند',
    for_parts: 'بۆ چاککردنەوە',
  },
  tr: {
    new: 'Sıfır / Kullanılmamış',
    like_new: 'Yeni gibi',
    good: 'İyi durumda',
    fair: 'Orta / Kullanım izleri',
    for_parts: 'Parça / Onarım için',
  },
};

const REPORT_REASON_LABELS: Record<Language, Record<MarketReportReason, string>> = {
  en: {
    prohibited_item: 'Prohibited item (meds / patient data / hazard)',
    misleading: 'Misleading or inaccurate details',
    scam_fraud: 'Suspected scam or fraud',
    wrong_category: 'Wrong section or category',
    duplicate: 'Duplicate listing',
    other: 'Other',
  },
  ar: {
    prohibited_item: 'مادة محظورة (أدوية / سجلات مرضى / خطرة)',
    misleading: 'معلومات مضللة أو غير دقيقة',
    scam_fraud: 'اشتباه احتيال',
    wrong_category: 'قسم أو فئة غير صحيحة',
    duplicate: 'إعلان مكرر',
    other: 'أخرى',
  },
  ku: {
    prohibited_item: 'شتێکی قەدەغەکراو',
    misleading: 'زانیاری هەڵە',
    scam_fraud: 'گومانی فێڵکردن',
    wrong_category: 'بەشی هەڵە',
    duplicate: 'ڕیکلامی دووبارە',
    other: 'هی تر',
  },
  tr: {
    prohibited_item: 'Yasaklı ürün (ilaç / hasta verisi / tehlike)',
    misleading: 'Yanıltıcı veya hatalı bilgi',
    scam_fraud: 'Dolandırıcılık şüphesi',
    wrong_category: 'Yanlış bölüm veya kategori',
    duplicate: 'Yinelenen ilan',
    other: 'Diğer',
  },
};

const REPORT_STATUS_LABELS: Record<Language, Record<MarketReportStatus, string>> = {
  en: { open: 'Open', reviewed: 'Reviewed', dismissed: 'Dismissed', removed: 'Listing hidden' },
  ar: { open: 'مفتوح', reviewed: 'تمت المراجعة', dismissed: 'مرفوض', removed: 'تم إخفاء الإعلان' },
  ku: { open: 'کراوە', reviewed: 'بینرا', dismissed: 'ڕەتکراوە', removed: 'شاردراوەتەوە' },
  tr: { open: 'Açık', reviewed: 'İncelendi', dismissed: 'Reddedildi', removed: 'İlan gizlendi' },
};

const STATUS_LABELS: Record<Language, Record<MarketListingStatus, string>> = {
  en: { active: 'Available', sold: 'Sold', hidden: 'Hidden' },
  ar: { active: 'متاح', sold: 'مباع', hidden: 'مخفي' },
  ku: { active: 'بەردەستە', sold: 'فرۆشرا', hidden: 'شاردراوەتەوە' },
  tr: { active: 'Mevcut', sold: 'Satıldı', hidden: 'Gizli' },
};

const SECTION_LABELS: Record<Language, Record<MarketSection, string>> = {
  en: { clinic_equipment: 'Clinic Equipment', lab_equipment: 'Lab Equipment' },
  ar: { clinic_equipment: 'معدات العيادات', lab_equipment: 'معدات المختبرات' },
  ku: { clinic_equipment: 'ئامێری نۆرینگە', lab_equipment: 'ئامێری تاقیگە' },
  tr: { clinic_equipment: 'Klinik Ekipmanı', lab_equipment: 'Lab Ekipmanı' },
};

const CATEGORY_LABELS: Record<Language, Record<string, string>> = {
  en: {},
  ar: {
    'Dental Chairs & Units': 'كراسي ووحدات الأسنان',
    'Handpieces & Micromotors': 'القبضات والمايكروموتور',
    'X-Ray & Imaging': 'الأشعة والتصوير',
    'Scalers & Curing Lights': 'السكلير وأجهزة التصلب الضوئي',
    'Sterilization & Autoclaves': 'التعقيم والأوتوكلاف',
    'Compressors & Suction': 'الكمبريسور والشفط',
    'Endodontic Equipment': 'أجهزة علاج الجذور',
    'Clinic Instruments & Devices': 'أدوات وأجهزة العيادة',
    'CAD/CAM & Milling': 'أجهزة CAD/CAM والتفريز',
    '3D Printers & Scanners': 'طابعات 3D والماسحات',
    'Ceramic & Sintering Furnaces': 'أفران السيراميك والتلبيد',
    'Model Trimmers & Vibrators': 'قواطع النماذج والهزازات',
    'Vacuum Mixers & Sandblasters': 'خلاطات الفاكيوم والساندبلاستر',
    'Lab Motors & Handpieces': 'محركات وقبضات المختبر',
    'Casting & Thermoforming': 'الصب والتشكيل الحراري',
    'Articulators & Lab Tools': 'المفصلات وأدوات المختبر',
  },
  ku: {
    'Dental Chairs & Units': 'کورسی و یەکەکانی ددان',
    'Handpieces & Micromotors': 'هاندپیس و مایکرۆمۆتۆر',
    'X-Ray & Imaging': 'تیشک و وێنەگرتن',
    'Scalers & Curing Lights': 'سکەیلەر و لایت کیور',
    'Sterilization & Autoclaves': 'ئۆتۆکلێڤ و پاککردنەوە',
    'Compressors & Suction': 'کۆمپرێسەر و سەکشێن',
    'Endodontic Equipment': 'ئامێری ڕەگی ددان',
    'Clinic Instruments & Devices': 'ئامێرەکانی نۆرینگە',
    'CAD/CAM & Milling': 'ئامێری CAD/CAM',
    '3D Printers & Scanners': 'پرینتەری 3D و سکانەر',
    'Ceramic & Sintering Furnaces': 'فڕنی سیرامیک و سینتەرینگ',
    'Model Trimmers & Vibrators': 'بڕەر و ڤایبرەیتەر',
    'Vacuum Mixers & Sandblasters': 'ڤاکیوم میکسەر و ساندبلاستەر',
    'Lab Motors & Handpieces': 'مۆتۆری تاقیگە',
    'Casting & Thermoforming': 'کاشتن و تێرمۆفۆرمینگ',
    'Articulators & Lab Tools': 'ئارتیکولەیتەر و ئامێرەکان',
  },
  tr: {
    'Dental Chairs & Units': 'Diş Ünitleri ve Koltuklar',
    'Handpieces & Micromotors': 'Başlıklar ve Mikromotorlar',
    'X-Ray & Imaging': 'Röntgen ve Görüntüleme',
    'Scalers & Curing Lights': 'Skaler ve Işın Cihazları',
    'Sterilization & Autoclaves': 'Sterilizasyon ve Otoklav',
    'Compressors & Suction': 'Kompresör ve Aspirasyon',
    'Endodontic Equipment': 'Endodonti Ekipmanları',
    'Clinic Instruments & Devices': 'Klinik Alet ve Cihazları',
    'CAD/CAM & Milling': 'CAD/CAM ve Kazıma',
    '3D Printers & Scanners': '3D Yazıcı ve Tarayıcılar',
    'Ceramic & Sintering Furnaces': 'Porselen ve Sinter Fırınları',
    'Model Trimmers & Vibrators': 'Model Kesici ve Vibratör',
    'Vacuum Mixers & Sandblasters': 'Vakumlu Mikser ve Kumlama',
    'Lab Motors & Handpieces': 'Lab Motor ve Piyasemenler',
    'Casting & Thermoforming': 'Döküm ve Vakum Pres',
    'Articulators & Lab Tools': 'Artikülatör ve Lab Aletleri',
  },
};

export function useMarketI18n() {
  const { lang } = useI18n();
  return useMemo(
    () => ({
      mt: DICTS[lang],
      conditionLabel: (c: MarketCondition) => CONDITION_LABELS[lang][c] || c,
      reportReasonLabel: (r: MarketReportReason) => REPORT_REASON_LABELS[lang][r] || r,
      reportStatusLabel: (s: MarketReportStatus) => REPORT_STATUS_LABELS[lang][s] || s,
      listingStatusLabel: (s: MarketListingStatus) => STATUS_LABELS[lang][s] || s,
      sectionLabel: (s: MarketSection) => SECTION_LABELS[lang][s] || s,
      categoryLabel: (cat: string) => CATEGORY_LABELS[lang][cat] || cat,
    }),
    [lang],
  );
}
