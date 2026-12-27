import { cacheTag } from './cache-tags';
import { mapCourseStatus } from './course-status';
import { lessonPayload, rememberLessonPayloads } from './lesson-payloads';
import { enrolmentStatus } from './enrolment-status';
import { type Http, type HttpOptions } from './http';
import { mediaUrl } from './media';
import { catalogCurrency, formatMoney, fromMajor, type Money } from './money';
import { orderStatus } from './order-status';
import { apiError, isApiError, SESSION_ABSENT, unsupportedError } from './problem';
import type * as T from './types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- see comment above
export type Raw = Record<string, any>;

function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function num(v: unknown, fallback = 0): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function bool(v: unknown): boolean {
  return v === true || v === 1 || v === '1';
}

function id(v: unknown): T.ID {
  return v === undefined || v === null ? '' : String(v);
}

function orNull(v: unknown): string | null {
  const s = str(v);
  return s === '' ? null : s;
}

function strList(v: unknown): string[] {
  return Array.isArray(v) ? v.map((x) => str(x)).filter(Boolean) : [];
}

function record<V>(v: unknown, coerce: (x: unknown) => V): Record<string, V> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const out: Record<string, V> = {};
  for (const [k, value] of Object.entries(v as Record<string, unknown>)) out[k] = coerce(value);
  return out;
}

function price(value: unknown, currency?: unknown): Money {
  return fromMajor(num(value), str(currency) || catalogCurrency());
}

function pageOf<D>(items: D[], page: number, total: number | null, hasMore: boolean): T.Page<D> {
  return {
    data: items,
    nextCursor: hasMore ? String(page + 1) : null,
    hasMore,
    total,
  };
}

function emptyPage<D>(): T.Page<D> {
  return { data: [], nextCursor: null, hasMore: false, total: 0 };
}

export interface PageQuery {
  limit?: number;
  cursor?: string;
}

export function paging(query: PageQuery, defaultPageSize = 15): { page: number; per_page: number } {
  const page = Math.max(1, num(query.cursor, 1));
  const per_page = Math.min(100, Math.max(1, num(query.limit, defaultPageSize)));
  return { page, per_page };
}

export function unwrap<D = Raw>(body: unknown, what: string): D {
  if (body && typeof body === 'object' && 'data' in body) {
    const data = (body as Raw).data;
    if (data !== null && data !== undefined) return data as D;
  }
  throw apiError('NOT_FOUND', 404, `${what} not found`);
}

function unwrapOrNull<D = Raw>(body: unknown): D | null {
  if (!body || typeof body !== 'object') return null;
  const data = (body as Raw).data;
  return data === null || data === undefined ? null : (data as D);
}

function rows(body: unknown): Raw[] {
  const data = body && typeof body === 'object' ? (body as Raw).data : null;
  return Array.isArray(data) ? (data as Raw[]) : [];
}

export function pageFrom<D>(body: unknown, map: (row: Raw) => D, fallbackPage: number): T.Page<D> {
  const meta = (body as Raw)?.meta ?? {};
  const page = num(meta.current_page, fallbackPage);
  const lastPage = num(meta.last_page, 0);
  const hasMore = meta.has_more === undefined ? lastPage > page : bool(meta.has_more);
  return pageOf(
    rows(body).map(map),
    page,
    meta.total === undefined ? null : num(meta.total, 0),
    hasMore,
  );
}

function mapUserStatus(v: unknown): string {
  const n = num(v, 1);
  if (n === 0) return 'unverified';
  if (n === 2) return 'blocked';
  return 'active';
}

function mapMe(r: Raw): T.Me {
  const first = str(r.first_name);
  const last = str(r.last_name);
  const username = orNull(r.username);
  return {
    id: id(r.id),
    email: str(r.email),
    username,
    name:
      str(r.full_name) ||
      [first, last].filter(Boolean).join(' ').trim() ||
      username ||
      str(r.email),
    firstName: first,
    lastName: last,
    headline: orNull(r.title),
    bio: orNull(r.biography),
    phone: orNull(r.phone),
    address: orNull(r.address),
    city: orNull(r.city),
    postalCode: orNull(r.postal_code),
    skills: orNull(r.skills),
    socialLinks: record(r.social_links, (v) => str(v)),
    locale: null,
    timezone: null,
    status: mapUserStatus(r.status),
    twoFactorEnabled: false,
    roles: [str(r.role) || (bool(r.is_admin) ? 'admin' : 'user')].filter(Boolean),
    isInstructor: bool(r.is_instructor),
    isAdmin: bool(r.is_admin),
    imageUrl: mediaUrl(r.image),
    wishlist: Array.isArray(r.wishlist) ? r.wishlist.map(id) : [],
    notificationPreferences: record(r.notification_preferences, bool),
  };
}

export async function getMe(http: Http): Promise<T.Me> {
  const profile = unwrapOrNull<Raw>(await http<Raw>('GET', '/auth/me'));
  if (!profile) throw apiError(SESSION_ABSENT, 401, 'Not signed in');
  return mapMe(profile);
}

export async function updateMe(http: Http, input: T.UpdateProfileInput): Promise<T.Me> {
  const body: Raw = {};
  if (input.name !== undefined && input.firstName === undefined) {
    const [first, ...rest] = input.name.trim().split(/\s+/);
    if (first) body.first_name = first;
    if (rest.length) body.last_name = rest.join(' ');
  }
  if (input.firstName !== undefined) body.first_name = input.firstName;
  if (input.lastName !== undefined) body.last_name = input.lastName;
  if (input.email !== undefined) body.email = input.email;
  if (input.phone !== undefined) body.phone = input.phone;
  if (input.address !== undefined) body.address = input.address;
  if (input.city !== undefined) body.city = input.city;
  if (input.postalCode !== undefined) body.postal_code = input.postalCode;
  if (input.headline !== undefined) body.title = input.headline;
  if (input.bio !== undefined) body.biography = input.bio;
  if (input.skills !== undefined) body.skills = input.skills;
  if (input.socialLinks !== undefined) body.social_links = input.socialLinks;
  if (input.imagePath !== undefined) body.image = input.imagePath;

  return mapMe(unwrap(await http<Raw>('PUT', '/profile', { body }), 'Profile'));
}

export async function changePassword(
  http: Http,
  input: { currentPassword: string; newPassword: string; revokeOtherSessions?: boolean },
): Promise<void> {
  await http('PUT', '/profile/password', {
    body: {
      current_password: input.currentPassword,
      password: input.newPassword,
      password_confirmation: input.newPassword,
    },
  });
}

export async function deleteAccount(http: Http, input: { currentPassword: string }): Promise<void> {
  await http('DELETE', '/profile', {
    body: { current_password: input.currentPassword, confirm: true },
  });
}

export interface SignInInput {
  login: string;
  password: string;
  rememberMe?: boolean;
}

export interface SignUpInput {
  username: string;
  email: string;
  phone: string;
  password: string;
  firstName?: string;
  lastName?: string;
  context?: 'kids';
}

export async function signIn(http: Http, input: SignInInput): Promise<{ user: Raw }> {
  return http<{ user: Raw }>('POST', '/api/session/login', {
    body: { login: input.login, password: input.password },
  });
}

export async function signUp(
  http: Http,
  input: SignUpInput,
): Promise<{
  user: Raw;
  signedIn: boolean;
  verificationRequired?: boolean;
  email?: string;
}> {
  return http<{
    user: Raw;
    signedIn: boolean;
    verificationRequired?: boolean;
    email?: string;
  }>('POST', '/api/session/register', {
    body: {
      username: input.username,
      email: input.email,
      phone: input.phone,
      password: input.password,
      ...(input.firstName ? { first_name: input.firstName } : {}),
      ...(input.lastName ? { last_name: input.lastName } : {}),
      ...(input.context ? { context: input.context } : {}),
    },
  });
}

export interface PasswordSetupSignUpInput {
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
}

export async function signUpWithPasswordSetup(
  http: Http,
  input: PasswordSetupSignUpInput,
  /** No email now: the account emails go out once the order is paid (the landing pay step). */
  options: { deferWelcome?: boolean } = {},
): Promise<{ user: Raw; signedIn: boolean }> {
  return http<{ user: Raw; signedIn: boolean }>('POST', '/api/session/register', {
    body: {
      email: input.email,
      phone: input.phone,
      password_setup: true,
      ...(options.deferWelcome ? { defer_welcome: true } : {}),
      ...(input.firstName ? { first_name: input.firstName } : {}),
      ...(input.lastName ? { last_name: input.lastName } : {}),
    },
  });
}

/** Emails a six-digit sign-in code. Same answer whether or not the address has an account. */
export async function requestLoginCode(http: Http, email: string): Promise<void> {
  await http<Raw>('POST', '/auth/login/code', { body: { email } });
}

/** Signs in with the emailed code; the session is set by the site's own server. */
export async function signInWithCode(http: Http, input: { email: string; code: string }): Promise<{ user: Raw }> {
  return http<{ user: Raw }>('POST', '/api/session/login-code', { body: { email: input.email, code: input.code } });
}

export async function signOut(http: Http, all = false): Promise<void> {
  await http<{ success: boolean }>('POST', '/api/session/logout', { body: { all } });
}

export async function refreshSession(http: Http): Promise<{ ok: boolean }> {
  return http<{ ok: boolean }>('POST', '/api/session/refresh', { body: {} });
}

export async function getSession(http: Http): Promise<{ user: T.Me } | null> {
  try {
    return { user: await getMe(http) };
  } catch (e) {
    if (isApiError(e) && e.status === 401) return null;
    throw e;
  }
}

export async function requestPasswordReset(
  http: Http,
  email: string,
  context?: 'kids',
): Promise<{ resetToken: string | null }> {
  const body = await http<Raw>('POST', '/auth/forgot-password', {
    body: { email, ...(context ? { context } : {}) },
  });
  return { resetToken: orNull(unwrapOrNull<Raw>(body)?.reset_token) };
}

export async function validateResetToken(
  _http: Http,
  _token: string,
  _email: string,
): Promise<{ valid: boolean; expiresAt: number | null; userLogin: string | null }> {
  return { valid: true, expiresAt: null, userLogin: null };
}

export async function resetPassword(
  http: Http,
  newPassword: string,
  token: string,
  email?: string,
): Promise<void> {
  await http('POST', '/auth/reset-password', {
    body: {
      token,
      email: email ?? '',
      password: newPassword,
      password_confirmation: newPassword,
    },
  });
}

export async function verifyEmail(http: Http, email: string, code: string): Promise<void> {
  await http('POST', '/auth/verify-email', { body: { email, code } });
}

export async function resendVerification(http: Http, email: string, context?: 'kids'): Promise<void> {
  await http('POST', '/auth/resend-verification', { body: { email, ...(context ? { context } : {}) } });
}

export function mapCatalogueType(v: unknown): T.CatalogueType {
  return str(v) === 'booklet' ? 'booklet' : 'course';
}

function mapLevel(v: unknown): T.CourseLevel {
  const s = str(v).toLowerCase();
  if (s === 'intermediate' || s === 'advanced' || s === 'beginner') return s;
  if (s === 'expert') return 'advanced';
  return 'all_levels';
}

