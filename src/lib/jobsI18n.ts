import { useI18n, type Language } from './i18n';
import type { JobEmploymentType, JobExperienceLevel } from '../types/models';

export interface JobsTranslations {
  title: string;
  subtitle: string;
  postBtn: string;
  tabOffering: string;
  tabSeeking: string;
  tabAll: string;
  tabMine: string;
  searchPlaceholder: string;
  allCategories: string;
  allTypes: string;
  allExperience: string;
  locationFilterPlaceholder: string;
  showClosed: string;
  clearFilters: string;
  postsCountSuffix: string;
  emptyTitle: string;
  emptyBody: string;
  emptyMine: string;
  modalNewTitle: string;
  modalEditTitle: string;
  modalSubtitle: string;
  typeLabel: string;
  typeOfferingLabel: string;
  typeOfferingHint: string;
  typeSeekingLabel: string;
  typeSeekingHint: string;
  titleLabel: string;
  titlePlaceholderOffering: string;
  titlePlaceholderSeeking: string;
  categoryLabel: string;
  employmentLabel: string;
  experienceLabel: string;
  locationLabel: string;
  locationPlaceholder: string;
  salaryLabel: string;
  salaryPlaceholder: string;
  descriptionLabel: string;
  descriptionPlaceholderOffering: string;
  descriptionPlaceholderSeeking: string;
  phoneLabel: string;
  whatsappLabel: string;
  emailLabel: string;
  cancelBtn: string;
  publishBtn: string;
  publishingBtn: string;
  saveBtn: string;
  savingBtn: string;
  callBtn: string;
  whatsappBtn: string;
  emailBtn: string;
  editBtn: string;
  closePostBtn: string;
  reopenPostBtn: string;
  deleteBtn: string;
  statusOpen: string;
  statusClosed: string;
  badgeOffering: string;
  badgeSeeking: string;
  postedBy: string;
  salaryNotSpecified: string;
  confirmDelete: string;
  errTitle: string;
  errLocation: string;
  errContact: string;
  publishedMsg: string;
  updatedMsg: string;
  closedMsg: string;
  reopenedMsg: string;
  deletedMsg: string;
  whatsappGreetingOffering: string;
  whatsappGreetingSeeking: string;
  employmentLabels: Record<JobEmploymentType, string>;
  experienceLabels: Record<JobExperienceLevel, string>;
  categoryLabels: Record<string, string>;
}

