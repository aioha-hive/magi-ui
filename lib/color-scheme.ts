export const COLOR_SCHEMES = [
  'default',
  'red',
  'orange',
  'amber',
  'yellow',
  'lime',
  'green',
  'emerald',
  'teal',
  'cyan',
  'sky',
  'blue',
  'indigo',
  'violet',
  'purple',
  'fuchsia',
  'pink',
  'rose'
] as const

export type ColorScheme = (typeof COLOR_SCHEMES)[number]

export const colorSchemeClass = (colorScheme?: ColorScheme) =>
  colorScheme && colorScheme !== 'default' ? `aioha-scheme-${colorScheme}` : ''