function mapCategoryRef(r: Raw | null | undefined): T.CategoryRef | null {
  if (!r || typeof r !== 'object' || r.id === undefined || r.id === null) return null;
  return { id: id(r.id), slug: str(r.slug), name: str(r.name) };
}

function mapCategory(r: Raw): T.Category {
  return {
    id: id(r.id),
    slug: str(r.slug),
    name: str(r.name),
    courseCount: num(r.courses_count),
    imageUrl: mediaUrl(r.thumbnail),
    children: Array.isArray(r.children) ? r.children.map(mapCategory) : [],
  };
}

function mapInstructorRef(r: Raw | null | undefined): T.InstructorRef | null {
  if (!r || typeof r !== 'object' || r.id === undefined || r.id === null) return null;
  return {
    id: id(r.id),
    name: str(r.full_name) || str(r.name),
    headline: orNull(r.title),
    imageUrl: mediaUrl(r.image),
  };
}

function mapProgress(r: Raw | null | undefined): T.ProgressSummary | null {
  if (!r || typeof r !== 'object') return null;
  const completed = num(r.completed);
  const total = num(r.total);
  return {
    percent: Math.max(0, Math.min(100, Math.round(num(r.progress)))),
    completedLessons: completed,
    totalLessons: total,
    isCompleted: r.is_completed !== undefined ? bool(r.is_completed) : total > 0 && completed >= total,
    completedLessonIds: Array.isArray(r.completed_lesson_ids)
      ? r.completed_lesson_ids.map(id)
      : null,
  };
}

function durationSeconds(r: Raw): number {
  const direct = num(r.duration_seconds, -1);
  if (direct >= 0) return direct;
  const parts = str(r.duration).split(':').map((p) => Number(p));
  if (parts.length === 3 && parts.every((p) => Number.isFinite(p))) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return 0;
}

export function mapCourseSummary(r: Raw): T.CourseSummary {
  const pricing: Raw = r.pricing ?? {};
  const effective = price(pricing.effective_price);
  const listPrice = price(pricing.price);
  const stats: Raw = r.stats ?? {};
  const rating: Raw = r.rating ?? {};
  const instructor = mapInstructorRef(r.instructor);

  return {
    id: id(r.id),
    slug: str(r.slug),
    title: str(r.title),
    type: mapCatalogueType(r.type),
    subtitle: orNull(r.short_description),
    level: mapLevel(r.level),
    language: str(r.language, 'english'),
    status: mapCourseStatus(r.status),
    price: effective,
    compareAtPrice:
      bool(pricing.discount_flag) && listPrice.amount > effective.amount ? listPrice : null,
    isFree: bool(pricing.is_free) || effective.amount <= 0,
    isEnrollmentOpen: r.is_enrollment_open !== false,
    rating: { average: num(rating.average), count: num(rating.count) },
    durationMinutes: 0,
    enrollmentCount: num(stats.total_enrolments),
    lessonCount: num(stats.total_lessons),
    sectionCount: num(stats.total_sections),
    thumbnailUrl: mediaUrl(r.thumbnail),
    publishedAt: orNull(r.publish_date) ?? orNull(r.created_at),
    isFeatured: bool(r.is_top_course),
    category: mapCategoryRef(r.category),
    instructor,
    isEnrolled: bool(r.is_enrolled),
    isWishlisted: bool(r.is_wishlisted),
    progress: mapProgress(r.progress),
  };
}

function mapContentType(r: Raw): T.LessonContentType {
  switch (str(r.lesson_type)) {
    case 'quiz':
      return 'quiz';
    case 'video':
    case 'youtube':
    case 'vimeo':
    case 'html5':
    case 'google_drive':
      return 'video';
    case 'audio':
      return 'audio';
    case 'document':
    case 'pdf':
    case 'scorm':
      return 'document';
    case 'image':
      return 'image';
    case 'iframe':
      return 'iframe';
    default:
      return 'text';
  }
}

function mapVideoProvider(r: Raw): T.Lesson['videoProvider'] {
  switch (str(r.video_type) || str(r.lesson_type)) {
    case 'youtube':
      return 'youtube';
    case 'vimeo':
      return 'vimeo';
    case 'html5':
      return 'html5';
    default:
      return orNull(r.video_url) ? 'external' : null;
  }
}

function mapQuizMeta(r: Raw): T.QuizMeta | null {
  const q: Raw | undefined = r.quiz;
  if (!q || typeof q !== 'object') return null;
  return {
    id: id(r.id),
    title: str(r.title),
    totalMarks: num(q.total_marks, 100),
    passMark: num(q.pass_mark),
    attemptLimit: num(q.attempt_limit),
    questionCount: q.questions_count === undefined ? null : num(q.questions_count),
  };
}

function mapItemType(r: Raw): T.ItemType {
  const type = str(r.lesson_type);
  return type === 'quiz' || type === 'assignment' ? type : 'lesson';
}

function mapCurriculumItem(r: Raw): T.CurriculumItem {
  return {
    id: id(r.id),
    type: mapItemType(r),
    title: str(r.title),
    position: num(r.order),
    contentType: mapContentType(r),
    isPreview: bool(r.is_free),
    isLocked: bool(r.is_locked),
    isCompleted: bool(r.is_completed),
    durationSeconds: durationSeconds(r),
    quiz: mapQuizMeta(r),
    isRequired: true,
    isFinalAssessment: false,
  };
}

function mapCurriculumSection(r: Raw): T.CurriculumSection {
  return {
    id: id(r.id),
    title: str(r.title),
    position: num(r.order),
    items: (Array.isArray(r.lessons) ? r.lessons : []).map(mapCurriculumItem),
  };
}

function metaKeywordList(v: unknown): string[] {
  const parts = Array.isArray(v) ? v.map((x) => str(x)) : str(v).split(',');
  const out: string[] = [];
  for (const part of parts) {
    const k = part.trim();
    if (k && !out.includes(k)) out.push(k);
  }
  return out;
}

function pricingOf(r: Raw): Raw {
  return r.pricing ?? {};
}

function mapBundleSummaryRef(value: Raw): T.BundleSummary {
  const pricing = value.pricing && typeof value.pricing === 'object' ? value.pricing : {};
  const types = value.types && typeof value.types === 'object' ? value.types : {};
  return {
    id: id(value.id),
    title: str(value.title),
    slug: str(value.slug),
    thumbnailUrl: mediaUrl(value.thumbnail),
    pricing: {
      price: price(pricing.price),
      effectivePrice: price(pricing.effective_price),
      itemsValue: price(pricing.items_value),
      savings: price(pricing.savings),
      discountFlag: bool(pricing.discount_flag),
    },
    itemsCount: num(value.items_count),
    isAvailable: value.is_available !== false,
    types: { courses: num(types.courses), booklets: num(types.booklets) },
  };
}

function featureCount(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = num(v, Number.NaN);
  return Number.isNaN(n) ? null : n;
}

function featureFlag(v: unknown): boolean | null {
  return v === null || v === undefined ? null : bool(v);
}

function mapSidebarFeatures(v: unknown): T.SidebarFeatures | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const r = v as Raw;
  return {
    lectures: featureCount(r.lectures),
    quizzes: featureCount(r.quizzes),
    duration: orNull(r.duration),
    skill_level: orNull(r.skill_level),
    language: orNull(r.language),
    students: featureCount(r.students),
    certificate: featureFlag(r.certificate),
    assessments: featureFlag(r.assessments),
  };
}

function mapCourseOpenEnrolment(value: unknown): T.Course['openEnrolment'] {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Raw;
  const startDates = strList(raw.start_dates);
  return startDates.length > 0 ? { startDates, qualifications: strList(raw.qualifications) } : null;
}

export function mapCourse(r: Raw): T.Course {
  const summary = mapCourseSummary(r);
  const instructor = summary.instructor;
  const pricing = pricingOf(r);
  const registrationFormId = Number(r.registration_form_id);
  const course = {
    ...summary,
    registrationFormId: Number.isSafeInteger(registrationFormId) && registrationFormId > 0 ? registrationFormId : null,
    openEnrolment: mapCourseOpenEnrolment(r.open_enrolment),
    sidebar_features: mapSidebarFeatures(r.sidebar_features),
    description: orNull(r.description),
    outcomes: strList(r.outcomes),
    requirements: strList(r.requirements),
    faqs: (Array.isArray(r.faqs) ? r.faqs : []).map((f: Raw) => ({
      question: str(f.question ?? f.title),
      answer: str(f.answer ?? f.description),
    })),
    subCategory: mapCategoryRef(r.sub_category),
    tags: [],
    instructors: instructor ? [instructor] : [],
    previewVideoUrl: orNull(r.video_url),
    previewImageUrl: mediaUrl(r.upcoming_image_thumbnail),
    curriculum: (Array.isArray(r.curriculum) ? r.curriculum : []).map(mapCurriculumSection),
    rejectionReason: orNull(r.rejection_reason),
    bundles: Array.isArray(r.bundles) ? r.bundles.map((bundle) => mapBundleSummaryRef(bundle as Raw)) : [],

    listPrice: price(pricing.price),
    discountedPrice:
      pricing.discounted_price === null || pricing.discounted_price === undefined
        ? null
        : price(pricing.discounted_price),
    enableDripContent: bool(r.enable_drip_content),
    expiryPeriod: r.expiry_period === null || r.expiry_period === undefined
      ? null
      : num(r.expiry_period),
    publishDate: orNull(r.publish_date),

    metaTitle: orNull(r.meta_title),
    metaDescription: orNull(r.meta_description),
    metaKeywords: metaKeywordList(r.meta_keywords),
    linkedBooklets: (Array.isArray(r.linked_booklets) ? r.linked_booklets : []).map(mapCourseSummary),
  };
  rememberLessonPayloads(course, Array.isArray(r.curriculum) ? r.curriculum : []);
  return course;
}

export interface CourseListQuery extends PageQuery {
  q?: string;
  category?: string;
  excludeCategory?: T.ID;
  level?: T.CourseLevel;
  language?: string;
  isFree?: boolean;
  minRating?: number;
  authorId?: T.ID;
  featured?: boolean;
  sort?: T.CourseSortKey;
  onSale?: boolean;
  tag?: string;
}

export function courseParams(query: CourseListQuery): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {};
  if (query.q?.trim()) params.q = query.q.trim();
  if (query.category) params.category = query.category;
  if (query.excludeCategory) params.exclude_category = query.excludeCategory;
  if (query.level) params.level = query.level;
  if (query.language) params.language = query.language.toLowerCase();
  if (query.isFree === true) params.price = 'free';
  if (query.isFree === false) params.price = 'paid';
  if (typeof query.minRating === 'number' && query.minRating > 0) {
    params.rating = Math.max(0, Math.min(5, query.minRating));
  }
  if (query.authorId) params.instructor_id = String(query.authorId);
  if (query.featured) params.top_course = 1;
  if (query.sort) params.sort = query.sort;
  return params;
}

