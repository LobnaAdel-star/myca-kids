import { z } from 'zod';

export const generalDetailsSchema = z.object({
  firstName: z.string().trim().min(1, 'الاسم الأول مطلوب').max(255, 'الاسم طويل جداً'),
  lastName: z.string().trim().max(255, 'الاسم طويل جداً'),
  email: z.string().trim().email('بريد إلكتروني غير صالح').max(190, 'البريد طويل جداً'),
  phone: z.string().trim().max(64, 'رقم الهاتف طويل جداً'),
  headline: z.string().trim().max(160, 'العنوان طويل جداً'),
  bio: z.string().trim().max(2000, 'النبذة طويلة جداً'),
  address: z.string().trim().max(500, 'العنوان طويل جداً'),
  skills: z.string().trim().max(500, 'قائمة المهارات طويلة جداً'),
});

export type GeneralDetailsValues = z.infer<typeof generalDetailsSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'كلمة المرور الحالية مطلوبة'),
    newPassword: z
      .string()
      .min(8, 'يجب أن تتكوّن كلمة المرور من 8 أحرف على الأقل')
      .max(72, 'كلمة المرور طويلة جداً')
      .regex(/[a-z]/, 'يجب أن تحتوي كلمة المرور على حرف صغير')
      .regex(/[A-Z]/, 'يجب أن تحتوي كلمة المرور على حرف كبير')
      .regex(/\d/, 'يجب أن تحتوي كلمة المرور على رقم'),
    confirmPassword: z.string().min(1, 'يرجى تأكيد كلمة المرور الجديدة'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'كلمتا المرور غير متطابقتين',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'يجب أن تختلف كلمة المرور الجديدة عن الحالية',
    path: ['newPassword'],
  });

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
