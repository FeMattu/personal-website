import { ArrowUpRight } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { Button } from '@/components/ui/button'
import { displayUrl, pad2 } from '@/lib/content/format'
import { ContactForm } from './contact-form'

/** 06 Contact: big two-line title, primary e-mail button, LinkedIn, city; optional form (§4.1.9). */
export async function ContactSection({
  index,
  title,
  subtitle,
  email,
  linkedin,
  city,
  formEnabled,
  locale,
}: {
  index: number
  title: string
  subtitle: string
  email: string | null
  linkedin: string | null
  city: string | null
  formEnabled: boolean
  locale: string
}) {
  const t = await getTranslations()
  const linkedinLabel = linkedin
    ? displayUrl(linkedin) === 'linkedin.com'
      ? linkedin.replace(/^https?:\/\/(www\.)?linkedin\.com\//, '').replace(/\/$/, '')
      : displayUrl(linkedin)
    : null
  return (
    <section aria-labelledby="contact" className="mx-auto max-w-[1200px] scroll-mt-20 px-6 pb-24">
      <div className="rounded-xl border bg-card p-7 md:p-12">
        <div className="flex flex-wrap items-end justify-between gap-10">
          <div className="min-w-0 flex-1 basis-[420px]">
            <p className="mb-4 font-mono text-xs font-medium text-brand-text">
              {pad2(index)} — {t('sections.contact')}
            </p>
            <h2
              id="contact"
              className="text-[clamp(40px,6vw,72px)] leading-[0.98] font-semibold tracking-[-0.045em]"
            >
              {title}
              <br />
              <span className="text-dim">{subtitle}</span>
            </h2>
          </div>
          <div className="w-full max-w-[340px] space-y-3">
            {email ? (
              <Button
                asChild
                className="h-12 w-full justify-between px-4 text-sm hover:bg-primary-hover"
              >
                <a href={`mailto:${email}`} aria-label={`${t('contact.emailMe')}: ${email}`}>
                  <span className="truncate">{email}</span>
                  <ArrowUpRight aria-hidden />
                </a>
              </Button>
            ) : null}
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
              {linkedin && linkedinLabel ? (
                <p>
                  {t('contact.linkedin')}{' '}
                  <a
                    href={linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-foreground hover:underline"
                  >
                    {linkedinLabel}
                  </a>
                </p>
              ) : null}
              {city ? (
                <p>
                  {t('contact.basedIn')} <span className="text-foreground">{city}</span>
                </p>
              ) : null}
            </div>
          </div>
        </div>
        {formEnabled ? (
          <div className="mt-10 border-t pt-10">
            <ContactForm locale={locale} />
          </div>
        ) : null}
      </div>
    </section>
  )
}