export async function getCourses(
  http: Http,
  query: CourseListQuery = {},
): Promise<T.Page<T.CourseSummary>> {
  const { page, per_page } = paging(query, 12);
  const body = await http<Raw>('GET', '/courses', {
    query: { page, per_page, ...courseParams(query) },
    next: { revalidate: 600, tags: ['courses'] },
  });
  return pageFrom(body, mapCourseSummary, page);
}

export function courseRefSegment(ref: T.ID): string {
  return encodeURIComponent(String(ref).trim());
}

export async function getCourse(http: Http, ref: string): Promise<T.Course> {
  const segment = courseRefSegment(ref);
  const body = await http<Raw>('GET', `/courses/${segment}`, {
    next: { revalidate: 3600, tags: [cacheTag('course', ref), 'courses'] },
  });
  return mapCourse(unwrap(body, `Course "${ref}"`));
}

export async function getCoursesByIds(http: Http, ids: T.ID[]): Promise<T.CourseSummary[]> {
  const wanted = [...new Set(ids.map((x) => String(x)).filter(Boolean))];
  if (wanted.length === 0) return [];
  const results = await Promise.all(
    wanted.map((courseId) => getCourse(http, courseId).catch(() => null)),
  );
  return results.filter((c): c is T.Course => c !== null);
}

export async function getCurriculum(http: Http, ref: string): Promise<T.Curriculum> {
  const course = await getCourse(http, ref);
  return {
    course: { id: course.id, slug: course.slug, title: course.title },
    sections: course.curriculum,
  };
}

export async function getCategories(
  http: Http,
  { exclude }: { exclude?: T.ID } = {},
): Promise<T.Category[]> {
  const body = await http<Raw>('GET', '/categories', {
    query: exclude ? { exclude } : undefined,
    next: { revalidate: 86_400, tags: ['course-categories'] },
  });
  return rows(body).map(mapCategory);
}

export async function getCategory(http: Http, categoryId: T.ID): Promise<T.Category> {
  const body = await http<Raw>('GET', `/categories/${encodeURIComponent(String(categoryId))}`, {
    next: { revalidate: 86_400, tags: ['course-categories'] },
  });
  return mapCategory(unwrap(body, 'Category'));
}

export async function getTags(_http: Http): Promise<T.CategoryRef[]> {
  return [];
}

export interface BrowseQuery extends PageQuery {
  q?: string;
  level?: T.CourseLevel | T.CourseLevel[];
  bucket?: 'on_sale' | 'on_free' | 'on_paid' | 'on_feature';
  categoryIds?: T.ID[];
  tagIds?: T.ID[];
}

export async function browseCourses(
  http: Http,
  query: BrowseQuery = {},
): Promise<T.Page<T.CourseSummary>> {
  const levels = Array.isArray(query.level) ? query.level : query.level ? [query.level] : [];
  return getCourses(http, {
    limit: query.limit,
    cursor: query.cursor,
    q: query.q,
    level: levels[0],
    category: query.categoryIds?.[0] ? String(query.categoryIds[0]) : undefined,
    isFree:
      query.bucket === 'on_free' ? true : query.bucket === 'on_paid' ? false : undefined,
    featured: query.bucket === 'on_feature' || undefined,
  });
}

export interface CourseSuggestion {
  id: T.ID;
  title: string;
  slug: string;
}

export async function suggestCourses(
  http: Http,
  q: string,
  query: Pick<CourseListQuery, 'excludeCategory'> = {},
): Promise<CourseSuggestion[]> {
  if (!q.trim()) return [];
  const body = await http<Raw>('GET', '/courses', { query: { q: q.trim(), per_page: 10, ...courseParams(query) } });
  return rows(body).map((r) => ({ id: id(r.id), title: str(r.title), slug: str(r.slug) }));
}

export async function getInstructor(
  http: Http,
  instructorId: T.ID,
  query: Pick<CourseListQuery, 'excludeCategory'> = {},
): Promise<T.InstructorProfile> {
  const ref = encodeURIComponent(String(instructorId));
  const cacheable: HttpOptions['next'] = { revalidate: 3600, tags: [`instructor:${ref}`] };

  const [profileBody, coursesBody] = await Promise.all([
    http<Raw>('GET', `/instructors/${ref}`, { next: cacheable }),
    http<Raw>('GET', '/courses', {
      query: { instructor_id: String(instructorId), per_page: 24, ...courseParams(query) },
      next: cacheable,
    }),
  ]);

  const r = unwrap(profileBody, `Instructor "${instructorId}"`);
  return {
    id: id(r.id),
    name: str(r.full_name),
    headline: orNull(r.title),
    bio: orNull(r.biography),
    skills: orNull(r.skills),
    socialLinks: record(r.social_links, (v) => str(v)),
    imageUrl: mediaUrl(r.image),
    courseCount: num(r.total_courses),
    courses: rows(coursesBody).map(mapCourseSummary),
  };
}

export async function getInstructors(
  _http: Http,
  _query: PageQuery = {},
): Promise<T.Page<T.InstructorProfile>> {
  return emptyPage();
}

function mapReview(r: Raw): T.Review {
  const user: Raw = r.user ?? {};
  return {
    id: id(r.id),
    rating: num(r.rating),
    title: orNull(r.title),
    body: orNull(r.review) ?? orNull(r.body),
    status: bool(r.is_approved) ? 'approved' : 'pending',
    createdAt: str(r.created_at),
    author: user.full_name
      ? { name: str(user.full_name), imageUrl: mediaUrl(user.image) }
      : null,
    authorId: user.id === undefined || user.id === null ? null : id(user.id),
  };
}

function boolOrNull(v: unknown): boolean | null {
  if (v === undefined || v === null) return null;
  if (v === false || v === 0 || v === '0') return false;
  return bool(v);
}

export async function getCourseReviews(
  http: Http,
  courseRef: T.ID,
  query: PageQuery = {},
): Promise<T.CourseReviewsPage> {
  const { page, per_page } = paging(query, 10);
  const body = await http<Raw>('GET', `/courses/${courseRefSegment(courseRef)}/reviews`, {
    query: { page, per_page },
  });
  const envelope: Raw = (body as Raw) ?? {};
  const raw: Raw = envelope.summary ?? {};
  const viewer: Raw = envelope.viewer ?? envelope.current_user ?? envelope.meta ?? {};

  const canReview =
    boolOrNull(envelope.can_review) ??
    boolOrNull(viewer.can_review) ??
    boolOrNull(envelope.can_rate) ??
    boolOrNull(viewer.can_rate);

  const mine: unknown =
    envelope.my_review ?? envelope.user_review ?? viewer.my_review ?? viewer.review ?? null;

  return {
    ...pageFrom(body, mapReview, page),
    summary: {
      average: num(raw.average),
      total: num(raw.total),
      histogram: record(raw.histogram, (v) => num(v)),
    },
    canReview,
    myReview: mine && typeof mine === 'object' ? mapReview(mine as Raw) : null,
    cannotReviewReason:
      orNull(envelope.cannot_review_reason) ?? orNull(viewer.cannot_review_reason),
  };
}

export async function createReview(
  http: Http,
  courseRef: T.ID,
  input: T.CreateReviewInput,
): Promise<T.Review> {
  const body = await http<Raw>('POST', `/courses/${courseRefSegment(courseRef)}/rating`, {
    body: { rating: input.rating, review: input.body ?? null },
  });
  return mapReview(unwrap(body, 'Review'));
}

export async function deleteReview(http: Http, courseRef: T.ID): Promise<void> {
  await http('DELETE', `/courses/${courseRefSegment(courseRef)}/rating`);
}

export async function getMyReviews(_http: Http, _query: PageQuery = {}): Promise<T.Page<T.Review>> {
  return emptyPage();
}

export async function updateReview(
  http: Http,
  courseRef: T.ID,
  input: Partial<T.CreateReviewInput>,
): Promise<T.Review> {
  return createReview(http, courseRef, { rating: input.rating ?? 5, body: input.body });
}

export async function enrollFree(http: Http, courseRef: T.ID): Promise<void> {
  try {
    await http('POST', `/courses/${courseRefSegment(courseRef)}/enrol`);
  } catch (e) {
    if (isApiError(e) && e.status === 409) return;
    throw e;
  }
}

export const enrollInCourse = enrollFree;

function mapEnrollment(r: Raw): T.Enrollment {
  const course = mapCourseSummary(r);
  const progress = course.progress;
  const expiresAt = orNull(r.expiry_date);
  return {
    id: course.id,
    courseId: course.id,
    status: enrolmentStatus(expiresAt, progress?.isCompleted ?? false),
    progressPercent: progress?.percent ?? 0,
    completedLessons: progress?.completedLessons ?? 0,
    totalLessons: progress?.totalLessons ?? course.lessonCount,
    enrolledAt: str(r.enrolled_at) || str(r.created_at),
    completedAt: null,
    lastItemId: null,
    expiresAt,
    course,
  };
}

export type MyCoursesStatus = 'in_progress' | 'completed' | 'not_started';

export async function getMyCoursesPage(
  http: Http,
  query: PageQuery & { status?: MyCoursesStatus; q?: string } = {},
): Promise<T.Page<T.Enrollment>> {
  const { page, per_page } = paging(query, 24);
  const body = await http<Raw>('GET', '/my-courses', {
    query: { page, per_page, status: query.status, q: query.q },
  });
  return pageFrom(body, mapEnrollment, page);
}

export async function getMyCourses(http: Http, status?: MyCoursesStatus): Promise<T.Enrollment[]> {
  const result = await getMyCoursesPage(http, { limit: 100, status });
  return result.data;
}

export interface CourseProgress {
  courseId: T.ID;
  lessons: Map<string, T.ItemProgress>;
  totalLessons: number;
  completedLessons: number;
  percentComplete: number;
  courseCompleted: boolean;
  resume: { lessonId: T.ID; positionSec: number } | null;
}

function progressFromCourse(course: T.Course): CourseProgress {
  const lessons = new Map<string, T.ItemProgress>();
  let resume: CourseProgress['resume'] = null;

  for (const section of course.curriculum) {
    for (const item of section.items) {
      lessons.set(item.id, {
        itemId: item.id,
        status: item.isCompleted ? 'completed' : 'not_started',
        completedAt: null,
      });
      if (!resume && !item.isCompleted && !item.isLocked) {
        resume = { lessonId: item.id, positionSec: 0 };
      }
    }
  }

  const summary = course.progress;
  return {
    courseId: course.id,
    lessons,
    totalLessons: summary?.totalLessons ?? lessons.size,
    completedLessons: summary?.completedLessons ?? 0,
    percentComplete: summary?.percent ?? 0,
    courseCompleted: summary?.isCompleted ?? false,
    resume,
  };
}

export async function getCourseProgress(http: Http, courseRef: T.ID): Promise<CourseProgress> {
  return progressFromCourse(await getCourse(http, String(courseRef)));
}

