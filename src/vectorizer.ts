import { optimize } from 'svgo/browser'
import type {
  VTracerPixelsOptions,
} from 'vtracer-browser'

const MAX_GT7_BYTES = 15000
const MAX_LAGEN = 10

export interface SvgResultaat {
  svg: string
  url: string
  grootte: number
  aantalPaden: number
  aantalLagen: number | null
  profiel: string
}

interface VectorProfiel {
  naam: string
  resolutie: number
  instellingen: VTracerPixelsOptions
}

// Van hoge kwaliteit naar kleinere bestanden
const profielen: VectorProfiel[] = [
  {
    naam: 'Originele kwaliteit',
    resolutie: 1024,
    instellingen: {
      filterSpeckle: 4,
      colorPrecision: 6,
      layerDifference: 16,
      simplify: 0.5,
      pathPrecision: 2,
    },
  },
  {
    naam: 'Hoge kwaliteit',
    resolutie: 1024,
    instellingen: {
      filterSpeckle: 5,
      colorPrecision: 6,
      layerDifference: 20,
      simplify: 1,
      pathPrecision: 1,
    },
  },
  {
    naam: 'Hoog detailbehoud',
    resolutie: 850,
    instellingen: {
      filterSpeckle: 6,
      colorPrecision: 6,
      layerDifference: 24,
      simplify: 1.25,
      pathPrecision: 1,
    },
  },
  {
    naam: 'Detailbehoud 1',
    resolutie: 768,
    instellingen: {
      filterSpeckle: 7,
      colorPrecision: 6,
      layerDifference: 28,
      simplify: 1.5,
      pathPrecision: 1,
    },
  },
  {
    naam: 'Detailbehoud 2',
    resolutie: 700,
    instellingen: {
      filterSpeckle: 8,
      colorPrecision: 6,
      layerDifference: 30,
      simplify: 1.75,
      pathPrecision: 1,
    },
  },
  {
    naam: 'Detailbehoud 3',
    resolutie: 650,
    instellingen: {
      filterSpeckle: 8,
      colorPrecision: 6,
      layerDifference: 32,
      simplify: 2,
      pathPrecision: 1,
    },
  },
  {
    naam: 'Gebalanceerd',
    resolutie: 650,
    instellingen: {
      filterSpeckle: 9,
      colorPrecision: 5,
      layerDifference: 34,
      simplify: 2,
      pathPrecision: 1,
      maxColors: 128,
    },
  },
  {
    naam: 'Gebalanceerd compact',
    resolutie: 625,
    instellingen: {
      filterSpeckle: 9,
      colorPrecision: 5,
      layerDifference: 36,
      simplify: 2,
      pathPrecision: 1,
      maxColors: 96,
    },
  },
  {
    naam: 'Compact',
    resolutie: 600,
    instellingen: {
      filterSpeckle: 10,
      colorPrecision: 5,
      layerDifference: 40,
      simplify: 2,
      pathPrecision: 1,
      maxColors: 64,
    },
  },
  {
    naam: 'Extra compact',
    resolutie: 480,
    instellingen: {
      filterSpeckle: 12,
      colorPrecision: 4,
      layerDifference: 48,
      simplify: 2.5,
      pathPrecision: 1,
      maxColors: 32,
    },
  },
]

// Bestandsgrootte in bytes berekenen
function berekenGrootte(svg: string): number {
  return new TextEncoder().encode(svg).length
}

// Een proefverdeling maken zonder bestanden te exporteren
function berekenAantalLagen(
  origineel: Element
): number | null {
  const serializer = new XMLSerializer()

  const paden = Array.from(origineel.children)

  // Deze proefverdeling ondersteunt losse vectorpaden
  if (paden.some((pad) => pad.localName !== 'path')) {
    return null
  }

  let aantalLagen = 1

  let huidigeLaag = origineel.cloneNode(false) as Element

  for (const pad of paden) {
    const kopie = pad.cloneNode(true)

    huidigeLaag.appendChild(kopie)

    const grootte = berekenGrootte(
      serializer.serializeToString(huidigeLaag)
    )

    // Nieuwe laag beginnen wanneer de huidige te groot is
    if (grootte > MAX_GT7_BYTES) {
      huidigeLaag.removeChild(kopie)

      huidigeLaag = origineel.cloneNode(false) as Element

      huidigeLaag.appendChild(pad.cloneNode(true))

      aantalLagen++

      const nieuweGrootte = berekenGrootte(
        serializer.serializeToString(huidigeLaag)
      )

      // Eén vectorpad is te groot om los te gebruiken
      if (nieuweGrootte > MAX_GT7_BYTES) {
        return null
      }
    }
  }

  return aantalLagen
}

