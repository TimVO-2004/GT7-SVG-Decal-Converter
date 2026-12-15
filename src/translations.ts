export type Language = 'nl' | 'en'

const nl = {
  upload: 'PNG uploaden',
  drop: 'Sleep je PNG hierheen',
  browse: 'of klik om een bestand te kiezen',
  replace: 'PNG vervangen',
  chooseOther: 'of kies een ander bestand',
  loading: 'Bestand laden…',
  noFile: 'Geen bestand',
  autoQuality: 'Automatische kwaliteit',
  qualityDescription: 'De beste kwaliteit binnen het GT7-lagenbudget.',
  convert: 'Naar SVG converteren',
  converting: 'Vectoriseren…',
  reconvert: 'Opnieuw converteren',
  remove: 'Bestand verwijderen',
  svgSize: 'SVG-grootte',
  paths: 'Vectorpaden',
  requiredLayers: 'Vereiste lagen',
  profile: 'Profiel',
  svgFormat: 'Formaat',
  preview: 'Voorvertoning',
  original: 'Originele PNG',
  optimized: 'Geoptimaliseerde SVG',
  combinedPreview: 'Gecombineerde SVG-lagen',
  uploadFirst: 'Upload een PNG om te beginnen',
  convertFirst: 'Converteer je PNG naar SVG',
  noVisibleLayers: 'Geen lagen zichtbaar',
  fit: 'Passend',
  layers: 'SVG-lagen',
  layer: 'Laag',
  generate: 'Genereer lagen',
  showAll: 'Gecombineerd',
  hideAll: 'Verberg alle',
  downloadZip: 'Download ZIP',
  exporting: 'Exporteren…',
  downloadSvg: 'Download SVG',
  visibility: 'Zichtbaar in preview',
  selectLayer: 'Bekijk afzonderlijke laag',
  order: 'Plaats de lagen in GT7 op volgorde, vanaf laag 1.',
  limit: 'Maximaal 10 lagen van 15 KB per laag.',
  success: 'Alle lagen passen binnen de GT7-bestandslimiet.',
  withinBudget: 'Past binnen het budget van 10 lagen.',
  singleDecal: 'Past qua grootte binnen één GT7-decal.',
  optimizeMore: 'Verdere optimalisatie nodig.',
  tooMany: 'Meer dan 10 lagen nodig.',
  invalidType: 'Selecteer een PNG-bestand.',
  invalidPng: 'Dit is geen geldig PNG-bestand.',
  openFailed: 'Het bestand kon niet worden geopend.',
  conversionFailed: 'Conversie mislukt.',
  splitFailed: 'Opsplitsen mislukt.',
  countMismatch: 'Het aantal lagen wijkt af van de proefverdeling.',
  oversizedLayer: 'Een SVG-laag is groter dan 15 KB.',
  tooManyLayers: 'Het maximale aantal lagen is overschreden.',
  invalidSvg: 'Ongeldig SVG-bestand.',
  invalidRoot: 'Ongeldig SVG-hoofdelement.',
  noPaths: 'Geen vectorpaden gevonden.',
  unsupportedSvg: 'De SVG bevat niet-ondersteunde onderdelen.',
  oversizedPath: 'Een afzonderlijk vectorpad is groter dan 15 KB.',
  incompletePaths: 'Niet alle vectorpaden zijn behouden.',
  noResult: 'Geen geldig SVG-resultaat gevonden.',
  canvasFailed: 'Canvas kon niet worden aangemaakt.',
  downloadFailed: 'Download mislukt.',
  zipFailed: 'ZIP-export mislukt.',
  language: 'Taal',
}