export async function getCoursePlayer(http: Http, courseRef: T.ID): Promise<T.CoursePlayer> {
  const course = await getCourse(http, String(courseRef));
  const progress = progressFromCourse(course);

  const sections: T.PlayerSection[] = course.curriculum.map((section) => ({
    id: section.id,
    title: section.title,
    position: section.position,
    items: section.items.map((item) => ({
      id: item.id,
      type: item.type,
      title: item.title,
      position: item.position,
      contentType: item.contentType,
      isPreview: item.isPreview,
      available: !item.isLocked,
      progress: progress.lessons.get(item.id) ?? null,
      durationSeconds: item.durationSeconds,
      quiz: item.quiz,
      dripOffsetDays: null,
      dripAfterItemId: null,
      isRequired: true,
      isFinalAssessment: false,
    })),
  }));

  const enrollment: T.Enrollment = {
    id: course.id,
    courseId: course.id,
    status: progress.courseCompleted ? 'completed' : course.isEnrolled ? 'active' : 'revoked',
    progressPercent: Math.round(progress.percentComplete),
    completedLessons: progress.completedLessons,
    totalLessons: progress.totalLessons,
    enrolledAt: '',
    completedAt: null,
    lastItemId: progress.resume?.lessonId ?? null,
    expiresAt: null,
    course,
  };

  return { enrollment, sections };
}

export async function getPlayableItem(
  http: Http,
  courseRef: T.ID,
  itemId: T.ID,
): Promise<T.PlayableItem> {
  const course = await getCourse(http, String(courseRef));
  const wanted = String(itemId);

  for (const section of course.curriculum) {
    const raw = section.items.find((item) => item.id === wanted);
    if (!raw) continue;
    return {
      id: raw.id,
      type: raw.type,
      title: raw.title,
      sectionId: section.id,
      lesson: raw.type === 'lesson' ? lessonFrom(course, section.id, raw) : null,
      quiz: raw.quiz,
    };
  }
  throw apiError('NOT_FOUND', 404, `Lesson "${itemId}" not found in course "${courseRef}"`);
}

function lessonFrom(course: T.Course, sectionId: T.ID, item: T.CurriculumItem): T.Lesson {
  const raw = lessonPayload(course, item.id);
  return {
    id: item.id,
    title: item.title,
    courseId: course.id,
    sectionId,
    contentType: item.contentType,
    body: orNull(raw.summary),
    caption: orNull(raw.caption),
    videoProvider: mapVideoProvider(raw),
    videoUrl: mediaUrl(raw.video_url),
    audioUrl: mediaUrl(raw.audio_url),
    attachmentUrl: mediaUrl(raw.attachment),
    durationSeconds: item.durationSeconds,
    durationMinutes: item.durationSeconds ? Math.round(item.durationSeconds / 60) : null,
    isPreview: item.isPreview,
    isLocked: item.isLocked,
    isCompleted: item.isCompleted,
    resources: (Array.isArray(raw.resources) ? raw.resources : []).map((f: Raw) => ({
      id: id(f.id),
      title: orNull(f.title),
      fileName: str(f.file_name),
      url: mediaUrl(f.url),
    })),
  };
}

export async function getItemVideo(_http: Http, _itemId: T.ID): Promise<T.VideoEmbed> {
  throw unsupportedError('getItemVideo — read the lesson from the course payload');
}

export interface ProgressResult {
  lessonId: T.ID;
  courseId: T.ID | null;
  completed: boolean;
  course: T.ProgressSummary | null;
  positionSec: number;
  durationSec: number;
  watchedSec: number;
  percentWatched: number;
}

function mapProgressResult(data: Raw): ProgressResult {
  const course = mapProgress(data.course_progress);
  const durationSec = num(data.lesson_duration_seconds);
  const watchedSec = num(data.watched_seconds);
  return {
    lessonId: id(data.lesson_id),
    courseId: data.course_id === undefined ? null : id(data.course_id),
    completed: bool(data.is_completed),
    course,
    positionSec: num(data.current_duration),
    durationSec,
    watchedSec,
    percentWatched:
      durationSec > 0 ? Math.max(0, Math.min(100, Math.round((watchedSec / durationSec) * 100))) : 0,
  };
}

export async function getLessonProgress(http: Http, lessonId: T.ID): Promise<ProgressResult> {
  const body = await http<Raw>(
    'GET',
    `/lessons/${encodeURIComponent(String(lessonId))}/progress`,
  );
  return mapProgressResult(unwrap(body, 'Lesson progress'));
}

export async function reportProgress(
  http: Http,
  lessonId: T.ID,
  positionSec: number,
  _durationSec?: number,
): Promise<ProgressResult> {
  const body = await http<Raw>(
    'POST',
    `/lessons/${encodeURIComponent(String(lessonId))}/progress`,
    { body: { current_duration: Math.max(0, Math.round(positionSec)) } },
  );
  return mapProgressResult(unwrap(body, 'Lesson progress'));
}

export async function completeItem(
  http: Http,
  itemId: T.ID,
  isCompleted?: boolean,
): Promise<ProgressResult> {
  const body = await http<Raw>(
    'POST',
    `/lessons/${encodeURIComponent(String(itemId))}/progress`,
    { body: isCompleted === undefined ? {} : { is_completed: isCompleted } },
  );
  return mapProgressResult(unwrap(body, 'Lesson progress'));
}

export async function finishCourse(_http: Http, _courseId: T.ID): Promise<void> {
  throw unsupportedError('finishCourse — completion is derived from lesson progress');
}

export async function retakeCourse(_http: Http, _courseId: T.ID): Promise<void> {
  throw unsupportedError('retakeCourse — no reset endpoint exists');
}

export async function getWishlist(http: Http): Promise<T.CourseSummary[]> {
  return (await getWishlistPage(http, { limit: 100 })).data;
}

export async function getWishlistPage(
  http: Http,
  query: PageQuery = {},
): Promise<T.Page<T.CourseSummary>> {
  const { page, per_page } = paging(query, 24);
  const body = await http<Raw>('GET', '/wishlist', { query: { page, per_page } });
  return pageFrom(body, mapCourseSummary, page);
}

export async function setWishlisted(
  http: Http,
  courseRef: T.ID,
  wishlisted: boolean,
): Promise<boolean> {
  const body = await http<Raw>(
    wishlisted ? 'POST' : 'DELETE',
    `/wishlist/${courseRefSegment(courseRef)}`,
  );
  const data = unwrapOrNull<Raw>(body);
  if (Array.isArray(data)) return data.map((x) => id(x)).includes(id(courseRef));
  if (data && typeof data === 'object' && data.wishlisted !== undefined) return bool(data.wishlisted);
  return wishlisted;
}

function mapQuestionType(v: unknown): T.QuestionType {
  const s = str(v);
  if (s === 'multiple_choice' || s === 'fill_in_the_blank' || s === 'plain_text') return s;
  return 'single_choice';
}

function mapQuestion(r: Raw): T.QuizQuestion {
  return {
    id: id(r.id),
    type: mapQuestionType(r.type),
    prompt: str(r.title),
    position: num(r.order),
    options: strList(r.options),
    numberOfOptions: num(r.number_of_options, strList(r.options).length),
  };
}

export async function getQuiz(http: Http, lessonId: T.ID): Promise<T.Quiz> {
  const body = await http<Raw>('GET', `/lessons/${encodeURIComponent(String(lessonId))}/quiz`);
  const data = unwrap(body, 'Quiz');

  const questions: Raw[] = Array.isArray(data.questions) ? data.questions : [];

  return {
    id: id(data.lesson_id ?? lessonId),
    courseId: id(data.course_id),
    title: str(data.title),
    totalMarks: num(data.total_marks, 100),
    passMark: num(data.pass_mark),
    attemptLimit: num(data.attempt_limit),
    questionCount: data.total_questions === undefined ? questions.length : num(data.total_questions),
    durationSeconds: durationSeconds(data),
    attemptsUsed: num(data.attempts_used),
    canAttempt: data.can_attempt === undefined ? true : bool(data.can_attempt),
    attemptInProgress: mapQuizProgress(data.attempt_in_progress),
    questions: questions.map(mapQuestion),
  };
}

function mapQuizProgress(raw: unknown): T.QuizProgress | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;

  const progress = raw as Raw;
  return {
    answers: mapSavedAnswers(progress.answers),
    expiresAt: orNull(progress.expires_at),
    secondsRemaining: numOrNull(progress.seconds_remaining),
  };
}

function mapSavedAnswers(raw: unknown): T.SavedAnswer[] {
  const answers: T.SavedAnswer[] = [];

  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [questionId, answer] of Object.entries(raw as Record<string, unknown>)) {
      answers.push({
        questionId: String(questionId),
        answer: Array.isArray(answer) ? answer.map(String) : String(answer ?? ''),
      });
    }
  }
  return answers;
}

function mapQuizResult(r: Raw): T.QuizResult {
  const answers = mapSavedAnswers(r.user_answers);

  return {
    id: id(r.id),
    quizId: id(r.quiz_id),
    quizTitle: orNull(r.quiz_title),
    score: num(r.total_obtained_marks),
    totalQuestions: num(r.total_questions),
    correctCount: num(r.correct_count),
    percentage: num(r.percentage),
    passed: bool(r.passed),
    isSubmitted: r.is_submitted === undefined ? true : bool(r.is_submitted),
    correctQuestionIds: Array.isArray(r.correct_question_ids)
      ? r.correct_question_ids.map(id)
      : [],
    answers,
    submittedAt: orNull(r.submitted_at),
  };
}

export async function submitQuiz(
  http: Http,
  lessonId: T.ID,
  answers: T.SavedAnswer[],
  final = true,
): Promise<T.QuizResult> {
  const payload: Record<string, string | string[]> = {};
  for (const { questionId, answer } of answers) payload[String(questionId)] = answer;

  const body = await http<Raw>(
    'POST',
    `/lessons/${encodeURIComponent(String(lessonId))}/quiz/submit`,
    { body: final ? { answers: payload } : { answers: payload, final: false } },
  );
  return mapQuizResult(unwrap(body, 'Quiz result'));
}

export async function saveQuizProgress(
  http: Http,
  lessonId: T.ID,
  answers: T.SavedAnswer[],
): Promise<T.QuizResult> {
  return submitQuiz(http, lessonId, answers, false);
}

export async function getQuizResults(http: Http, lessonId: T.ID): Promise<T.QuizResult[]> {
  const body = await http<Raw>(
    'GET',
    `/lessons/${encodeURIComponent(String(lessonId))}/quiz/results`,
  );
  return rows(body).map(mapQuizResult);
}

export async function getMyQuizResults(
  http: Http,
  query: PageQuery = {},
): Promise<T.Page<T.QuizResult>> {
  const { page, per_page } = paging(query, 25);
  const body = await http<Raw>('GET', '/my-quiz-results', { query: { page, per_page } });
  return pageFrom(body, mapQuizResult, page);
}

export async function startAttempt(
  _http: Http,
  _quizId: T.ID,
  _enrollmentId?: T.ID,
): Promise<T.QuizAttempt> {
  throw unsupportedError('startAttempt — quizzes are graded in one call; use getQuiz + submitQuiz');
}

export async function submitAttempt(_http: Http, _attemptId: T.ID): Promise<T.QuizAttempt> {
  throw unsupportedError('submitAttempt — use submitQuiz');
}

export async function getAttempt(_http: Http, _attemptId: T.ID): Promise<T.QuizAttempt> {
  throw unsupportedError('getAttempt — no server-side attempt state exists');
}

