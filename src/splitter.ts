const MAX_GT7_BYTES = 15000

export interface SvgLaag {
  nummer: number
  svg: string
  url: string
  grootte: number
  aantalPaden: number
}

// Een SVG automatisch verdelen in losse GT7-lagen
export function splitsSvg(
  svg: string,
  maxLagen: number = 10
): SvgLaag[] {
  const parser = new DOMParser()
  const serializer = new XMLSerializer()
  const encoder = new TextEncoder()

  const documentSvg = parser.parseFromString(
    svg,
    'image/svg+xml'
  )

  if (documentSvg.querySelector('parsererror')) {
    throw new Error('Ongeldig SVG-bestand.')
  }

  const origineel = documentSvg.documentElement

  if (origineel.localName !== 'svg') {
    throw new Error('Ongeldig SVG-hoofdelement.')
  }

  const paden = Array.from(origineel.children)

  if (paden.length === 0) {
    throw new Error('Geen vectorpaden gevonden.')
  }

  if (paden.some((pad) => pad.localName !== 'path')) {
    throw new Error(
      'De SVG bevat niet-ondersteunde onderdelen.'
    )
  }

  const lagen: SvgLaag[] = []

  // Canvasinstellingen behouden voor elke laag
  let huidigeLaag =
    origineel.cloneNode(false) as Element

  // Een afgeronde laag opslaan
  function slaLaagOp(laag: Element) {
    if (laag.childElementCount === 0) return

    const laagSvg = serializer.serializeToString(laag)

    const grootte = encoder.encode(laagSvg).length

    if (grootte > MAX_GT7_BYTES) {
      throw new Error('Een SVG-laag is groter dan 15 KB.')
    }

    lagen.push({
      nummer: lagen.length + 1,
      svg: laagSvg,
      url:
        'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(laagSvg),
      grootte,
      aantalPaden: laag.childElementCount,
    })
  }

  // Vectorpaden in hun oorspronkelijke volgorde verdelen
  for (const pad of paden) {
    const kopie = pad.cloneNode(true)

    huidigeLaag.appendChild(kopie)

    const grootte = encoder.encode(
      serializer.serializeToString(huidigeLaag)
    ).length

    if (grootte > MAX_GT7_BYTES) {
      // Laatste pad uit de huidige laag verwijderen
      huidigeLaag.removeChild(kopie)

      // Huidige laag opslaan
      slaLaagOp(huidigeLaag)

      // Nieuwe laag met dezelfde canvasinstellingen maken
      huidigeLaag =
        origineel.cloneNode(false) as Element

      huidigeLaag.appendChild(kopie)

      const nieuweGrootte = encoder.encode(
        serializer.serializeToString(huidigeLaag)
      ).length

      if (nieuweGrootte > MAX_GT7_BYTES) {
        throw new Error(
          'Een afzonderlijk vectorpad is groter dan 15 KB.'
        )
      }
    }
  }

  // Laatste laag opslaan
  slaLaagOp(huidigeLaag)

  // Maximumaantal lagen controleren
  if (lagen.length > maxLagen) {
    throw new Error(
      `Er zijn ${lagen.length} lagen nodig. ` +
      `Het maximum is ${maxLagen}.`
    )
  }

  // Controleren of alle vectorpaden behouden zijn
  const totaalPaden = lagen.reduce(
    (totaal, laag) => totaal + laag.aantalPaden,
    0
  )

  if (totaalPaden !== paden.length) {
    throw new Error(
      'Niet alle vectorpaden zijn behouden.'
    )
  }

  return lagen
}