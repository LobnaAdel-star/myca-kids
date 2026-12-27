import type { Money } from './money';

export type { Money } from './money';

export type ID = string;
export type IsoDate = string;

export interface Page<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
  total: number | null;
}

export type CourseLevel = 'beginner' | 'intermediate' | 'advanced' | 'all_levels';

export type CatalogueType = 'course' | 'booklet';

export type WritableCourseLevel = Exclude<CourseLevel, 'all_levels'>;

export type CourseStatus =
  | 'draft'
  | 'pending'
  | 'published'
  | 'inactive'
  | 'upcoming'
  | 'private'
  | 'rejected'
  | 'enrollment_closed';

export type ItemType = 'lesson' | 'quiz' | 'assignment';

export type CourseSortKey =
  | 'newest'
  | 'oldest'
  | 'price_low'
  | 'price_high'
  | 'rating'
  | 'popular'
  | 'title';

export type EnrollmentStatus = 'active' | 'completed' | 'expired' | 'revoked';
export type CertificateStatus = 'issued' | 'revoked';
export type AttemptStatus = 'in_progress' | 'submitted' | 'graded';
export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'hidden';

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'cancelled'
  | 'failed'
  | 'draft'
  | 'suspended'
  | 'refunded';

export type QuestionType =
  | 'single_choice'
  | 'multiple_choice'
  | 'fill_in_the_blank'
  | 'plain_text';

export interface Me {
  id: ID;
  email: string;
  username: string | null;
  name: string;
  firstName: string;
  lastName: string;
  headline: string | null;
  bio: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  postalCode: string | null;
  skills: string | null;
  socialLinks: Record<string, string>;
  locale: string | null;
  timezone: string | null;
  status: string;
  twoFactorEnabled: boolean;
  roles: string[];
  isInstructor: boolean;
  isAdmin: boolean;
  imageUrl: string | null;
  wishlist: ID[];
  notificationPreferences: Record<string, boolean>;
}

export interface UpdateProfileInput {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  headline?: string;
  bio?: string;
  skills?: string;
  socialLinks?: Record<string, string>;
  imagePath?: string;
  name?: string;
  locale?: string;
  timezone?: string;
}

export interface CourseSummary {
  id: ID;
  slug: string;
  title: string;
  type: CatalogueType;
  subtitle: string | null;
  level: CourseLevel;
  language: string;
  status: CourseStatus;
  price: Money;
  compareAtPrice: Money | null;
  isFree: boolean;
  isEnrollmentOpen: boolean;
  rating: Rating;
  durationMinutes: number;
  enrollmentCount: number;
  lessonCount: number;
  sectionCount: number;
  thumbnailUrl: string | null;
  publishedAt: IsoDate | null;
  isFeatured: boolean;
  category: CategoryRef | null;
  instructor: InstructorRef | null;
  isEnrolled: boolean;
  isWishlisted: boolean;
  includedWithCourseId?: ID | null;
  progress: ProgressSummary | null;
}

export interface Rating {
  average: number;
  count: number;
}

export interface ProgressSummary {
  percent: number;
  completedLessons: number;
  totalLessons: number;
  isCompleted: boolean;
  completedLessonIds: ID[] | null;
}

export interface InstructorRef {
  id: ID;
  name: string;
  headline: string | null;
  imageUrl: string | null;
}

export interface SidebarFeatures {
  lectures: number | null;
  quizzes: number | null;
  duration: string | null;
  skill_level: string | null;
  language: string | null;
  students: number | null;
  certificate: boolean | null;
  assessments: boolean | null;
}

export interface Course extends CourseSummary {
  registrationFormId: number | null;
  openEnrolment?: { startDates: IsoDate[]; qualifications: string[] } | null;
  sidebar_features?: SidebarFeatures | null;
  bundles?: BundleSummary[];
  description: string | null;
  outcomes: string[];
  requirements: string[];
  faqs: { question: string; answer: string }[];
  subCategory: CategoryRef | null;
  tags: string[];
  instructors: InstructorRef[];
  previewVideoUrl: string | null;
  previewImageUrl: string | null;
  curriculum: CurriculumSection[];
  rejectionReason: string | null;

  listPrice: Money;
  discountedPrice: Money | null;
  enableDripContent: boolean;
  expiryPeriod: number | null;
  publishDate: string | null;

  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string[];

  linkedBooklets: CourseSummary[];
}

export interface CatalogueRef {
  id: ID;
  title: string;
  slug: string | null;
}

