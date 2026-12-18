import { SAJAG_REPO } from './content'
import { card } from './details'

const steps = [
  { title: 'We heard about the competition', text: 'When we heard of IIT Bombay Techfest’s SparkX challenge on digital well-being, we had nothing yet. We started from scratch.' },
  { title: 'We chose to make it playable', text: 'Posters and quizzes are forgotten quickly. We wanted children to live through a fake prize or a mean comment, safely, and decide what to do.' },
  { title: 'We built a proper game', text: 'SAJAG grew into a 3D story game with a whole town, 34 chapters, choices that come back, four endings and six languages.' },
  { title: 'We took it outside the game', text: 'The Companion extension brings short practice drills into the real browser, with guardrails a parent can trust.' },
  { title: '100+ hours later', text: 'More than a hundred hours of work went into building, testing and fixing, on free tools and free hosting.' },
]

export function SourceLink() {
  return (
    <p className="text-sm text-[var(--muted)]">
      See how SAJAG is built:{' '}
      <a href={SAJAG_REPO} target="_blank" rel="noopener" className="font-medium text-[var(--ink)] underline underline-offset-2">
        source code on GitHub ↗
      </a>
    </p>
  )
}

export function StoryPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-20">
      <h1 className="text-5xl font-semibold tracking-tight">Our story</h1>
      <p className="mt-5 text-lg text-pretty text-[var(--muted)]">From a blank folder to a playable game, built because a competition asked a question we cared about.</p>
      <ul className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          ['100+ hours', 'of work'],
          ['₹0', 'free tools, free Vercel hosting'],
          ['34 chapters', 'in a full 3D game'],
        ].map(([big, small]) => (
          <li key={big} className={card}>
            <p className="text-3xl font-semibold">{big}</p>
            <p className="mt-1 text-sm text-[var(--muted)]">{small}</p>
          </li>
        ))}
      </ul>
      <ol className="mt-12 flex flex-col gap-4">
        {steps.map((step, i) => (
          <li key={step.title} className={card}>
            <p className="text-sm text-[var(--muted)]">{i + 1}</p>
            <h2 className="mt-1 text-xl font-semibold">{step.title}</h2>
            <p className="mt-2 text-pretty text-[var(--muted)]">{step.text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8">
        <SourceLink />
      </div>
    </section>
  )
}