export async function saveAnswers(
  _http: Http,
  _attemptId: T.ID,
  _answers: T.SavedAnswer[],
): Promise<{ saved: number }> {
  throw unsupportedError('saveAnswers — there is no mid-attempt autosave');
}

export async function getAttemptResult(_http: Http, _attemptId: T.ID): Promise<T.AttemptResult> {
  throw unsupportedError('getAttemptResult — use getQuizResults');
}

export async function getHint(): Promise<string | null> {
  return null;
}

function mapLessonAssignment(r: Raw): T.LessonAssignment {
  const mode = str(r.submission_mode);
  return {
    lessonId: id(r.lesson_id),
    instructions: orNull(r.instructions),
    maxPoints: num(r.max_points),
    passPoints: num(r.pass_points),
    dueAt: orNull(r.due_at),
    latePolicy: str(r.late_policy) === 'deny' ? 'deny' : 'allow',
    lateUntil: orNull(r.late_until),
    maxAttempts: num(r.max_attempts),
    submissionMode: mode === 'text' || mode === 'file' ? mode : 'both',
    allowedExtensions: strList(r.allowed_extensions).map((ext) => ext.toLowerCase()),
    maxFiles: num(r.max_files, 1),
    maxFileKb: num(r.max_file_kb),
    completionRule: str(r.completion_rule) === 'on_submit' ? 'on_submit' : 'on_pass',
  };
}

const SUBMISSION_STATUSES: readonly T.AssignmentSubmissionStatus[] = [
  'submitted',
  'under_review',
  'graded',
  'returned',
];

const BLOCKED_REASONS: readonly T.AssignmentBlockedReason[] = [
  'pending_review',
  'passed',
  'attempts_exhausted',
  'closed',
];

function numOrNull(v: unknown): number | null {
  return v === null || v === undefined || v === '' ? null : num(v);
}

function mapAssignmentSubmission(r: Raw): T.AssignmentSubmission {
  const grader: Raw | null = r.grader && typeof r.grader === 'object' ? r.grader : null;
  return {
    id: id(r.id),
    lessonId: id(r.lesson_id),
    courseId: id(r.course_id),
    attemptNo: num(r.attempt_no, 1),
    status: SUBMISSION_STATUSES.find((status) => status === r.status) ?? 'submitted',
    isLate: bool(r.is_late),
    grade: numOrNull(r.grade),
    passed: boolOrNull(r.passed),
    submittedAt: orNull(r.submitted_at),
    gradedAt: orNull(r.graded_at),
    body: orNull(r.body),
    feedback: orNull(r.feedback),
    graderName: grader ? orNull(grader.full_name) : null,
    files: (Array.isArray(r.files) ? r.files : []).map((f: Raw) => ({
      id: id(f.id),
      originalName: str(f.original_name),
      size: num(f.size),
      mime: str(f.mime),
    })),
  };
}

function assignmentPath(lessonId: T.ID): string {
  return `/lessons/${encodeURIComponent(String(lessonId))}/assignment`;
}

export async function getLessonAssignment(http: Http, lessonId: T.ID): Promise<T.AssignmentView> {
  const data = unwrap(await http<Raw>('GET', assignmentPath(lessonId)), 'Assignment');
  return {
    assignment: mapLessonAssignment(data.assignment ?? {}),
    attemptsUsed: num(data.attempts_used),
    attemptsLeft: numOrNull(data.attempts_left),
    canSubmit: bool(data.can_submit),
    blockedReason: BLOCKED_REASONS.find((reason) => reason === data.blocked_reason) ?? null,
    isLateNow: bool(data.is_late_now),
    latest: data.latest && typeof data.latest === 'object' ? mapAssignmentSubmission(data.latest) : null,
  };
}

export async function getAssignmentSubmissions(
  http: Http,
  lessonId: T.ID,
): Promise<T.AssignmentSubmission[]> {
  const body = await http<Raw>('GET', `${assignmentPath(lessonId)}/submissions`);
  return rows(body).map(mapAssignmentSubmission);
}

export async function createSubmission(
  http: Http,
  lessonId: T.ID,
  input: T.AssignmentSubmissionInput,
): Promise<T.AssignmentSubmission> {
  const form = new FormData();
  if (input.body?.trim()) form.append('body', input.body);
  for (const file of input.files ?? []) form.append('files[]', file, file.name);

  const response = await http<Raw>('POST', `${assignmentPath(lessonId)}/submissions`, {
    rawBody: form,
  });
  return mapAssignmentSubmission(unwrap(response, 'Submission'));
}

export function submissionFileHref(submissionId: T.ID, fileId: T.ID): string {
  return `/api/bff/assignment-submissions/${encodeURIComponent(String(submissionId))}/files/${encodeURIComponent(String(fileId))}`;
}

function certificateImage(r: Raw, data: Raw = {}): string | null {
  return mediaUrl(
    r.render_url ??
      r.certificate_image ??
      r.certificate_image_url ??
      r.image ??
      r.image_url ??
      r.png_url ??
      r.legacy_image_url ??
      data.render_url ??
      data.image_url ??
      data.certificate_image,
  );
}

const KNOWN_FORMATS: readonly T.CertificateFormat[] = ['png', 'pdf', 'svg'];

function certificateFormats(r: Raw, data: Raw = {}): T.CertificateFormat[] | null {
  const raw = r.formats ?? r.available_formats ?? r.supported_formats ?? data.formats;
  if (!Array.isArray(raw)) return null;
  const parsed = raw
    .map((v) => str(v).toLowerCase())
    .filter((v): v is T.CertificateFormat =>
      (KNOWN_FORMATS as readonly string[]).includes(v),
    );
  return parsed.length > 0 ? Array.from(new Set(parsed)) : null;
}

function mapCertificate(r: Raw): T.Certificate {
  const code = str(r.shareable_code);
  const data: Raw = r.data ?? {};
  const course: Raw = r.course ?? {};
  const user: Raw = r.user ?? {};
  return {
    id: id(r.id) || code,
    shareableCode: code,
    status: r.is_revoked === true ? 'revoked' : 'issued',
    courseId: id(r.course_id),
    courseTitle: str(course.title) || str(data.course_title),
    studentName: str(user.full_name) || str(data.student_name),
    issuedAt: str(r.issued_at),
    imageUrl: certificateImage(r, data),
    formats: certificateFormats(r, data),
    verifyUrl: str(r.verify_url),
    downloadUrl: str(r.download_url),
    certKey: code,
    serialNumber: code,
    expiresAt: null,
    grade: null,
  };
}

export async function getMyCertificates(http: Http): Promise<T.Certificate[]> {
  return rows(await http<Raw>('GET', '/my-certificates')).map(mapCertificate);
}

export async function getCourseCertificate(
  http: Http,
  courseRef: T.ID,
): Promise<T.CertificateEligibility> {
  try {
    const body = await http<Raw>('GET', `/courses/${courseRefSegment(courseRef)}/certificate`);
    return {
      eligible: true,
      certificate: mapCertificate(unwrap(body, 'Certificate')),
      reason: null,
      progressPercent: null,
      requiresName: false,
    };
  } catch (e) {
    if (isApiError(e) && (e.status === 422 || e.status === 403)) {
      return {
        eligible: false,
        certificate: null,
        reason: e.message || null,
        progressPercent: null,
        requiresName: e.code === 'NAME_REQUIRED',
      };
    }
    throw e;
  }
}

export async function downloadCertificate(http: Http, courseRef: T.ID): Promise<Blob> {
  return http<Blob>('GET', `/courses/${courseRefSegment(courseRef)}/certificate/download`, {
    responseType: 'blob',
  });
}

export async function verifyCertificate(
  http: Http,
  code: string,
): Promise<T.CertificateVerification> {
  const body = await http<Raw>('GET', `/certificates/verify/${encodeURIComponent(code)}`, {
    next: { revalidate: 300, tags: [`certificate:${code}`] },
  });
  const data = unwrap(body, 'Verification');
  const image = certificateImage(data);
  const legacyImage = mediaUrl(data.image_url ?? data.legacy_image_url);

  return {
    valid: bool(data.valid),
    status: bool(data.valid) ? 'issued' : 'revoked',
    serialNumber: str(data.shareable_code) || code,
    learnerName: str(data.student_name),
    courseTitle: str(data.course_title),
    issuedAt: str(data.issued_at),
    imageUrl: image,
    formats: certificateFormats(data),
    isLegacy: bool(data.is_legacy) || bool(data.is_imported) || legacyImage !== null,
  };
}

export async function renderCertificate(): Promise<never> {
  throw unsupportedError('renderCertificate — the PDF is generated server-side');
}

export async function getCertificate(http: Http, code: string): Promise<T.Certificate> {
  const found = (await getMyCertificates(http)).find((c) => c.shareableCode === code);
  if (!found) throw apiError('NOT_FOUND', 404, `Certificate "${code}" not found`);
  return found;
}

function mapNotification(r: Raw): T.Notification {
  const isRead = bool(r.is_read);
  return {
    id: id(r.id),
    type: str(r.type),
    title: str(r.title),
    body: orNull(r.description),
    data: record(r.data, (v) => v),
    isRead,
    readAt: isRead ? str(r.created_at) : null,
    createdAt: str(r.created_at),
  };
}

export async function getNotifications(
  http: Http,
  query: PageQuery & { unreadOnly?: boolean } = {},
): Promise<T.Page<T.Notification> & { unreadCount: number }> {
  const { page, per_page } = paging(query, 20);
  const body = await http<Raw>('GET', '/notifications', {
    query: { page, per_page, unread: query.unreadOnly ? 1 : undefined },
  });
  return {
    ...pageFrom(body, mapNotification, page),
    unreadCount: num((body as Raw)?.unread_count),
  };
}

export async function getUnreadNotificationCount(http: Http): Promise<number> {
  const body = await http<Raw>('GET', '/notifications/unread-count');
  return num(unwrapOrNull<Raw>(body)?.unread_count);
}

export async function markNotificationRead(http: Http, notificationId: T.ID): Promise<void> {
  await http('POST', `/notifications/${encodeURIComponent(String(notificationId))}/read`);
}

export async function markAllNotificationsRead(http: Http): Promise<void> {
  await http('POST', '/notifications/read-all');
}

export async function deleteNotification(http: Http, notificationId: T.ID): Promise<void> {
  await http('DELETE', `/notifications/${encodeURIComponent(String(notificationId))}`);
}

export async function getNotificationSettings(http: Http): Promise<T.NotificationSettings> {
  return record(unwrapOrNull<Raw>(await http<Raw>('GET', '/notifications/settings')), bool);
}

export async function updateNotificationSettings(
  http: Http,
  changes: Partial<T.NotificationSettings>,
): Promise<T.NotificationSettings> {
  const body = await http<Raw>('PUT', '/notifications/settings', { body: changes });
  return record(unwrapOrNull<Raw>(body), bool);
}

export async function registerPushToken(http: Http, token: string): Promise<void> {
  await http('POST', '/notifications/push-tokens', { body: { token } });
}

export async function unregisterPushToken(http: Http, token: string): Promise<void> {
  await http('DELETE', '/notifications/push-tokens', { body: { token } });
}

