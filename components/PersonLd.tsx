import { AVAILABILITY, PERSON, POSITIONING, SITE } from '@/lib/site'

/**
 * Structured data for the person the site is about. It reads from the same
 * module as the masthead, so the availability a search engine sees is the one
 * a visitor sees.
 */
const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: PERSON.name,
  url: SITE.canonical,
  email: `mailto:${PERSON.email}`,
  description: `${POSITIONING} ${AVAILABILITY.line}.`,
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Boston',
    addressRegion: 'MA',
    addressCountry: 'US',
  },
  jobTitle: 'Quantitative analyst and engineer',
  affiliation: { '@type': 'CollegeOrUniversity', name: PERSON.school },
  knowsAbout: [
    'Quantitative finance',
    'Options pricing',
    'Implied volatility',
    'Statistical modeling',
    'Python',
    'TypeScript',
  ],
  knowsLanguage: ['en', 'ru'],
  sameAs: [PERSON.linkedin, PERSON.github],
}

export function PersonLd() {
  return (
    <script
      type="application/ld+json"
      // JSON-LD is data, not script; `<` is escaped so no string in it can
      // close the tag early.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, '\\u003c') }}
    />
  )
}