export type BookletAccessVia = 'direct' | 'course';

export interface BookletAccess {
  hasAccess: boolean;
  via: BookletAccessVia | null;
  viaCourse: CatalogueRef | null;
}

export interface BookletReading {
  lastPage: number;
  percent: number | null;
  completedAt: IsoDate | null;
}

export interface BookletSummary extends CourseSummary {
  access: BookletAccess | null;
  pages: number | null;
  reading: BookletReading | null;
}

export interface Booklet extends Course {
  access: BookletAccess | null;
  pages: number | null;
  sizeBytes: number | null;
  reading: BookletReading | null;
  linkedCourses: CourseSummary[];
}

export interface BookletReader {
  booklet: {
    id: ID;
    slug: string;
    title: string;
    pages: number | null;
    sizeBytes: number | null;
    thumbnailUrl: string | null;
  };
  access: {
    hasAccess: boolean;
    via: BookletAccessVia | null;
    viaCourse: CatalogueRef | null;
  };
  watermark: { name: string; email: string; ref: string };
  reading: BookletReading;
}

export interface BookletReadLink {
  url: string;
  expiresAt: IsoDate | null;
}

export interface BundlePricing {
  price: Money;
  effectivePrice: Money;
  itemsValue: Money;
  savings: Money;
  discountFlag: boolean;
}

export interface BundleSummary {
  id: ID;
  title: string;
  slug: string;
  thumbnailUrl: string | null;
  isAvailable: boolean;
  pricing: BundlePricing;
  itemsCount: number;
  types: { courses: number; booklets: number };
}

export interface Bundle extends BundleSummary {
  shortDescription: string | null;
  description: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string[];
  items: CourseSummary[];
  ownedCourseIds: ID[] | null;
}

export interface BootcampTerm {
  name: string;
  slug: string;
  description: string | null;
}

export interface BootcampPricing {
  price: Money | null;
  salePrice: Money | null;
  effectivePrice: Money | null;
  isFree: boolean;
  onSale: boolean;
}

export interface BootcampSummary {
  id: ID;
  slug: string;
  title: string;
  thumbnailUrl: string | null;
  fields: BootcampTerm[];
  pricing: BootcampPricing;
  durationLabel: string | null;
  startDate: IsoDate | null;
  startsAt: string | null;
  endsAt: string | null;
  state: 'open' | 'closed' | 'full' | 'started' | 'ended' | 'unknown';
  updatedAt: string | null;
}

export interface Bootcamp extends BootcampSummary {
  shortDescription: string | null;
  description: string | null;
  endDate: IsoDate | null;
  startTime: string | null;
  endTime: string | null;
  registrationDeadline: IsoDate | null;
  daysLeft: number | null;
  locations: BootcampTerm[];
  related: BootcampSummary[];
  metaTitle: string | null;
  metaDescription: string | null;
  registration: { id: ID; status: string; pendingReason: 'awaiting_seat' | 'duplicate' | null; orderId: ID | null } | null;
  openOrder: { id: ID; canResumePayment: boolean; canCancel: boolean } | null;
  registrationFormId: number | null;
  openEnrolment: { startDates: IsoDate[]; qualifications: string[] } | null;
}

export interface CategoryRef {
  id: ID;
  slug: string;
  name: string;
}

export interface Category extends CategoryRef {
  children: Category[];
  courseCount: number;
  imageUrl: string | null;
}

export interface CurriculumSection {
  id: ID;
  title: string;
  position: number;
  items: CurriculumItem[];
}

export interface CurriculumItem {
  id: ID;
  type: ItemType;
  title: string;
  position: number;
  contentType: LessonContentType;
  isPreview: boolean;
  isLocked: boolean;
  isCompleted: boolean;
  durationSeconds: number;
  quiz: QuizMeta | null;
  isRequired: boolean;
  isFinalAssessment: boolean;
}

export interface Curriculum {
  course: { id: ID; slug: string; title: string };
  sections: CurriculumSection[];
}

export interface InstructorProfile {
  id: ID;
  name: string;
  headline: string | null;
  bio: string | null;
  skills: string | null;
  socialLinks: Record<string, string>;
  imageUrl: string | null;
  courseCount: number;
  courses: CourseSummary[];
}

export interface Enrollment {
  id: ID;
  courseId: ID;
  status: EnrollmentStatus;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
  enrolledAt: IsoDate;
  completedAt: IsoDate | null;
  lastItemId: ID | null;
  expiresAt: IsoDate | null;
  course: CourseSummary;
}