const EN: JobsTranslations = {
  title: 'Jobs',
  subtitle: 'Hire dentists, technicians, and clinic staff — or post your profile to find your next opportunity.',
  postBtn: 'Post job / profile',
  tabOffering: 'Job Offers',
  tabSeeking: 'Looking for Work',
  tabAll: 'All Posts',
  tabMine: 'My Posts',
  searchPlaceholder: 'Search by title, specialty, or description...',
  allCategories: 'All roles',
  allTypes: 'All schedules',
  allExperience: 'Any experience',
  locationFilterPlaceholder: 'Filter by city...',
  showClosed: 'Show closed',
  clearFilters: 'Clear filters',
  postsCountSuffix: 'posts',
  emptyTitle: 'No job posts found',
  emptyBody: 'No posts match your current filters. Try clearing filters or publish the first opportunity.',
  emptyMine: 'You have not posted any jobs or seeker profiles yet.',
  modalNewTitle: 'Publish job post',
  modalEditTitle: 'Edit job post',
  modalSubtitle: 'Visible to verified dental clinics and laboratories on LabLinks.',
  typeLabel: 'Post type',
  typeOfferingLabel: 'Offer a job',
  typeOfferingHint: 'I am hiring for a clinic or lab',
  typeSeekingLabel: 'Looking for a job',
  typeSeekingHint: 'I am searching for a position',
  titleLabel: 'Headline / Position',
  titlePlaceholderOffering: 'e.g. Experienced CAD/CAM Designer (Exocad)',
  titlePlaceholderSeeking: 'e.g. Ceramic Technician seeking full-time role',
  categoryLabel: 'Role category',
  employmentLabel: 'Work type',
  experienceLabel: 'Experience',
  locationLabel: 'City / Region',
  locationPlaceholder: 'e.g. Baghdad, Erbil, Istanbul',
  salaryLabel: 'Salary / Expected pay (optional)',
  salaryPlaceholder: 'e.g. $1,200/month or Negotiable',
  descriptionLabel: 'Details & requirements',
  descriptionPlaceholderOffering: 'Describe responsibilities, software/equipment used, working hours, and benefits...',
  descriptionPlaceholderSeeking: 'Describe your skills, certifications, software experience, and availability...',
  phoneLabel: 'Phone number',
  whatsappLabel: 'WhatsApp number',
  emailLabel: 'Contact email',
  cancelBtn: 'Cancel',
  publishBtn: 'Publish post',
  publishingBtn: 'Publishing...',
  saveBtn: 'Save changes',
  savingBtn: 'Saving...',
  callBtn: 'Call',
  whatsappBtn: 'WhatsApp',
  emailBtn: 'Email',
  editBtn: 'Edit',
  closePostBtn: 'Mark closed',
  reopenPostBtn: 'Reopen',
  deleteBtn: 'Delete',
  statusOpen: 'Open',
  statusClosed: 'Closed',
  badgeOffering: 'Hiring',
  badgeSeeking: 'Seeking Work',
  postedBy: 'Posted by',
  salaryNotSpecified: 'Negotiable',
  confirmDelete: 'Delete this job post permanently?',
  errTitle: 'Please enter a title (at least 3 characters).',
  errLocation: 'Please enter a city or region.',
  errContact: 'Please add at least one contact method (phone, WhatsApp, or email).',
  publishedMsg: 'Your job post is now live.',
  updatedMsg: 'Job post updated.',
  closedMsg: 'Post marked as closed.',
  reopenedMsg: 'Post reopened.',
  deletedMsg: 'Job post deleted.',
  whatsappGreetingOffering: 'Hello, I saw your job offer on LabLinks Jobs:',
  whatsappGreetingSeeking: 'Hello, I saw your job-seeker profile on LabLinks Jobs:',
  employmentLabels: {
    full_time: 'Full-time',
    part_time: 'Part-time',
    freelance: 'Freelance',
    internship: 'Internship',
  },
  experienceLabels: {
    entry: 'Entry level',
    '1_3_years': '1–3 years',
    '3_5_years': '3–5 years',
    '5_plus_years': '5+ years',
  },
  categoryLabels: {
    'General Dentist': 'General Dentist',
    'Specialist Dentist': 'Specialist Dentist',
    'Dental Assistant': 'Dental Assistant',
    'Clinic Receptionist': 'Clinic Receptionist',
    'CAD/CAM Designer': 'CAD/CAM Designer',
    'Ceramic Technician': 'Ceramic Technician',
    'Dental Technician': 'Dental Technician',
    'Ortho Technician': 'Ortho Technician',
    'Lab Manager': 'Lab Manager',
    'Sales & Delivery': 'Sales & Delivery',
    Other: 'Other',
  },
};