export async function getNotificationPreferences(http: Http): Promise<T.NotificationPreference[]> {
  const settings = await getNotificationSettings(http);
  return Object.entries(settings).map(([type, enabled]) => ({ type, channel: 'in_app', enabled }));
}

export async function updateNotificationPreferences(
  http: Http,
  preferences: T.NotificationPreference[],
): Promise<T.NotificationPreference[]> {
  const changes: Record<string, boolean> = {};
  for (const p of preferences) changes[p.type] = p.enabled;
  const settings = await updateNotificationSettings(http, changes);
  return Object.entries(settings).map(([type, enabled]) => ({ type, channel: 'in_app', enabled }));
}

export async function uploadFile(
  http: Http,
  file: File | Blob,
  kind: T.UploadKind,
  fileName?: string,
): Promise<T.UploadResult> {
  const form = new FormData();
  form.append('type', kind);
  form.append('file', file, fileName ?? (file instanceof File ? file.name : 'upload'));

  const body = await http<Raw>('POST', '/uploads', { rawBody: form });
  const data = unwrap(body, 'Upload');
  return {
    path: str(data.path),
    url: mediaUrl(data.url ?? data.path) ?? '',
    name: str(data.name),
    size: num(data.size),
    mime: str(data.mime ?? data.mime_type),
  };
}

export async function deleteUpload(http: Http, path: string): Promise<void> {
  await http('DELETE', '/uploads', { body: { path } });
}

function mapOrder(r: Raw): T.Order {
  const base = r.base && typeof r.base === 'object' && !Array.isArray(r.base) ? r.base : {};
  const charged =
    r.charged && typeof r.charged === 'object' && !Array.isArray(r.charged) ? r.charged : {};
  const chargedCurrency = str(charged.currency) || str(r.currency) || catalogCurrency();
  const baseCurrency = str(base.currency) || null;
  const total: Money =
    charged.total_minor == null
      ? price(r.total, chargedCurrency)
      : { amount: Math.round(num(charged.total_minor)), currency: chargedCurrency };
  const baseTotal: Money | null =
    baseCurrency && base.total_minor != null
      ? { amount: Math.round(num(base.total_minor)), currency: baseCurrency }
      : null;

  return {
    id: id(r.id),
    status: orderStatus(r.status),
    isPaid: bool(r.is_paid),
    total,
    totalFormatted: str(charged.total_formatted) || formatMoney(total),
    baseTotal,
    baseTotalFormatted:
      str(base.total_formatted) || (baseTotal === null ? null : formatMoney(baseTotal)),
    isConverted:
      baseCurrency !== null && baseCurrency.toUpperCase() !== chargedCurrency.toUpperCase(),
    subtotal: price(r.subtotal, baseCurrency ?? chargedCurrency),
    paymentMethodTitle: orNull(r.payment_method_title) ?? orNull(r.payment_method),
    orderKey: orNull(r.order_key),
    createdAt: str(r.placed_at),
    canResumePayment: bool(r.can_resume_payment),
    canCancelOrder: bool(r.can_cancel_order),
    items: (Array.isArray(r.items) ? r.items : []).map((i: Raw) => {
      const itemBase =
        i.base && typeof i.base === 'object' && !Array.isArray(i.base) ? i.base : {};
      const itemCurrency =
        str(itemBase.currency) || str(i.base_currency) || baseCurrency || chargedCurrency;
      const itemMinor = itemBase.price_minor ?? i.base_price_minor;
      const itemPrice: Money =
        itemMinor == null
          ? price(i.price, itemCurrency)
          : { amount: Math.round(num(itemMinor)), currency: itemCurrency };

      const course: Raw | null = i.course && typeof i.course === 'object' ? i.course : null;

      return {
        courseId: id(i.course_id),
        bootcampId: i.bootcamp_id == null ? null : id(i.bootcamp_id),
        bootcampRegistration: i.bootcamp_registration ? { id: id((i.bootcamp_registration as Raw).id), status: str((i.bootcamp_registration as Raw).status), pendingReason: orNull((i.bootcamp_registration as Raw).pending_reason) } : null,
        snapshot: i.snapshot && typeof i.snapshot === 'object' ? { startDate: orNull((i.snapshot as Raw).start_date), endDate: orNull((i.snapshot as Raw).end_date), startTime: orNull((i.snapshot as Raw).start_time), endTime: orNull((i.snapshot as Raw).end_time), locations: Array.isArray((i.snapshot as Raw).locations) ? ((i.snapshot as Raw).locations as unknown[]).map(String) : [] } : null,
        bundle: i.bundle && typeof i.bundle === 'object' ? { id: id((i.bundle as Raw).id), title: str((i.bundle as Raw).title), slug: orNull((i.bundle as Raw).slug) } : null,
        courseType: course ? mapCatalogueType(course.type) : null,
        slug: course ? orNull(course.slug) : null,
        title: str(i.title),
        price: itemPrice,
        priceFormatted:
          str(itemBase.price_formatted) || str(i.base_price_formatted) || formatMoney(itemPrice),
        quantity: num(i.quantity, 1),
      };
    }),
  };
}

export async function getMyOrders(
  http: Http,
  query: PageQuery & { status?: string } = {},
): Promise<T.Page<T.Order>> {
  const { page, per_page } = paging(query, 25);
  const body = await http<Raw>('GET', '/my/orders', {
    query: { page, per_page, status: query.status },
  });
  return pageFrom(body, mapOrder, page);
}

export async function getOrder(http: Http, orderId: T.ID): Promise<T.Order> {
  const body = await http<Raw>('GET', `/my/orders/${encodeURIComponent(String(orderId))}`);
  return mapOrder(unwrap(body, 'Order'));
}

export async function checkout(
  _http: Http,
  _input: T.CheckoutInput,
  _idempotencyKey?: string,
): Promise<T.CheckoutResult> {
  throw unsupportedError('checkout — this API has no cart and no payment gateway');
}

export async function cancelOrder(http: Http, orderId: T.ID): Promise<T.Order> {
  const body = await http<Raw>(
    'POST',
    `/my/orders/${encodeURIComponent(String(orderId))}/cancel`,
  );
  return mapOrder(unwrap(body, 'Order'));
}

export async function validateCoupon(
  _http: Http,
  code: string,
  _courseIds: T.ID[],
): Promise<T.CouponValidation> {
  return { valid: false, code, discount: null, reason: 'أكواد الخصم غير مدعومة حالياً.' };
}

export async function getGateways(_http: Http): Promise<T.GatewayList> {
  return { currency: catalogCurrency(), currencySymbol: '', gateways: [] };
}

export async function getQuote(
  http: Http,
  courseIds: T.ID[],
  couponCode?: string,
): Promise<T.CheckoutQuote> {
  const wanted = [...new Set(courseIds.map((x) => String(x)).filter(Boolean))];
  const courses = await getCoursesByIds(http, wanted);
  const byId = new Map(courses.map((c) => [c.id, c]));

  const warnings: T.CheckoutQuote['warnings'] = [];
  const items: T.QuoteLine[] = [];
  const currency = courses[0]?.price.currency ?? catalogCurrency();

  for (const courseId of wanted) {
    const course = byId.get(courseId);
    if (!course) {
      warnings.push({
        courseId,
        code: 'COURSE_UNAVAILABLE',
        message: 'لم تعد هذه الدورة متاحة وتمت إزالتها من السلة.',
      });
      continue;
    }
    if (course.isEnrolled) {
      warnings.push({
        courseId,
        code: 'ALREADY_ENROLLED',
        message: 'أنت مسجّل بالفعل في هذه الدورة.',
      });
      continue;
    }
    items.push({
      courseId,
      title: course.title,
      slug: course.slug,
      thumbnailUrl: course.thumbnailUrl,
      quantity: 1,
      regularPrice: course.compareAtPrice ?? course.price,
      unitPrice: course.price,
      lineTotal: course.price,
      isFree: course.isFree,
      alreadyOwned: false,
    });
  }

  const subtotal = {
    amount: items.reduce((sum, line) => sum + line.lineTotal.amount, 0),
    currency,
  };

  return {
    currency,
    currencySymbol: '',
    items,
    subtotal,
    discount: { amount: 0, currency },
    total: subtotal,
    coupon: couponCode
      ? {
          code: couponCode,
          valid: false,
          discountType: null,
          amount: 0,
          message: 'أكواد الخصم غير مدعومة حالياً.',
        }
      : null,
    warnings,
  };
}

export async function getCheckoutStatus(
  http: Http,
  orderId: T.ID,
  _orderKey?: string,
): Promise<T.CheckoutStatus> {
  const order = await getOrder(http, orderId);
  return {
    orderId: order.id,
    status: order.status,
    paid: order.isPaid,
    enrolled: order.isPaid,
    total: order.total,
    paymentMethodTitle: order.paymentMethodTitle,
    transactionId: null,
    paidAt: order.isPaid ? order.createdAt : null,
    paymentUrl: null,
    courses: order.items.map((item) => ({
      courseId: item.courseId,
      title: item.title,
      slug: '',
      enrolled: order.isPaid,
    })),
  };
}

function mapApplication(r: Raw): T.InstructorApplication {
  const status = str(r.status);
  return {
    id: id(r.id),
    status: status === 'approved' || status === 'rejected' ? status : 'pending',
    documentUrl: mediaUrl(r.document),
    reason: orNull(r.reason),
    reviewedAt: orNull(r.reviewed_at),
    createdAt: str(r.created_at),
  };
}

export async function getInstructorApplications(
  http: Http,
): Promise<T.InstructorApplication[]> {
  return rows(await http<Raw>('GET', '/become-instructor')).map(mapApplication);
}

export async function applyToBeInstructor(
  http: Http,
  input: { documentPath?: string; reason?: string },
): Promise<T.InstructorApplication> {
  const body = await http<Raw>('POST', '/become-instructor', {
    body: { document: input.documentPath ?? null, reason: input.reason ?? null },
  });
  return mapApplication(unwrap(body, 'Application'));
}

export async function getInstructorAnalytics(http: Http): Promise<T.InstructorAnalytics> {
  const data = unwrap(await http<Raw>('GET', '/instructor/analytics'), 'Analytics');
  return {
    totalCourses: num(data.total_courses),
    coursesByStatus: record(data.courses_by_status, (v) => num(v)),
    totalStudents: num(data.total_students),
    totalEnrolments: num(data.total_enrolments),
    totalLessons: num(data.total_lessons),
    certificatesIssued: num(data.certificates_issued),
    averageRating: num(data.average_rating),
  };
}

export async function getCourseAnalytics(http: Http, courseId: T.ID): Promise<T.CourseAnalytics> {
  const data = unwrap(
    await http<Raw>('GET', `/instructor/courses/${encodeURIComponent(String(courseId))}/analytics`),
    'Course analytics',
  );
  const rating: Raw = data.rating ?? {};
  const revenue: Raw = data.revenue ?? {};
  return {
    courseId: id(data.course_id),
    title: str(data.title),
    status: mapCourseStatus(data.status),
    totalStudents: num(data.total_students),
    totalEnrolments: num(data.total_enrolments),
    totalLessons: num(data.total_lessons),
    totalSections: num(data.total_sections),
    completedEnrolments: num(data.completed_enrolments),
    completionRate: num(data.completion_rate),
    averageProgress: num(data.average_progress),
    certificatesIssued: num(data.certificates_issued),
    rating: { average: num(rating.average ?? data.average_rating), count: num(rating.count ?? data.total_reviews) },
    averageRating: num(data.average_rating),
    totalReviews: num(data.total_reviews),
    revenue: { total: price(revenue.total), note: orNull(revenue.note) },
  };
}