export interface ItemProgress {
  itemId: ID;
  status: 'not_started' | 'in_progress' | 'completed';
  completedAt: IsoDate | null;
}

export interface CoursePlayer {
  enrollment: Enrollment;
  sections: PlayerSection[];
}

export interface PlayerSection {
  id: ID;
  title: string;
  position: number;
  items: PlayerItem[];
}

export interface PlayerItem {
  id: ID;
  type: ItemType;
  title: string;
  position: number;
  contentType: LessonContentType;
  isPreview: boolean;
  available: boolean;
  progress: ItemProgress | null;
  durationSeconds: number;
  quiz: QuizMeta | null;
  dripOffsetDays: number | null;
  dripAfterItemId: ID | null;
  isRequired: boolean;
  isFinalAssessment: boolean;
}

export type LessonContentType =
  | 'video'
  | 'audio'
  | 'document'
  | 'image'
  | 'iframe'
  | 'quiz'
  | 'text';

export interface LessonResource {
  id: ID;
  title: string | null;
  fileName: string;
  url: string | null;
}

export interface Lesson {
  id: ID;
  title: string;
  courseId: ID;
  sectionId: ID | null;
  contentType: LessonContentType;
  body: string | null;
  caption: string | null;
  videoProvider: 'vimeo' | 'youtube' | 'html5' | 'external' | null;
  videoUrl: string | null;
  audioUrl: string | null;
  attachmentUrl: string | null;
  durationSeconds: number;
  durationMinutes: number | null;
  isPreview: boolean;
  isLocked: boolean;
  isCompleted: boolean;
  resources: LessonResource[];
}

export interface PlayableItem {
  id: ID;
  type: ItemType;
  title: string;
  sectionId: ID;
  lesson: Lesson | null;
  quiz: QuizMeta | null;
}

export interface VideoEmbed {
  provider: 'vimeo' | 'youtube' | null;
  videoId: string | null;
}

export type AssignmentLatePolicy = 'allow' | 'deny';
export type AssignmentSubmissionMode = 'text' | 'file' | 'both';
export type AssignmentCompletionRule = 'on_pass' | 'on_submit';
export type AssignmentSubmissionStatus = 'submitted' | 'under_review' | 'graded' | 'returned';
export type AssignmentBlockedReason = 'pending_review' | 'passed' | 'attempts_exhausted' | 'closed';

export interface LessonAssignment {
  lessonId: ID;
  instructions: string | null;
  maxPoints: number;
  passPoints: number;
  dueAt: IsoDate | null;
  latePolicy: AssignmentLatePolicy;
  lateUntil: IsoDate | null;
  maxAttempts: number;
  submissionMode: AssignmentSubmissionMode;
  allowedExtensions: string[];
  maxFiles: number;
  maxFileKb: number;
  completionRule: AssignmentCompletionRule;
}

export interface AssignmentSubmissionFile {
  id: ID;
  originalName: string;
  size: number;
  mime: string;
}

export interface AssignmentSubmission {
  id: ID;
  lessonId: ID;
  courseId: ID;
  attemptNo: number;
  status: AssignmentSubmissionStatus;
  isLate: boolean;
  grade: number | null;
  passed: boolean | null;
  submittedAt: IsoDate | null;
  gradedAt: IsoDate | null;
  body: string | null;
  feedback: string | null;
  graderName: string | null;
  files: AssignmentSubmissionFile[];
}

export interface AssignmentView {
  assignment: LessonAssignment;
  attemptsUsed: number;
  attemptsLeft: number | null;
  canSubmit: boolean;
  blockedReason: AssignmentBlockedReason | null;
  isLateNow: boolean;
  latest: AssignmentSubmission | null;
}

export interface AssignmentSubmissionInput {
  body?: string;
  files?: File[];
}

export interface QuizMeta {
  id: ID;
  title: string;
  totalMarks: number;
  passMark: number;
  attemptLimit: number;
  questionCount: number | null;
}

export interface QuizProgress {
  answers: SavedAnswer[];
  expiresAt: IsoDate | null;
  secondsRemaining: number | null;
}

export interface Quiz extends QuizMeta {
  courseId: ID;
  durationSeconds: number;
  attemptsUsed: number;
  canAttempt: boolean;
  attemptInProgress: QuizProgress | null;
  questions: QuizQuestion[];
}

