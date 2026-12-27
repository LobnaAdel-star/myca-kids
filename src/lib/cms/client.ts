import 'server-only';
import { createClient, type SanityClient } from '@sanity/client';
import { apiVersion, cmsConfigured, dataset, projectId } from './config';

let cached: SanityClient | null = null;
let configurationLogged = false;

export function cmsClient(): SanityClient | null {
  if (!configurationLogged) {
    configurationLogged = true;
    console.info('[cms] configuration', { configured: cmsConfigured, projectId });
  }

  if (!cmsConfigured) return null;

  cached ??= createClient({
    projectId,
    dataset,
    apiVersion,
    useCdn: false,
    perspective: 'published',
  });

  return cached;
}

export function draftClient(): SanityClient | null {
  const token = process.env.SANITY_API_READ_TOKEN;
  const base = cmsClient();
  if (!token || !base) return null;

  return base.withConfig({ token, perspective: 'drafts', useCdn: false });
}
