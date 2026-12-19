export const en = {
  site: 'AWS Services for Data Engineers',
  unlocked: 'unlocked',
  kicker: 'AWS Certified Data Engineer · revision map',
  h1: 'Explore the AWS data map',
  sub: 'Every AWS service on the Data Engineer exam, region by region. A location unlocks each time a new post goes live on LinkedIn.',
  legendOpen: 'Unlocked: click to open its card',
  legendLocked: 'Locked: post coming soon',
  soon: 'Coming soon',
  published: 'Published',
  close: 'Close card',
  openCard: 'Open card',
  what: 'What it is',
  when: 'When to use it',
  fact: 'Did you know?',
  tip: 'Exam tip',
  read: 'Read the full post on LinkedIn →',
  hintTitle: 'Pick a glowing location',
  hint: 'Open its card for a quick summary and the link to the full post. Grey locations unlock as new posts are published.',
  mapLabel: (region: string) => `${region} map`,
  progressLabel: (n: number, total: number) => `${n} of ${total} services unlocked`,
  disclaimer:
    'Not affiliated with or endorsed by Amazon Web Services. AWS and service names are trademarks of Amazon.com, Inc.',
  categoriesNav: 'Categories',
};

export type UiStrings = typeof en;