export type MessageKey = keyof typeof nl
const en: Record<MessageKey, string> = {
  upload: 'Upload PNG',
  drop: 'Drop your PNG here',
  browse: 'or click to browse',
  replace: 'Replace PNG',
  chooseOther: 'or choose another file',
  loading: 'Loading file…',
  noFile: 'No file',
  autoQuality: 'Automatic quality',
  qualityDescription: 'Best quality within the GT7 layer budget.',
  convert: 'Convert to SVG',
  converting: 'Vectorizing…',
  reconvert: 'Convert again',
  remove: 'Remove file',
  svgSize: 'SVG size',
  paths: 'Vector paths',
  requiredLayers: 'Required layers',
  profile: 'Profile',
  svgFormat: 'Format',
  preview: 'Preview',
  original: 'Original PNG',
  optimized: 'Optimized SVG',
  combinedPreview: 'Combined SVG layers',
  uploadFirst: 'Upload a PNG to get started',
  convertFirst: 'Convert your PNG to SVG',
  noVisibleLayers: 'No visible layers',
  fit: 'Fit',
  layers: 'SVG layers',
  layer: 'Layer',
  generate: 'Generate layers',
  showAll: 'Combined',
  hideAll: 'Hide all',
  downloadZip: 'Download ZIP',
  exporting: 'Exporting…',
  downloadSvg: 'Download SVG',
  visibility: 'Visible in preview',
  selectLayer: 'Preview individual layer',
  order: 'Place layers in GT7 in numerical order, starting with layer 1.',
  limit: 'Maximum 10 layers of 15 KB each.',
  success: 'All layers fit within the GT7 file size limit.',
  withinBudget: 'Fits within the 10-layer budget.',
  singleDecal: 'Fits within the size limit of one GT7 decal.',
  optimizeMore: 'Further optimization needed.',
  tooMany: 'More than 10 layers required.',
  invalidType: 'Select a PNG file.',
  invalidPng: 'This is not a valid PNG file.',
  openFailed: 'The file could not be opened.',
  conversionFailed: 'Conversion failed.',
  splitFailed: 'Splitting failed.',
  countMismatch: 'The layer count differs from the estimated count.',
  oversizedLayer: 'An SVG layer is larger than 15 KB.',
  tooManyLayers: 'The maximum number of layers was exceeded.',
  invalidSvg: 'Invalid SVG file.',
  invalidRoot: 'Invalid SVG root element.',
  noPaths: 'No vector paths found.',
  unsupportedSvg: 'The SVG contains unsupported elements.',
  oversizedPath: 'An individual vector path is larger than 15 KB.',
  incompletePaths: 'Not all vector paths were preserved.',
  noResult: 'No valid SVG result found.',
  canvasFailed: 'The canvas could not be created.',
  downloadFailed: 'Download failed.',
  zipFailed: 'ZIP export failed.',
  language: 'Language',
}

export const translations = { nl, en }

const backendErrors: MessageKey[] = [
  'invalidPng', 'countMismatch', 'oversizedLayer', 'tooManyLayers',
  'invalidSvg', 'invalidRoot', 'noPaths', 'unsupportedSvg',
  'oversizedPath', 'incompletePaths', 'noResult', 'canvasFailed',
]

// Store a translation key, not an already translated sentence.
// This also translates any visible error immediately when the language changes.
export function errorKey(error: unknown, fallback: MessageKey): MessageKey {
  if (error instanceof Error) {
    const known = backendErrors.find(key => nl[key] === error.message)
    if (known) return known
    if (/^Er zijn \d+ lagen nodig\./.test(error.message)) return 'tooManyLayers'
  }
  console.error(error)
  return fallback
}

const profileNames: Record<string, string> = {
  'Originele kwaliteit': 'Original quality',
  'Hoge kwaliteit': 'High quality',
  'Hoog detailbehoud': 'High detail retention',
  'Detailbehoud 1': 'Detail retention 1',
  'Detailbehoud 2': 'Detail retention 2',
  'Detailbehoud 3': 'Detail retention 3',
  'Gebalanceerd': 'Balanced',
  'Gebalanceerd compact': 'Balanced compact',
  'Compact': 'Compact',
  'Extra compact': 'Extra compact',
}

export function formatProfile(profile: string, language: Language): string {
  if (language === 'nl') return profile
  const match = /^(.*?)(?: \(SVG-optimalisatie (\d+)\))?$/.exec(profile)
  if (!match) return profile
  const name = profileNames[match[1]] ?? match[1]
  return match[2] === undefined ? name : `${name} (SVG optimization ${match[2]})`
}

export function formatNumber(value: number, language: Language): string {
  return new Intl.NumberFormat(language === 'nl' ? 'nl-NL' : 'en-US').format(value)
}

export function formatKB(bytes: number, language: Language): string {
  return new Intl.NumberFormat(language === 'nl' ? 'nl-NL' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(bytes / 1000) + ' KB'
}