export interface QuizQuestion {
  id: ID;
  type: QuestionType;
  prompt: string;
  position: number;
  options: string[];
  numberOfOptions: number;
}

export interface SavedAnswer {
  questionId: ID;
  answer: string | string[];
}

export interface QuizResult {
  id: ID;
  quizId: ID;
  quizTitle: string | null;
  score: number;
  totalQuestions: number;
  correctCount: number;
  percentage: number;
  passed: boolean;
  isSubmitted: boolean;
  correctQuestionIds: ID[];
  answers: SavedAnswer[];
  submittedAt: IsoDate | null;
}

export interface QuizAttempt {
  id: ID;
  quizId: ID;
  status: AttemptStatus;
  attemptNumber: number;
  startedAt: IsoDate;
  expiresAt: IsoDate | null;
  submittedAt: IsoDate | null;
  questions: QuizQuestion[];
  answers: SavedAnswer[];
}

export interface AttemptResult {
  id: ID;
  status: AttemptStatus;
  scoreRaw: number | null;
  scorePercent: number | null;
  passed: boolean | null;
  submittedAt: IsoDate | null;
  gradedAt: IsoDate | null;
  answers: GradedAnswer[];
}

export interface GradedAnswer {
  questionId: ID;
  answer: unknown;
  isCorrect: boolean | null;
  pointsAwarded: number | null;
  explanation: string | null;
}

