/**
 * Contact Us navigation — `documents/input/SPEC_CONTACT-US.md`.
 *
 * URLs are pulled from `.env` via `utils/env.ts` per
 * `.cursor/rules/secrets-and-env.rules.mdc` §1a. Set:
 *   CONTACT_START_URL=...
 *   CONTACT_TARGET_URL=...
 * in `automation/frontend/.env` (see `.env.example`).
 */
import { featureUrl } from '../utils/env';

export const ContactNavigationLocators = {
  get startUrl(): string {
    return featureUrl('CONTACT_START_URL');
  },
  get targetContactUrl(): string {
    return featureUrl('CONTACT_TARGET_URL');
  },
} as const;