export async function getInstructorCourses(
  http: Http,
  query: PageQuery & { status?: string } = {},
): Promise<T.Page<T.CourseSummary>> {
  const { page, per_page } = paging(query, 20);
  const body = await http<Raw>('GET', '/instructor/courses', {
    query: { page, per_page, status: query.status, type: 'course' },
  });
  return pageFrom(body, mapCourseSummary, page);
}

export async function getInstructorCourse(http: Http, courseId: T.ID): Promise<T.Course> {
  const body = await http<Raw>(
    'GET',
    `/instructor/courses/${encodeURIComponent(String(courseId))}`,
  );
  return mapCourse(unwrap(body, 'Course'));
}

export interface CourseDraftInput {
  title?: string;
  shortDescription?: string;
  description?: string;
  categoryId?: T.ID;
  categoryIds?: T.ID[];
  subCategoryId?: T.ID | null;
  level?: T.WritableCourseLevel;
  language?: string;
  price?: number;
  isFree?: boolean;
  discountedPrice?: number | null;
  outcomes?: string[];
  requirements?: string[];
  faqs?: { question: string; answer: string }[];
  enableDripContent?: boolean;
  expiryPeriod?: number | null;
  publishDate?: string | null;
  thumbnailPath?: string;
  previewImagePath?: string;
  videoUrl?: string;

  metaDescription?: string;
  metaKeywords?: string[];
}

function courseBody(input: CourseDraftInput): Raw {
  const body: Raw = {};
  if (input.title !== undefined) body.title = input.title;
  if (input.shortDescription !== undefined) body.short_description = input.shortDescription;
  if (input.description !== undefined) body.description = input.description;
  if (input.categoryId !== undefined) body.category_id = Number(input.categoryId);
  if (input.categoryIds !== undefined) body.category_ids = input.categoryIds.map(Number);
  if (input.subCategoryId !== undefined) {
    body.sub_category_id = input.subCategoryId === null ? null : Number(input.subCategoryId);
  }
  if (input.level !== undefined) body.level = input.level;
  if (input.language !== undefined) body.language = input.language;
  if (input.price !== undefined) body.price = input.price;
  if (input.isFree !== undefined) body.is_free_course = input.isFree ? 1 : 0;
  if (input.discountedPrice !== undefined) {
    body.discounted_price = input.discountedPrice;
    body.discount_flag = input.discountedPrice === null ? 0 : 1;
  }
  if (input.outcomes !== undefined) body.outcomes = input.outcomes;
  if (input.requirements !== undefined) body.requirements = input.requirements;
  if (input.faqs !== undefined) body.faqs = input.faqs;
  if (input.enableDripContent !== undefined) {
    body.enable_drip_content = input.enableDripContent ? 1 : 0;
  }
  if (input.expiryPeriod !== undefined) body.expiry_period = input.expiryPeriod;
  if (input.publishDate !== undefined) body.publish_date = input.publishDate;
  if (input.thumbnailPath !== undefined) body.thumbnail = input.thumbnailPath;
  if (input.previewImagePath !== undefined) {
    body.upcoming_image_thumbnail = input.previewImagePath;
  }
  if (input.videoUrl !== undefined) body.video_url = input.videoUrl;
  if (input.metaDescription !== undefined) body.meta_description = input.metaDescription;
  if (input.metaKeywords !== undefined) body.meta_keywords = input.metaKeywords.join(', ');
  return body;
}

export async function createInstructorCourse(
  http: Http,
  input: CourseDraftInput,
): Promise<T.Course> {
  const body = await http<Raw>('POST', '/instructor/courses', { body: courseBody(input) });
  return mapCourse(unwrap(body, 'Course'));
}

export async function updateInstructorCourse(
  http: Http,
  courseId: T.ID,
  input: CourseDraftInput,
): Promise<T.Course> {
  const body = await http<Raw>(
    'PUT',
    `/instructor/courses/${encodeURIComponent(String(courseId))}`,
    { body: courseBody(input) },
  );
  return mapCourse(unwrap(body, 'Course'));
}

export async function deleteInstructorCourse(http: Http, courseId: T.ID): Promise<void> {
  await http('DELETE', `/instructor/courses/${encodeURIComponent(String(courseId))}`);
}

export async function submitCourseForReview(http: Http, courseId: T.ID): Promise<T.Course> {
  const body = await http<Raw>(
    'POST',
    `/instructor/courses/${encodeURIComponent(String(courseId))}/submit`,
  );
  return mapCourse(unwrap(body, 'Course'));
}

export async function updateInstructorCourseStatus(
  http: Http,
  courseId: T.ID,
  status: 'active' | 'inactive',
): Promise<T.Course> {
  const body = await http<Raw>(
    'PATCH',
    `/instructor/courses/${encodeURIComponent(String(courseId))}/status`,
    { body: { status } },
  );
  return mapCourse(unwrap(body, 'Course'));
}

function mapSection(r: Raw): T.Section {
  return {
    id: id(r.id),
    courseId: id(r.course_id),
    title: str(r.title),
    position: num(r.order),
    lessonCount: num(r.lessons_count, Array.isArray(r.lessons) ? r.lessons.length : 0),
    startDate: orNull(r.start_date),
    endDate: orNull(r.end_date),
    restrictedBy: orNull(r.restricted_by),
  };
}

export interface SectionInput {
  title?: string;
  order?: number;
  startDate?: string | null;
  endDate?: string | null;
  restrictedBy?: string | null;
}

function sectionBody(input: SectionInput): Raw {
  const body: Raw = {};
  if (input.title !== undefined) body.title = input.title;
  if (input.order !== undefined) body.order = input.order;
  if (input.startDate !== undefined) body.start_date = input.startDate;
  if (input.endDate !== undefined) body.end_date = input.endDate;
  if (input.restrictedBy !== undefined) body.restricted_by = input.restrictedBy;
  return body;
}

export async function getSections(http: Http, courseId: T.ID): Promise<T.Section[]> {
  const body = await http<Raw>(
    'GET',
    `/instructor/courses/${encodeURIComponent(String(courseId))}/sections`,
  );
  return rows(body).map(mapSection);
}

export async function createSection(
  http: Http,
  courseId: T.ID,
  input: SectionInput & { title: string },
): Promise<T.Section> {
  const body = await http<Raw>(
    'POST',
    `/instructor/courses/${encodeURIComponent(String(courseId))}/sections`,
    { body: sectionBody(input) },
  );
  return mapSection(unwrap(body, 'Section'));
}

export async function updateSection(
  http: Http,
  sectionId: T.ID,
  input: SectionInput,
): Promise<T.Section> {
  const body = await http<Raw>(
    'PUT',
    `/instructor/sections/${encodeURIComponent(String(sectionId))}`,
    { body: sectionBody(input) },
  );
  return mapSection(unwrap(body, 'Section'));
}

export async function deleteSection(http: Http, sectionId: T.ID): Promise<void> {
  await http('DELETE', `/instructor/sections/${encodeURIComponent(String(sectionId))}`);
}

export async function sortSections(http: Http, courseId: T.ID, order: T.ID[]): Promise<void> {
  await http('POST', `/instructor/courses/${encodeURIComponent(String(courseId))}/sections/sort`, {
    body: { order: order.map(Number) },
  });
}

export async function sortLessons(http: Http, courseId: T.ID, order: T.ID[]): Promise<void> {
  await http('POST', `/instructor/courses/${encodeURIComponent(String(courseId))}/lessons/sort`, {
    body: { order: order.map(Number) },
  });
}

export interface LessonDraftInput {
  sectionId?: T.ID | null;
  title?: string;
  lessonType?: string;
  duration?: string;
  summary?: string;
  caption?: string;
  videoUrl?: string;
  videoType?: string;
  audioUrl?: string;
  cloudVideoId?: number | null;
  attachment?: string;
  attachmentType?: string;
  isFree?: boolean;
  quizAttempt?: number;
  order?: number;
  mobileVideoUrl?: string;
  mobileVideoType?: string;
  mobileDuration?: string;
  quiz?: { totalMarks?: number; passMark?: number };
}

function lessonBody(input: LessonDraftInput, create: boolean): Raw {
  const body: Raw = {};
  if (input.sectionId !== undefined) {
    body.section_id = input.sectionId === null ? null : Number(input.sectionId);
  }
  if (input.title !== undefined) body.title = input.title;
  if (input.lessonType !== undefined) body.lesson_type = input.lessonType;
  if (input.duration !== undefined) body.duration = input.duration;
  if (input.summary !== undefined) body.summary = input.summary;
  if (input.caption !== undefined) body.caption = input.caption;
  if (input.videoUrl !== undefined) body.video_url = input.videoUrl;
  if (input.videoType !== undefined) body.video_type = input.videoType;
  if (input.audioUrl !== undefined) body.audio_url = input.audioUrl;
  if (input.cloudVideoId !== undefined) body.cloud_video_id = input.cloudVideoId;
  if (input.attachment !== undefined) body.attachment = input.attachment;
  if (input.attachmentType !== undefined) body.attachment_type = input.attachmentType;
  if (input.isFree !== undefined) body.is_free = input.isFree ? 1 : 0;
  if (input.quizAttempt !== undefined) body.quiz_attempt = input.quizAttempt;
  if (input.order !== undefined) body.order = input.order;
  if (input.mobileVideoUrl !== undefined) {
    body.video_url_for_mobile_application = input.mobileVideoUrl;
  }
  if (input.mobileVideoType !== undefined) {
    body.video_type_for_mobile_application = input.mobileVideoType;
  }
  if (input.mobileDuration !== undefined) {
    body.duration_for_mobile_application = input.mobileDuration;
  }
  if (input.quiz) {
    const settings: Raw = {};
    if (input.quiz.totalMarks !== undefined) settings.total_marks = input.quiz.totalMarks;
    if (input.quiz.passMark !== undefined) settings.pass_mark = input.quiz.passMark;
    if (create) settings.drip_content_for_passing_rule = 'not_applicable';
    body.attachment = JSON.stringify(settings);
  }
  return body;
}

