import { z } from 'zod';
import { SIGNUP_PHONE_PATTERN } from './phoneRules';
import { USERNAME_PATTERN } from './usernameRules';

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'أدخل البريد الإلكتروني أو اسم المستخدم')
    .max(190),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
  rememberMe: z.boolean(),
});

export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'اسم المستخدم مطلوب')
    .min(3, 'من 3 إلى 30 حرفاً')
    .max(30, 'من 3 إلى 30 حرفاً')
    .regex(USERNAME_PATTERN, 'أحرف إنجليزية صغيرة وأرقام و . _ - فقط'),
  email: z.email('أدخل بريداً إلكترونياً صالحاً'),
  phone: z
    .string()
    .trim()
    .min(1, 'رقم الهاتف مطلوب')
    .max(64, 'رقم الهاتف طويل جداً')
    .regex(SIGNUP_PHONE_PATTERN, 'اكتب رمز الدولة بعد علامة +، مثل 966 أو 20'),
  password: z
    .string()
    .min(8, 'يجب أن تتكوّن كلمة المرور من 8 أحرف على الأقل')
    .max(72, 'كلمة المرور طويلة جداً')
    .regex(/[a-z]/, 'يجب أن تحتوي كلمة المرور على حرف صغير')
    .regex(/[A-Z]/, 'يجب أن تحتوي كلمة المرور على حرف كبير')
    .regex(/\d/, 'يجب أن تحتوي كلمة المرور على رقم'),
  acceptTerms: z.boolean().refine((v) => v === true, {
    message: 'يجب الموافقة على الشروط للمتابعة',
  }),
});

export type RegisterValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z.email('أدخل بريداً إلكترونياً صالحاً'),
});

export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'يجب أن تتكوّن كلمة المرور من 8 أحرف على الأقل')
      .max(72, 'كلمة المرور طويلة جداً')
      .regex(/[a-z]/, 'يجب أن تحتوي كلمة المرور على حرف صغير')
      .regex(/[A-Z]/, 'يجب أن تحتوي كلمة المرور على حرف كبير')
      .regex(/\d/, 'يجب أن تحتوي كلمة المرور على رقم'),
    confirmPassword: z.string().min(1, 'يرجى تأكيد كلمة المرور'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'كلمتا المرور غير متطابقتين',
    path: ['confirmPassword'],
  });

export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const verifyEmailSchema = z.object({
  email: z.email('أدخل بريداً إلكترونياً صالحاً'),
  code: z.string().regex(/^\d{6}$/, 'أدخل رمز التحقق المكوّن من 6 أرقام'),
});

export type VerifyEmailValues = z.infer<typeof verifyEmailSchema>;

export const RESET_TOKEN_PATTERN = /^[A-Za-z0-9]{64}$/;