// PNG voorbereiden voor vectorisatie
function maakImageData(
  image: HTMLImageElement,
  maximaleResolutie: number
): ImageData {
  const schaal = Math.min(
    1,
    maximaleResolutie /
      Math.max(image.naturalWidth, image.naturalHeight)
  )

  const canvas = document.createElement('canvas')

  canvas.width = Math.max(
    1,
    Math.round(image.naturalWidth * schaal)
  )

  canvas.height = Math.max(
    1,
    Math.round(image.naturalHeight * schaal)
  )

  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('Canvas kon niet worden aangemaakt.')
  }

  context.drawImage(
    image,
    0,
    0,
    canvas.width,
    canvas.height
  )

  const imageData = context.getImageData(
    0,
    0,
    canvas.width,
    canvas.height
  )

  // Transparante pixelresten verwijderen
  const pixels = imageData.data
  const alphaThreshold = 128

  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < alphaThreshold) {
      pixels[i] = 0
      pixels[i + 1] = 0
      pixels[i + 2] = 0
      pixels[i + 3] = 0
    } else {
      pixels[i + 3] = 255
    }
  }

  return imageData
}

// Automatisch een geschikt kwaliteitsprofiel zoeken
export async function converteerNaarSvg(
  afbeeldingsUrl: string
): Promise<SvgResultaat> {
  const image = new Image()
  image.src = afbeeldingsUrl

  await image.decode()

  // Lokale VTracer-module laden
  const baseUrl = new URL(
    import.meta.env.BASE_URL,
    window.location.href
  )

  const moduleUrl = new URL(
    'vtracer/index.js',
    baseUrl
  ).href

  const { createVTracer } = (
    await import(/* @vite-ignore */ moduleUrl)
  ) as typeof import('vtracer-browser')

  const tracer = createVTracer()

  let besteResultaat: SvgResultaat | null = null

  try {
    // Alle kwaliteitsprofielen proberen
    for (const profiel of profielen) {
      console.log(`Conversieprofiel: ${profiel.naam}`)

      const imageData = maakImageData(
        image,
        profiel.resolutie
      )

      // Originele SVG genereren met VTracer
      const origineleSvg = await tracer.convertPixels(
        imageData.data,
        imageData.width,
        imageData.height,
        {
          clustering: 'color-cluster',
          hierarchical: 'stacked',
          mode: 'spline',

          cornerThreshold: 60,
          lengthThreshold: 4,
          spliceThreshold: 45,
          optimize: 1,

          ...profiel.instellingen,
        }
      )

      // Eerst originele SVG proberen, daarna optimaliseren
      // null = originele SVG
      // 1 = coördinaten met één decimaal
      // 0 = gehele coördinaten
      for (const precisie of [null, 1, 0] as const) {
        let svg = origineleSvg
        let profielNaam = profiel.naam

        if (precisie !== null) {
          try {
            const optimalisatie = optimize(
              origineleSvg,
              {
                multipass: true,
                plugins: [
                  {
                    name: 'convertPathData',
                    params: {
                      floatPrecision: precisie,
                      applyTransforms: false,
                    },
                  },
                  'convertColors',
                ],
              }
            )

            svg = optimalisatie.data

            profielNaam =
              `${profiel.naam} (SVG-optimalisatie ${precisie})`
          } catch (error) {
            console.warn(
              'SVG-optimalisatie mislukt:',
              error
            )

            continue
          }
        }

        // SVG controleren
        const parser = new DOMParser()

        const documentSvg = parser.parseFromString(
          svg,
          'image/svg+xml'
        )

        if (documentSvg.querySelector('parsererror')) {
          continue
        }

        const svgElement = documentSvg.documentElement

        svgElement.setAttribute('version', '1.1')

        // Canvasafmetingen behouden
        if (!svgElement.hasAttribute('viewBox')) {
          svgElement.setAttribute(
            'viewBox',
            `0 0 ${imageData.width} ${imageData.height}`
          )
        }

        // Onzichtbare vectorpaden verwijderen
        svgElement.querySelectorAll('path').forEach((pad) => {
          if (
            pad.getAttribute('opacity') === '0' ||
            pad.getAttribute('fill-opacity') === '0'
          ) {
            pad.remove()
          }
        })

        const aantalPaden =
          svgElement.querySelectorAll('path').length

        if (aantalPaden === 0) {
          continue
        }

        const definitieveSvg =
          new XMLSerializer().serializeToString(
            svgElement
          )

        const grootte =
          berekenGrootte(definitieveSvg)

        const aantalLagen =
          berekenAantalLagen(svgElement)

        const resultaat: SvgResultaat = {
          svg: definitieveSvg,
          url:
            'data:image/svg+xml;charset=utf-8,' +
            encodeURIComponent(definitieveSvg),
          grootte,
          aantalPaden,
          aantalLagen,
          profiel: profielNaam,
        }

        // Conversieresultaten in de browserconsole tonen
        console.log({
          profiel: profielNaam,
          grootte: grootte / 1000,
          aantalPaden,
          aantalLagen,
        })

        // Kleinste geldige resultaat onthouden
        if (
          !besteResultaat ||
          resultaat.grootte < besteResultaat.grootte
        ) {
          besteResultaat = resultaat
        }

        // Stoppen zodra maximaal tien lagen nodig zijn
        if (
          aantalLagen !== null &&
          aantalLagen <= MAX_LAGEN
        ) {
          return resultaat
        }
      }
    }

    // Kleinste resultaat tonen indien het doel niet haalbaar is
    if (besteResultaat) {
      return besteResultaat
    }

    throw new Error('Geen geldig SVG-resultaat gevonden.')
  } finally {
    // Worker beëindigen en geheugen vrijgeven
    tracer.terminate()
  }
}