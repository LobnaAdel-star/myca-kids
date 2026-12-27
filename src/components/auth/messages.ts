function minutesLabel(minutes: number): string {
  if (minutes === 1) return 'دقيقة واحدة';
  if (minutes === 2) return 'دقيقتين';
  if (minutes <= 10) return `${minutes} دقائق`;
  return `${minutes} دقيقة`;
}

export function rateLimitMessage(retryAfterSeconds: number | null): string {
  if (retryAfterSeconds === null || retryAfterSeconds <= 0) {
    return 'وصلت إلى الحد المسموح من المحاولات. انتظر قليلاً ثم حاول مرة أخرى.';
  }
  if (retryAfterSeconds < 60) {
    return 'وصلت إلى الحد المسموح من المحاولات. حاول مرة أخرى بعد أقل من دقيقة.';
  }
  const minutes = Math.ceil(retryAfterSeconds / 60);
  return `وصلت إلى الحد المسموح من المحاولات. حاول مرة أخرى بعد ${minutesLabel(minutes)}.`;
}

export function minutesUntil(expiresAtSeconds: number | null): number | null {
  if (expiresAtSeconds === null) return null;
  const minutes = Math.floor((expiresAtSeconds * 1000 - Date.now()) / 60_000);
  return minutes > 0 ? minutes : null;
}

export function expiresInMessage(expiresAtSeconds: number | null): string | null {
  const minutes = minutesUntil(expiresAtSeconds);
  if (minutes === null) return null;
  return `تنتهي صلاحية هذا الرابط خلال ${minutesLabel(minutes)}.`;
}
