import SafeImage from '../components/ui/SafeImage'
import credits from '../data/imageCredits.json'
import { PHOTO_ALT } from '../data/careerImages'

// Attribution for the career photos (CC BY / CC BY-SA require it). Generated
// alongside the images - see data/careerImages.js.
const entries = Object.entries(credits).sort(([a], [b]) => a.localeCompare(b))

export default function ImageCredits() {
  return (
    <div className="mx-auto max-w-4xl px-margin-mobile py-10 md:px-margin-desktop">
      <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-[#14231a] md:font-headline-lg md:text-headline-lg">
        Image credits
      </h1>
      <p className="mt-3 max-w-2xl text-body-md text-on-surface-variant">
        The career photos on NextStepGuide are used under free licences from Pexels, Wikimedia Commons and Openverse, or provided
        with permission. Thank you to the photographers and contributors below. Photos were cropped and resized for this
        site.
      </p>
      <ul className="mt-8 divide-y divide-outline-variant/40 border-y border-outline-variant/40">
        {entries.map(([slug, c]) => (
          <li key={slug} className="flex gap-4 py-4">
            <SafeImage
              src={`/images/careers/${slug}-384.webp`}
              alt=""
              width="96"
              height="72"
              loading="lazy"
              className="h-[72px] w-24 shrink-0 rounded-lg object-contain"
            />
            <div className="min-w-0 text-sm leading-relaxed">
              <p className="font-semibold text-[#14231a]">{PHOTO_ALT[slug] || c.title}</p>
              <p className="break-words text-on-surface-variant">
                {c.source ? (
                  <a href={c.source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-primary">
                    {c.title || 'Source'}
                  </a>
                ) : (
                  c.title
                )}
                {' by '}
                {c.creator}
                {' · '}
                {c.license_url ? (
                  <a href={c.license_url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-primary">
                    {c.license}
                  </a>
                ) : (
                  c.license
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