export interface CheckoutInput {
  courseIds: ID[];
  provider: string;
  couponCode?: string;
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutResult {
  orderId: ID;
  status: OrderStatus;
  provider: string;
  redirectUrl: string | null;
  idempotentReplay?: boolean;
  orderKey?: string | null;
  isFree?: boolean;
  enrolledCourseIds?: ID[];
}

export interface CouponValidation {
  valid: boolean;
  code?: string;
  discount: Money | null;
  reason?: string;
}

export interface QuoteLine {
  courseId: ID;
  title: string;
  slug: string;
  thumbnailUrl: string | null;
  quantity: number;
  regularPrice: Money;
  unitPrice: Money;
  lineTotal: Money;
  isFree: boolean;
  alreadyOwned: boolean;
}

export interface CheckoutQuote {
  currency: string;
  currencySymbol: string;
  items: QuoteLine[];
  subtotal: Money;
  discount: Money;
  total: Money;
  coupon: {
    code: string;
    valid: boolean;
    discountType: string | null;
    amount: number;
    message: string | null;
  } | null;
  warnings: { courseId: ID; code: string; message: string }[];
}

export interface PaymentGateway {
  id: string;
  title: string;
  description: string;
  iconUrl: string | null;
  order: number;
  supports: string[];
  needsRedirect: boolean;
}

export interface GatewayList {
  currency: string;
  currencySymbol: string;
  gateways: PaymentGateway[];
}

export interface CheckoutStatus {
  orderId: ID;
  status: OrderStatus;
  paid: boolean;
  enrolled: boolean;
  total: Money;
  paymentMethodTitle: string | null;
  transactionId: string | null;
  paidAt: IsoDate | null;
  paymentUrl: string | null;
  courses: { courseId: ID; title: string; slug: string; enrolled: boolean }[];
}

export interface OrderItem {
  courseId: ID;
  bootcampId?: ID | null;
  bootcampRegistration?: { id: ID; status: string; pendingReason: string | null } | null;
  snapshot?: { startDate?: string | null; endDate?: string | null; startTime?: string | null; endTime?: string | null; locations?: string[] } | null;
  bundle: CatalogueRef | null;
  courseType: CatalogueType | null;
  slug: string | null;
  title: string;
  price: Money;
  priceFormatted: string;
  quantity: number;
}

export interface Order {
  id: ID;
  status: OrderStatus;
  isPaid: boolean;
  total: Money;
  totalFormatted: string;
  baseTotal: Money | null;
  baseTotalFormatted: string | null;
  isConverted: boolean;
  subtotal: Money;
  paymentMethodTitle: string | null;
  orderKey: string | null;
  createdAt: IsoDate;
  canResumePayment: boolean;
  canCancelOrder: boolean;
  items: OrderItem[];
}

export interface Plan {
  id: ID;
  name: string;
  price: Money;
  interval: string;
  courseIds: ID[];
}

export interface Subscription {
  id: ID;
  status: string;
  planId: ID;
  currentPeriodEnd: IsoDate | null;
  cancelAtPeriodEnd: boolean;
  plan?: Plan;
}

export type CertificateFormat = 'png' | 'pdf' | 'svg';

export interface Certificate {
  id: ID;
  shareableCode: string;
  status: CertificateStatus;
  courseId: ID;
  courseTitle: string;
  studentName: string;
  issuedAt: IsoDate;
  imageUrl: string | null;
  formats: CertificateFormat[] | null;
  verifyUrl: string;
  downloadUrl: string;
  certKey: string;
  serialNumber: string;
  expiresAt: IsoDate | null;
  grade: number | null;
}

export interface CertificateVerification {
  valid: boolean;
  status: CertificateStatus;
  serialNumber: string;
  learnerName: string;
  courseTitle: string;
  issuedAt: IsoDate;
  imageUrl: string | null;
  formats: CertificateFormat[] | null;
  isLegacy: boolean;
}

export interface CertificateEligibility {
  eligible: boolean;
  certificate: Certificate | null;
  reason: string | null;
  progressPercent: number | null;
  requiresName: boolean;
}

export interface Review {
  id: ID;
  rating: number;
  title: string | null;
  body: string | null;
  status: ReviewStatus;
  createdAt: IsoDate;
  author: { name: string; imageUrl: string | null } | null;
  authorId: ID | null;
}

export interface ReviewSummary {
  average: number;
  total: number;
  histogram: Record<string, number>;
}

export interface CourseReviewsPage extends Page<Review> {
  summary: ReviewSummary;
  canReview: boolean | null;
  myReview: Review | null;
  cannotReviewReason: string | null;
}

export interface CreateReviewInput {
  rating: number;
  title?: string;
  body?: string;
}

export interface Notification {
  id: ID;
  type: string;
  title: string;
  body: string | null;
  data: Record<string, unknown>;
  readAt: IsoDate | null;
  isRead: boolean;
  createdAt: IsoDate;
}

export type NotificationSettings = Record<string, boolean>;

export interface NotificationPreference {
  type: string;
  channel: string;
  enabled: boolean;
}

export interface Discussion {
  id: ID;
  body: string;
  courseId: ID;
  isPinned: boolean;
  isResolved: boolean;
  createdAt: IsoDate;
  author: { name: string } | null;
  authorId: ID | null;
  isInstructorReply: boolean;
  replies?: Discussion[];
}

export interface Announcement {
  id: ID;
  title: string;
  body: string;
  courseId: ID | null;
  publishedAt: IsoDate;
}

export interface UploadResult {
  path: string;
  url: string;
  name: string;
  size: number;
  mime: string;
}

export type UploadKind = 'image' | 'document' | 'video' | 'audio';

export type InstructorApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface InstructorApplication {
  id: ID;
  status: InstructorApplicationStatus;
  documentUrl: string | null;
  reason: string | null;
  reviewedAt: IsoDate | null;
  createdAt: IsoDate;
}

export interface InstructorAnalytics {
  totalCourses: number;
  coursesByStatus: Record<string, number>;
  totalStudents: number;
  totalEnrolments: number;
  totalLessons: number;
  certificatesIssued: number;
  averageRating: number;
}

export interface CourseAnalytics {
  courseId: ID;
  title: string;
  status: CourseStatus;
  totalStudents: number;
  totalEnrolments: number;
  totalLessons: number;
  totalSections: number;
  completedEnrolments: number;
  completionRate: number;
  averageProgress: number;
  certificatesIssued: number;
  rating: Rating;
  averageRating: number;
  totalReviews: number;
  revenue: { total: Money; note: string | null };
}

export interface Section {
  id: ID;
  courseId: ID;
  title: string;
  position: number;
  lessonCount: number;
  startDate: string | null;
  endDate: string | null;
  restrictedBy: string | null;
}

export interface InstructorLesson {
  id: ID;
  courseId: ID;
  sectionId: ID | null;
  title: string;
  lessonType: string;
  duration: string | null;
  position: number;
  isFree: boolean;
  summary: string | null;
  caption: string | null;
  videoType: string | null;
  videoUrl: string | null;
  audioUrl: string | null;
  attachmentUrl: string | null;
  attachmentType: string | null;
  cloudVideoId: number | null;
  mobileVideoUrl: string | null;
  mobileVideoType: string | null;
  quiz: QuizMeta | null;
  quizAttempt: number;
}

export interface InstructorQuestion {
  id: ID;
  quizId: ID;
  type: QuestionType;
  prompt: string;
  options: string[];
  correctAnswers: string[];
  position: number;
}