function mapInstructorLesson(r: Raw): T.InstructorLesson {
  const quiz: Raw = r.quiz ?? {};
  const lessonType = str(r.lesson_type, 'video');
  return {
    id: id(r.id),
    courseId: id(r.course_id),
    sectionId: r.section_id === null || r.section_id === undefined ? null : id(r.section_id),
    title: str(r.title),
    lessonType,
    duration: orNull(r.duration),
    position: num(r.order),
    isFree: bool(r.is_free),
    summary: orNull(r.summary),
    caption: orNull(r.caption),
    videoType: orNull(r.video_type),
    videoUrl: orNull(r.video_url),
    audioUrl: orNull(r.audio_url),
    attachmentUrl: orNull(r.attachment),
    attachmentType: orNull(r.attachment_type),
    cloudVideoId:
      r.cloud_video_id === null || r.cloud_video_id === undefined ? null : num(r.cloud_video_id),
    mobileVideoUrl: orNull(r.video_url_for_mobile_application),
    mobileVideoType: orNull(r.video_type_for_mobile_application),
    quiz:
      lessonType === 'quiz'
        ? {
            id: id(r.id),
            title: str(r.title),
            totalMarks: num(quiz.total_marks, 100),
            passMark: num(quiz.pass_mark),
            attemptLimit: num(quiz.attempt_limit),
            questionCount:
              quiz.questions_count === undefined ? null : num(quiz.questions_count),
          }
        : null,
    quizAttempt: num(quiz.attempt_limit),
  };
}

export async function getInstructorLesson(
  http: Http,
  lessonId: T.ID,
): Promise<T.InstructorLesson> {
  const body = await http<Raw>(
    'GET',
    `/instructor/lessons/${encodeURIComponent(String(lessonId))}`,
  );
  return mapInstructorLesson(unwrap(body, 'Lesson'));
}

export async function getInstructorLessons(
  http: Http,
  courseId: T.ID,
): Promise<T.CurriculumItem[]> {
  const body = await http<Raw>(
    'GET',
    `/instructor/courses/${encodeURIComponent(String(courseId))}/lessons`,
  );
  return rows(body).map(mapCurriculumItem);
}

export async function createLesson(
  http: Http,
  courseId: T.ID,
  input: LessonDraftInput,
): Promise<T.CurriculumItem> {
  const body = await http<Raw>(
    'POST',
    `/instructor/courses/${encodeURIComponent(String(courseId))}/lessons`,
    { body: lessonBody(input, true) },
  );
  return mapCurriculumItem(unwrap(body, 'Lesson'));
}

export async function updateLesson(
  http: Http,
  lessonId: T.ID,
  input: LessonDraftInput,
): Promise<T.InstructorLesson> {
  const body = await http<Raw>(
    'PUT',
    `/instructor/lessons/${encodeURIComponent(String(lessonId))}`,
    { body: lessonBody(input, false) },
  );
  return mapInstructorLesson(unwrap(body, 'Lesson'));
}

export async function moveLessonToSection(
  http: Http,
  courseId: T.ID,
  lessonId: T.ID,
  sectionId: T.ID | null,
  order: T.ID[],
): Promise<void> {
  await updateLesson(http, lessonId, { sectionId });
  await sortLessons(http, courseId, order);
}

export async function deleteLesson(http: Http, lessonId: T.ID): Promise<void> {
  await http('DELETE', `/instructor/lessons/${encodeURIComponent(String(lessonId))}`);
}

function mapInstructorQuestion(r: Raw): T.InstructorQuestion {
  return {
    id: id(r.id),
    quizId: id(r.quiz_id),
    type: mapQuestionType(r.type),
    prompt: str(r.title),
    options: strList(r.options),
    correctAnswers: strList(r.correct_answers),
    position: num(r.order),
  };
}

export async function getInstructorQuestions(
  http: Http,
  lessonId: T.ID,
): Promise<T.InstructorQuestion[]> {
  const body = await http<Raw>(
    'GET',
    `/instructor/lessons/${encodeURIComponent(String(lessonId))}/questions`,
  );
  return rows(body).map(mapInstructorQuestion);
}

export interface QuestionInput {
  prompt: string;
  type: T.QuestionType;
  options: string[];
  correctAnswers: string[];
  position?: number;
}

function questionBody(input: QuestionInput): Raw {
  return {
    title: input.prompt,
    type: input.type,
    options: input.options,
    correct_answers: input.correctAnswers,
    number_of_options: input.options.length,
    ...(input.position === undefined ? {} : { order: input.position }),
  };
}

export async function createQuestion(
  http: Http,
  lessonId: T.ID,
  input: QuestionInput,
): Promise<T.InstructorQuestion> {
  const body = await http<Raw>(
    'POST',
    `/instructor/lessons/${encodeURIComponent(String(lessonId))}/questions`,
    { body: questionBody(input) },
  );
  return mapInstructorQuestion(unwrap(body, 'Question'));
}

export async function updateQuestion(
  http: Http,
  questionId: T.ID,
  input: QuestionInput,
): Promise<T.InstructorQuestion> {
  const body = await http<Raw>(
    'PUT',
    `/instructor/questions/${encodeURIComponent(String(questionId))}`,
    { body: questionBody(input) },
  );
  return mapInstructorQuestion(unwrap(body, 'Question'));
}

export async function deleteQuestion(http: Http, questionId: T.ID): Promise<void> {
  await http('DELETE', `/instructor/questions/${encodeURIComponent(String(questionId))}`);
}

export interface MediaItem {
  id: T.ID;
  folderId: T.ID | null;
  type: 'image' | 'video' | 'document' | 'audio';
  path: string;
  url: string;
  originalName: string;
  mime: string | null;
  size: number;
  alt: string | null;
}

export interface MediaFolder {
  id: T.ID;
  name: string;
  parentId: T.ID | null;
  path: string;
  mediaCount: number;
  children: MediaFolder[];
}

function mapMediaItem(r: Raw): MediaItem {
  const type = str(r.type);
  return {
    id: id(r.id),
    folderId: r.folder_id === null || r.folder_id === undefined ? null : id(r.folder_id),
    type: type === 'video' || type === 'document' || type === 'audio' ? type : 'image',
    path: str(r.path),
    url: mediaUrl(r.url ?? r.path) ?? '',
    originalName: str(r.original_name) || str(r.filename),
    mime: orNull(r.mime),
    size: num(r.size),
    alt: orNull(r.alt),
  };
}

function mapMediaFolder(r: Raw): MediaFolder {
  return {
    id: id(r.id),
    name: str(r.name),
    parentId: r.parent_id === null || r.parent_id === undefined ? null : id(r.parent_id),
    path: str(r.path),
    mediaCount: num(r.media_count),
    children: Array.isArray(r.children) ? r.children.map(mapMediaFolder) : [],
  };
}

export async function getMediaFolders(http: Http): Promise<MediaFolder[]> {
  return rows(await http<Raw>('GET', '/media/folders')).map(mapMediaFolder);
}

export async function getMediaLibrary(
  http: Http,
  query: PageQuery & { type?: string; q?: string; folderId?: T.ID } = {},
): Promise<T.Page<MediaItem>> {
  const { page, per_page } = paging(query, 24);
  const body = await http<Raw>('GET', '/media', {
    query: {
      page,
      per_page,
      type: query.type,
      q: query.q,
      folder_id: query.folderId ? String(query.folderId) : undefined,
    },
  });
  return pageFrom(body, mapMediaItem, page);
}

export async function uploadToMediaLibrary(
  http: Http,
  file: File | Blob,
  kind: T.UploadKind,
  folderId?: T.ID,
): Promise<MediaItem> {
  const form = new FormData();
  form.append('type', kind);
  form.append('file', file, file instanceof File ? file.name : 'upload');
  if (folderId) form.append('folder_id', String(folderId));

  const body = await http<Raw>('POST', '/media', { rawBody: form });
  return mapMediaItem(unwrap(body, 'Media'));
}

export async function updateMedia(
  http: Http,
  mediaId: T.ID,
  input: { originalName?: string; alt?: string | null; folderId?: T.ID | null },
): Promise<MediaItem> {
  const body: Raw = {};
  if (input.originalName !== undefined) body.original_name = input.originalName;
  if (input.alt !== undefined) body.alt = input.alt;
  if (input.folderId !== undefined) {
    body.folder_id = input.folderId === null ? null : Number(input.folderId);
  }
  const response = await http<Raw>(
    'PATCH',
    `/media/${encodeURIComponent(String(mediaId))}`,
    { body },
  );
  return mapMediaItem(unwrap(response, 'Media'));
}

export async function deleteMedia(http: Http, mediaId: T.ID): Promise<void> {
  await http('DELETE', `/media/${encodeURIComponent(String(mediaId))}`);
}

export async function getPlans(_http: Http): Promise<T.Plan[]> {
  return [];
}

export async function getMySubscription(_http: Http): Promise<T.Subscription | null> {
  return null;
}

export async function startSubscription(
  _http: Http,
  _input: { planId: T.ID; provider: string },
): Promise<T.Subscription> {
  throw unsupportedError('startSubscription — no subscriptions API');
}

export async function cancelSubscription(_http: Http, _id: T.ID): Promise<T.Subscription> {
  throw unsupportedError('cancelSubscription — no subscriptions API');
}

export async function getDiscussions(
  _http: Http,
  _courseId: T.ID,
  _query: PageQuery & { courseItemId?: string } = {},
): Promise<T.Page<T.Discussion>> {
  return emptyPage();
}

export async function getDiscussion(_http: Http, _id: T.ID): Promise<T.Discussion> {
  throw unsupportedError('getDiscussion — no discussions API');
}

export async function createDiscussion(
  _http: Http,
  _courseId: T.ID,
  _body: string,
  _courseItemId?: T.ID,
): Promise<T.Discussion> {
  throw unsupportedError('createDiscussion — no discussions API');
}

export async function replyToDiscussion(
  _http: Http,
  _id: T.ID,
  _body: string,
): Promise<T.Discussion> {
  throw unsupportedError('replyToDiscussion — no discussions API');
}

export async function getAnnouncements(
  _http: Http,
  _query: PageQuery & { courseId?: string } = {},
): Promise<T.Page<T.Announcement>> {
  return emptyPage();
}

export type JsonLd = Record<string, unknown>;

export async function getSiteJsonLd(_http: Http): Promise<JsonLd | null> {
  return null;
}
export async function getCourseJsonLd(_http: Http, _slug: string): Promise<JsonLd | null> {
  return null;
}
export async function getPostJsonLd(_http: Http, _slug: string): Promise<JsonLd | null> {
  return null;
}
export async function getInstructorJsonLd(_http: Http, _slug: string): Promise<JsonLd | null> {
  return null;
}

export interface SitemapEntry {
  loc: string;
  lastmod: string | null;
  changefreq: string;
  priority: number;
}

export async function getSitemap(
  http: Http,
  query: Pick<CourseListQuery, 'excludeCategory'> = {},
): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = [];

  for (let page = 1; page <= 3; page += 1) {
    const body = await http<Raw>('GET', '/courses', {
      query: { page, per_page: 100, ...courseParams(query) },
      next: { revalidate: 3600, tags: ['courses'] },
    });
    for (const row of rows(body)) {
      entries.push({
        loc: courseHref({ id: id(row.id), slug: str(row.slug) }),
        lastmod: orNull(row.updated_at),
        changefreq: 'weekly',
        priority: 0.7,
      });
    }
    if (!bool((body as Raw)?.meta?.has_more)) break;
  }
  return entries;
}

export function courseHref(course: { id: T.ID; slug?: string }): string {
  const ref = course.slug?.trim() || String(course.id);
  return `/courses/${encodeURIComponent(ref)}`;
}

export type { HttpOptions };
