const id = process.env.NEXT_PUBLIC_KIDS_CATEGORY_ID?.trim();

export const KIDS_CATEGORY_ID = id && /^[1-9]\d*$/.test(id) ? id : undefined;