const AR: JobsTranslations = {
  title: 'الوظائف',
  subtitle: 'وظّف أطباء الأسنان وفنيي المختبرات وموظفي العيادات — أو انشر ملفك للبحث عن فرصتك القادمة.',
  postBtn: 'نشر وظيفة / طلب عمل',
  tabOffering: 'فرص عمل متاحة',
  tabSeeking: 'باحثون عن عمل',
  tabAll: 'الكل',
  tabMine: 'منشوراتي',
  searchPlaceholder: 'ابحث بالمسمى الوظيفي أو التخصص أو الوصف...',
  allCategories: 'كل التخصصات',
  allTypes: 'كل أنماط الدوام',
  allExperience: 'كل سنوات الخبرة',
  locationFilterPlaceholder: 'تصفية حسب المدينة...',
  showClosed: 'عرض المغلقة',
  clearFilters: 'مسح الفلاتر',
  postsCountSuffix: 'إعلان',
  emptyTitle: 'لا توجد إعلانات وظائف',
  emptyBody: 'لا توجد منشورات مطابقة للفلاتر الحالية. جرّب مسح الفلاتر أو أضف أول إعلان.',
  emptyMine: 'لم تقم بنشر أي وظيفة أو طلب عمل بعد.',
  modalNewTitle: 'نشر إعلان وظيفة',
  modalEditTitle: 'تعديل إعلان الوظيفة',
  modalSubtitle: 'يظهر لجميع عيادات ومختبرات الأسنان الموثقة على LabLinks.',
  typeLabel: 'نوع المنشور',
  typeOfferingLabel: 'عرض وظيفة',
  typeOfferingHint: 'أبحث عن موظف لعيادة أو مختبر',
  typeSeekingLabel: 'البحث عن عمل',
  typeSeekingHint: 'أبحث عن فرصة عمل جديدة',
  titleLabel: 'العنوان / المسمى الوظيفي',
  titlePlaceholderOffering: 'مثال: مصمم CAD/CAM خبير ببرنامج Exocad',
  titlePlaceholderSeeking: 'مثال: فني سيراميك يبحث عن دوام كامل',
  categoryLabel: 'التخصص',
  employmentLabel: 'نوع الدوام',
  experienceLabel: 'الخبرة',
  locationLabel: 'المدينة / المنطقة',
  locationPlaceholder: 'مثال: بغداد، أربيل، البصرة',
  salaryLabel: 'الراتب / الراتب المتوقع (اختياري)',
  salaryPlaceholder: 'مثال: 1,200$ شهرياً أو قابل للتفاوض',
  descriptionLabel: 'التفاصيل والمتطلبات',
  descriptionPlaceholderOffering: 'اذكر المهام، البرامج أو الأجهزة المستخدمة، أوقات الدوام والمزايا...',
  descriptionPlaceholderSeeking: 'اذكر مهاراتك، خبراتك، البرامج التي تتقنها وتوفرك للعمل...',
  phoneLabel: 'رقم الهاتف',
  whatsappLabel: 'رقم واتساب',
  emailLabel: 'البريد الإلكتروني للتواصل',
  cancelBtn: 'إلغاء',
  publishBtn: 'نشر الإعلان',
  publishingBtn: 'جاري النشر...',
  saveBtn: 'حفظ التعديلات',
  savingBtn: 'جاري الحفظ...',
  callBtn: 'اتصال',
  whatsappBtn: 'واتساب',
  emailBtn: 'بريد',
  editBtn: 'تعديل',
  closePostBtn: 'إغلاق الإعلان',
  reopenPostBtn: 'إعادة فتح',
  deleteBtn: 'حذف',
  statusOpen: 'متاح',
  statusClosed: 'مغلق',
  badgeOffering: 'فرصة عمل',
  badgeSeeking: 'يبحث عن عمل',
  postedBy: 'بواسطة',
  salaryNotSpecified: 'قابل للتفاوض',
  confirmDelete: 'هل تريد حذف هذا الإعلان نهائياً؟',
  errTitle: 'يرجى إدخال عنوان (3 أحرف على الأقل).',
  errLocation: 'يرجى إدخال المدينة أو المنطقة.',
  errContact: 'يرجى إضافة وسيلة تواصل واحدة على الأقل (هاتف، واتساب، أو بريد إلكتروني).',
  publishedMsg: 'تم نشر إعلانك في قسم الوظائف.',
  updatedMsg: 'تم تحديث الإعلان.',
  closedMsg: 'تم إغلاق الإعلان.',
  reopenedMsg: 'تمت إعادة فتح الإعلان.',
  deletedMsg: 'تم حذف الإعلان.',
  whatsappGreetingOffering: 'مرحباً، شاهدت إعلان الوظيفة في LabLinks Jobs:',
  whatsappGreetingSeeking: 'مرحباً، شاهدت طلب العمل الخاص بك في LabLinks Jobs:',
  employmentLabels: {
    full_time: 'دوام كامل',
    part_time: 'دوام جزئي',
    freelance: 'عمل حر',
    internship: 'تدريب',
  },
  experienceLabels: {
    entry: 'مبتدئ',
    '1_3_years': '1–3 سنوات',
    '3_5_years': '3–5 سنوات',
    '5_plus_years': '+5 سنوات',
  },
  categoryLabels: {
    'General Dentist': 'طبيب أسنان عام',
    'Specialist Dentist': 'طبيب أسنان اختصاص',
    'Dental Assistant': 'مساعد طبيب أسنان',
    'Clinic Receptionist': 'استقبال عيادة',
    'CAD/CAM Designer': 'مصمم CAD/CAM',
    'Ceramic Technician': 'فني سيراميك',
    'Dental Technician': 'فني أسنان',
    'Ortho Technician': 'فني تقويم',
    'Lab Manager': 'مدير مختبر',
    'Sales & Delivery': 'مبيعات وتوصيل',
    Other: 'أخرى',
  },
};

