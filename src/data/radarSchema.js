export const RADAR_CATEGORIES = [
  { id: 'fees', label: 'الرسوم والمصاريف الحكومية' },
  { id: 'documents', label: 'الأوراق والمستندات المطلوبة' },
  { id: 'eligibility', label: 'شروط الاستحقاق والأهلية' },
  { id: 'steps', label: 'الإجراءات وخطوات التقديم' },
  { id: 'processing_time', label: 'مدة التنفيذ والاستخراج' },
  { id: 'working_hours', label: 'مواعيد العمل الرسمية' },
  { id: 'appointments', label: 'شروط الحجز والمواعيد' },
  { id: 'official_urls', label: 'البوابات والروابط الرسمية' },
  { id: 'availability', label: 'إتاحة الخدمة أو إيقافها' },
  { id: 'forms', label: 'الاستمارات والنماذج القابلة للتحميل' },
  { id: 'new_services', label: 'خدمات حكومية جديدة' },
  { id: 'authorities_locations', label: 'الجهات المختصة ومواقع التقديم' }
]

export const RADAR_REVIEW_STATUSES = {
  pending: { label: 'بانتظار المراجعة', tone: 'gold' },
  needs_verification: { label: 'يحتاج تحقق إضافي', tone: 'coral' },
  approved: { label: 'معتمد ومنشور', tone: 'emerald' },
  rejected: { label: 'مرفوض', tone: 'neutral' }
}

export function buildRadarChangeRecord(input) {
  const now = new Date().toISOString()
  return {
    serviceId: String(input.serviceId || ''),
    serviceName: String(input.serviceName || ''),
    previousInfo: String(input.previousInfo || ''),
    newInfo: String(input.newInfo || ''),
    category: RADAR_CATEGORIES.some(c => c.id === input.category) ? input.category : 'fees',
    officialSourceUrl: String(input.officialSourceUrl || ''),
    sourceAuthority: String(input.sourceAuthority || ''),
    sourceType: input.sourceType === 'official' ? 'official' : 'third_party',
    detectedAt: input.detectedAt || now,
    effectiveDate: String(input.effectiveDate || ''),
    lastVerified: String(input.lastVerified || ''),
    confidence: ['high', 'medium', 'low'].includes(input.confidence) ? input.confidence : 'medium',
    reviewStatus: 'pending',
    userExplanation: String(input.userExplanation || ''),
    approvalHistory: []
  }
}
