import { lt } from '@/lib/i18n/text'
import type { SiteContent } from './schema'

/** A valid, empty `SiteContent`: used before the seed runs and as the base for missing fields. */
export function emptySiteContent(): SiteContent {
  return {
    profile: { name: 'Your name', location: '', headline: lt(''), bio: lt(''), portraitKey: null },
    availability: { enabled: false, message: lt('') },
    stats: [],
    interests: [],
    cv: { en: null, it: null },
    contacts: {
      email: { value: '', visible: true },
      phone: { value: '', visible: false },
      city: { value: '', visible: true },
    },
    socials: [],
    contactSection: {
      title: lt("Let's build something"),
      subtitle: lt('worth shipping.'),
      formEnabled: false,
    },
    photography: { intro: lt(''), homeIntro: lt('') },
    seo: { title: lt(''), description: lt(''), ogImageKey: null },
  }
}