const KU: JobsTranslations = {
  ...EN,
  title: 'کارەکان',
  subtitle: 'پزیشک و تەکنیکار و ستاف دامەزرێنە — یان پڕۆفایلەکەت دابنێ بۆ دۆزینەوەی کار.',
  postBtn: 'بڵاوکردنەوەی کار',
  tabOffering: 'هەلی کار',
  tabSeeking: 'گەڕان بۆ کار',
  tabAll: 'هەموو',
  tabMine: 'پۆستەکانم',
  searchPlaceholder: 'گەڕان بەدوای ناونیشان یان پسپۆڕی...',
  allCategories: 'هەموو پسپۆڕییەکان',
  allTypes: 'هەموو جۆرەکان',
  allExperience: 'هەموو ئەزموونەکان',
  locationFilterPlaceholder: 'شار...',
  showClosed: 'پیشاندانی داخراوەکان',
  clearFilters: 'سڕینەوەی فلتەرەکان',
  postsCountSuffix: 'پۆست',
  emptyTitle: 'هیچ پۆستێک نییە',
  emptyBody: 'هیچ پۆستێک لەگەڵ فلتەرەکەت ناگونجێت.',
  emptyMine: 'هێشتا هیچ پۆستێکت بڵاونەکردووەتەوە.',
  typeOfferingLabel: 'هەلی کار پێشکەش بکە',
  typeOfferingHint: 'بۆ نۆرینگە یان تاقیگە',
  typeSeekingLabel: 'گەڕان بۆ کار',
  typeSeekingHint: 'بەدوای کاردا دەگەڕێم',
  callBtn: 'پەیوەندی',
  whatsappBtn: 'واتسئاپ',
  emailBtn: 'ئیمەیڵ',
  editBtn: 'دەستکاری',
  closePostBtn: 'داخستن',
  reopenPostBtn: 'کردنەوە',
  deleteBtn: 'سڕینەوە',
  statusOpen: 'کراوەیە',
  statusClosed: 'داخراوە',
  badgeOffering: 'هەلی کار',
  badgeSeeking: 'دەگەڕێت بۆ کار',
  employmentLabels: {
    full_time: 'کاتی تەواو',
    part_time: 'کاتی کەم',
    freelance: 'سەربەخۆ',
    internship: 'ڕاهێنان',
  },
  experienceLabels: {
    entry: 'سەرەتایی',
    '1_3_years': '١–٣ ساڵ',
    '3_5_years': '٣–٥ ساڵ',
    '5_plus_years': '+٥ ساڵ',
  },
};

const TR: JobsTranslations = {
  ...EN,
  title: 'İş İlanları',
  subtitle: 'Diş hekimi, teknisyen ve klinik personeli işe alın — ya da iş arayışınızı paylaşın.',
  postBtn: 'İlan ver',
  tabOffering: 'İş İlanları',
  tabSeeking: 'İş Arayanlar',
  tabAll: 'Tümü',
  tabMine: 'İlanlarım',
  searchPlaceholder: 'Pozisyon, uzmanlık veya açıklama ara...',
  allCategories: 'Tüm roller',
  allTypes: 'Tüm çalışma tipleri',
  allExperience: 'Tüm deneyimler',
  locationFilterPlaceholder: 'Şehir filtrele...',
  showClosed: 'Kapalıları göster',
  clearFilters: 'Filtreleri temizle',
  postsCountSuffix: 'ilan',
  emptyTitle: 'İlan bulunamadı',
  emptyBody: 'Filtrelerinize uygun ilan yok.',
  emptyMine: 'Henüz ilan paylaşmadınız.',
  typeOfferingLabel: 'İş ilanı ver',
  typeOfferingHint: 'Klinik veya laboratuvar için işe alım',
  typeSeekingLabel: 'İş arıyorum',
  typeSeekingHint: 'Yeni bir pozisyon arıyorum',
  callBtn: 'Ara',
  whatsappBtn: 'WhatsApp',
  emailBtn: 'E-posta',
  editBtn: 'Düzenle',
  closePostBtn: 'Kapat',
  reopenPostBtn: 'Tekrar aç',
  deleteBtn: 'Sil',
  statusOpen: 'Açık',
  statusClosed: 'Kapalı',
  badgeOffering: 'İş İlanı',
  badgeSeeking: 'İş Arıyor',
  employmentLabels: {
    full_time: 'Tam zamanlı',
    part_time: 'Yarı zamanlı',
    freelance: 'Serbest',
    internship: 'Staj',
  },
  experienceLabels: {
    entry: 'Başlangıç',
    '1_3_years': '1–3 yıl',
    '3_5_years': '3–5 yıl',
    '5_plus_years': '5+ yıl',
  },
};

const JOBS_DICTS: Record<Language, JobsTranslations> = {
  en: EN,
  ar: AR,
  ku: KU,
  tr: TR,
};

export function useJobsI18n(): JobsTranslations {
  const { lang } = useI18n();
  return JOBS_DICTS[lang] || EN;
}
