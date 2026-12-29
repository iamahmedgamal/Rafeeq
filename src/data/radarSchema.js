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

export const RADAR_WORKFLOW_STEPS = ['detected', 'needs_verification', 'approved', 'published']

export const RADAR_REVIEW_STATUSES = {
  detected: { label: 'مرصود', tone: 'gold' },
  pending: { label: 'بانتظار المراجعة', tone: 'gold' },
  needs_verification: { label: 'محتاج مراجعة', tone: 'coral' },
  approved: { label: 'معتمد', tone: 'emerald' },
  published: { label: 'منشور في التطبيق', tone: 'emerald' },
  rolled_back: { label: 'اترجّع', tone: 'neutral' },
  rejected: { label: 'مرفوض', tone: 'neutral' }
}

export function canTransitionRadarStatus(current = 'pending', next = 'approved') {
  const allowed = {
    detected: ['needs_verification', 'approved', 'rejected'],
    pending: ['needs_verification', 'approved', 'published', 'rejected'],
    needs_verification: ['approved', 'rejected'],
    approved: ['published', 'rolled_back', 'rejected'],
    published: ['rolled_back'],
    rolled_back: ['needs_verification', 'approved'],
    rejected: ['needs_verification']
  }
  return (allowed[current] || []).includes(next)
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
    workflowStage: 'detected',
    reviewerEmail: String(input.reviewerEmail || ''),
    userExplanation: String(input.userExplanation || ''),
    approvalHistory: []
  }
}

// Where this file's rows come from, in the three states scripts/audit-provenance.mjs reads (main, 29 Dec 2026):
// external needs a link or a document, internal is something we defined, community came from people. This one:
export const DATA_PROVENANCE = Object.freeze({ provenance: 'internal', reason: 'فئات الرادار بتاعتنا، مفيش جهة برّه نشرتها.' })
