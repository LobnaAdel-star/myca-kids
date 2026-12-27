'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { errorId, Field, hintId } from '@/components/auth';
import { Alert, Button, Input, PhoneInput, Spinner, Textarea, UserAvatar } from '@/components/ui';
import { isApiError, uploadFile, type Me, type UpdateProfileInput } from '@/lib/api';
import { useUpdateProfile } from '@/lib/api/queries';
import { sessionHttp } from '@/lib/session/sessionHttp';
import { generalDetailsSchema, type GeneralDetailsValues } from './schemas';

export function GeneralDetailsForm({ me }: { me: Me }) {
  const update = useUpdateProfile();
  const router = useRouter();

  const [avatarPath, setAvatarPath] = React.useState<string | null>(null);
  const [pendingAvatarUrl, setPendingAvatarUrl] = React.useState<string | null>(null);
  const avatarPreview = pendingAvatarUrl ?? me.imageUrl;
  const [uploading, setUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const defaults: GeneralDetailsValues = React.useMemo(
    () => ({
      firstName: me.firstName,
      lastName: me.lastName,
      email: me.email,
      phone: me.phone ?? '',
      headline: me.headline ?? '',
      bio: me.bio ?? '',
      address: me.address ?? '',
      skills: me.skills ?? '',
    }),
    [me],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GeneralDetailsValues>({
    resolver: zodResolver(generalDetailsSchema),
    mode: 'onTouched',
    defaultValues: defaults,
  });

  const handleAvatar = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    try {
      const uploaded = await uploadFile(sessionHttp, file, 'image');
      setAvatarPath(uploaded.path);
      setPendingAvatarUrl(uploaded.url || URL.createObjectURL(file));
    } catch (e) {
      setUploadError(
        isApiError(e) ? e.userMessage : 'تعذّر رفع الصورة. أعد المحاولة بعد قليل.',
      );
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (values: GeneralDetailsValues) => {
    setSaved(false);

    const changes: UpdateProfileInput = {};
    if (values.firstName !== defaults.firstName) changes.firstName = values.firstName;
    if (values.lastName !== defaults.lastName) changes.lastName = values.lastName;
    if (values.email !== defaults.email) changes.email = values.email;
    if (values.phone !== defaults.phone) changes.phone = values.phone;
    if (values.headline !== defaults.headline) changes.headline = values.headline;
    if (values.bio !== defaults.bio) changes.bio = values.bio;
    if (values.address !== defaults.address) changes.address = values.address;
    if (values.skills !== defaults.skills) changes.skills = values.skills;
    if (avatarPath) changes.imagePath = avatarPath;

    if (Object.keys(changes).length === 0) {
      setSaved(true);
      return;
    }

    const updated = await update.mutateAsync(changes);
    setAvatarPath(null);
    setPendingAvatarUrl(updated.imageUrl);

    router.refresh();

    reset({
      firstName: updated.firstName,
      lastName: updated.lastName,
      email: updated.email,
      phone: updated.phone ?? '',
      headline: updated.headline ?? '',
      bio: updated.bio ?? '',
      address: updated.address ?? '',
      skills: updated.skills ?? '',
    });
    setSaved(true);
  };

  const displayName = me.name.trim();
  const serverError = (field: string): string | undefined =>
    isApiError(update.error) ? (update.error.fieldError(field) ?? undefined) : undefined;

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-card p-4 text-start shadow-sm sm:p-6"
    >
      {saved && (
        <Alert variant="success" title="تم الحفظ">
          حُدّثت بياناتك بنجاح.
        </Alert>
      )}

      {update.isError && !isApiError(update.error) && (
        <Alert variant="danger" title="تعذّر حفظ البيانات">
          حدث خطأ غير متوقع. أعد المحاولة بعد قليل.
        </Alert>
      )}
      {update.isError && isApiError(update.error) && !update.error.fieldErrors && (
        <Alert variant="danger" title="تعذّر حفظ البيانات">
          {update.error.userMessage}
        </Alert>
      )}

      <div className="flex flex-col items-start gap-4 border-b border-border pb-6 sm:flex-row sm:flex-wrap sm:items-center">
        <UserAvatar
          name={displayName}
          src={avatarPreview}
          className="size-20 shrink-0 border-4 border-white shadow-md ring-1 ring-border sm:size-[100px]"
          fallbackClassName="text-2xl"
        />
        <div className="flex flex-1 flex-col items-start gap-2 text-start sm:min-w-[180px]">
          <p className="text-base font-bold text-foreground">الصورة الشخصية</p>
          <p className="text-sm text-muted-foreground">
            صورة بصيغة PNG أو JPG، بحد أقصى 5 ميغابايت.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleAvatar(file);
              e.target.value = '';
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            aria-busy={uploading}
          >
            {uploading ? <Spinner size="sm" /> : <Upload className="size-4" aria-hidden />}
            {uploading ? 'جارٍ الرفع…' : 'اختر صورة'}
          </Button>
          {avatarPath && !uploading && (
            <p className="text-xs text-success">تم رفع الصورة — احفظ لتأكيد التغيير.</p>
          )}
          {uploadError && (
            <Alert variant="danger" title="تعذّر رفع الصورة">
              {uploadError}
            </Alert>
          )}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="settings-first-name"
          label="الاسم الأول"
          error={errors.firstName?.message ?? serverError('first_name')}
        >
          <Input
            id="settings-first-name"
            {...register('firstName')}
            aria-invalid={Boolean(errors.firstName)}
            aria-describedby={errorId('settings-first-name')}
          />
        </Field>

        <Field
          id="settings-last-name"
          label="اسم العائلة"
          error={errors.lastName?.message ?? serverError('last_name')}
        >
          <Input
            id="settings-last-name"
            {...register('lastName')}
            aria-describedby={errorId('settings-last-name')}
          />
        </Field>
      </div>

      <Field
        id="settings-username"
        label="اسم المستخدم"
        hint="لا يمكن تغيير اسم المستخدم إلا من قبل الإدارة"
      >
        <Input
          id="settings-username"
          dir="ltr"
          className="text-start"
          value={me.username ?? ''}
          readOnly
          aria-describedby={hintId('settings-username')}
        />
      </Field>

      <Field
        id="settings-email"
        label="البريد الإلكتروني"
        hint="تغيير البريد يغيّر بيانات تسجيل الدخول."
        error={errors.email?.message ?? serverError('email')}
      >
        <Input
          id="settings-email"
          type="email"
          dir="ltr"
          className="text-start"
          {...register('email')}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={`${hintId('settings-email')} ${errorId('settings-email')}`}
        />
      </Field>

      <Field
        id="settings-phone"
        label="رقم الهاتف"
        error={errors.phone?.message ?? serverError('phone')}
      >
        <Controller
          control={control}
          name="phone"
          render={({ field }) => (
            <PhoneInput
              id="settings-phone"
              name={field.name}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </Field>

      <Field
        id="settings-headline"
        label="المسمّى الوظيفي"
        error={errors.headline?.message ?? serverError('title')}
      >
        <Input
          id="settings-headline"
          {...register('headline')}
          aria-describedby={errorId('settings-headline')}
        />
      </Field>

      <Field
        id="settings-bio"
        label="نبذة شخصية"
        error={errors.bio?.message ?? serverError('biography')}
      >
        <Textarea
          id="settings-bio"
          rows={4}
          placeholder="عرّف بنفسك في بضعة أسطر."
          {...register('bio')}
          aria-describedby={errorId('settings-bio')}
        />
      </Field>

      <Field
        id="settings-skills"
        label="المهارات"
        hint="افصل بين المهارات بفاصلة، مثل: شبكات، ألياف ضوئية."
        error={errors.skills?.message ?? serverError('skills')}
      >
        <Input
          id="settings-skills"
          {...register('skills')}
          aria-describedby={`${hintId('settings-skills')} ${errorId('settings-skills')}`}
        />
      </Field>

      <Field
        id="settings-address"
        label="العنوان"
        error={errors.address?.message ?? serverError('address')}
      >
        <Input
          id="settings-address"
          {...register('address')}
          aria-describedby={errorId('settings-address')}
        />
      </Field>

      <div>
        <Button type="submit" disabled={isSubmitting || uploading} aria-busy={isSubmitting}>
          {isSubmitting ? <Spinner size="sm" /> : null}
          {isSubmitting ? 'جارٍ الحفظ…' : 'حفظ التغييرات'}
        </Button>
      </div>
    </form>
  );
}
