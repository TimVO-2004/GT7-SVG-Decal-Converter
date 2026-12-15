import { useState } from 'react'
import JSZip from 'jszip'
import { splitsSvg } from './splitter'
import type { SvgLaag } from './splitter'
import './LayerPreview.css'

interface LayerPreviewProps {
  svg: string
  verwachtAantal: number | null
  maxLagen: number
  bestandsNaam?: string
}

// Bestand downloaden via de browser
function downloadBestand(
  blob: Blob,
  bestandsNaam: string
) {
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')

  link.href = url
  link.download = bestandsNaam

  document.body.appendChild(link)
  link.click()
  link.remove()

  window.setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 30000)
}

function LayerPreview({
  svg,
  verwachtAantal,
  maxLagen,
  bestandsNaam = 'decal.png',
}: LayerPreviewProps) {
  const [lagen, setLagen] = useState<SvgLaag[]>([])

  const [zichtbareLagen, setZichtbareLagen] =
    useState<number[]>([])

  const [foutmelding, setFoutmelding] =
    useState('')

  const [exporteren, setExporteren] =
    useState(false)

  const geschikt =
    verwachtAantal !== null &&
    verwachtAantal > 0 &&
    verwachtAantal <= maxLagen

  // Originele bestandsnaam geschikt maken voor export
  const basisNaam =
    bestandsNaam
      .replace(/\.png$/i, '')
      .replace(/[<>:"/\\|?*]+/g, '_')
      .trim()
      .replace(/\.+$/g, '') || 'decal'

  // SVG daadwerkelijk opsplitsen
  function genereerLagen() {
    setFoutmelding('')
    setLagen([])
    setZichtbareLagen([])

    try {
      const nieuweLagen = splitsSvg(svg, maxLagen)

      if (nieuweLagen.length !== verwachtAantal) {
        throw new Error(
          'Het aantal lagen wijkt af van de proefverdeling.'
        )
      }

      setLagen(nieuweLagen)

      // Alle lagen standaard zichtbaar maken
      setZichtbareLagen(
        nieuweLagen.map((laag) => laag.nummer)
      )
    } catch (error) {
      setFoutmelding(
        error instanceof Error
          ? error.message
          : 'Opsplitsen mislukt.'
      )
    }
  }

  // Zichtbaarheid van een laag aanpassen
  function wisselZichtbaarheid(nummer: number) {
    setZichtbareLagen((vorige) =>
      vorige.includes(nummer)
        ? vorige.filter((laag) => laag !== nummer)
        : [...vorige, nummer]
    )
  }

  // Bestandsnaam met laagnummer genereren
  function maakLaagNaam(nummer: number): string {
    return (
      `${basisNaam}_` +
      `${String(nummer).padStart(2, '0')}.svg`
    )
  }

  // Eén SVG-laag downloaden
  function downloadLaag(laag: SvgLaag) {
    setFoutmelding('')

    try {
      const blob = new Blob([laag.svg], {
        type: 'image/svg+xml;charset=utf-8',
      })

      if (blob.size > 15000) {
        throw new Error(
          `Laag ${laag.nummer} is groter dan 15 KB.`
        )
      }

      downloadBestand(
        blob,
        maakLaagNaam(laag.nummer)
      )
    } catch (error) {
      setFoutmelding(
        error instanceof Error
          ? error.message
          : 'Download mislukt.'
      )
    }
  }

  // Alle SVG-lagen als ZIP downloaden
  async function downloadZip() {
    if (lagen.length === 0 || exporteren) return

    setFoutmelding('')
    setExporteren(true)

    try {
      if (lagen.length > maxLagen) {
        throw new Error(
          'Het maximale aantal lagen is overschreden.'
        )
      }

      const zip = new JSZip()
      const encoder = new TextEncoder()

      for (const laag of lagen) {
        // Laatste bestandsgroottecontrole
        const grootte =
          encoder.encode(laag.svg).length

        if (grootte > 15000) {
          throw new Error(
            `Laag ${laag.nummer} is groter dan 15 KB.`
          )
        }

        zip.file(
          maakLaagNaam(laag.nummer),
          laag.svg
        )
      }

      const zipBestand = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
      })

      downloadBestand(
        zipBestand,
        `${basisNaam}.zip`
      )
    } catch (error) {
      setFoutmelding(
        error instanceof Error
          ? error.message
          : 'ZIP-export mislukt.'
      )
    } finally {
      setExporteren(false)
    }
  }

  const totaleGrootte = lagen.reduce(
    (totaal, laag) => totaal + laag.grootte,
    0
  )

  return (
    <section className="panel layer-panel">
      <div className="layer-header">
        <h2>GT7-decallagen</h2>

        <div className="layer-actions">
          <button
            onClick={genereerLagen}
            disabled={!geschikt || exporteren}
          >
            Genereer lagen
          </button>

          {lagen.length > 0 && (
            <button
              className="zip-button"
              onClick={downloadZip}
              disabled={exporteren}
            >
              {exporteren
                ? 'Bezig met exporteren...'
                : 'Download ZIP'}
            </button>
          )}
        </div>
      </div>

      {!geschikt && (
        <p className="status-warning">
          Verdere optimalisatie nodig voordat de SVG
          kan worden opgesplitst.
        </p>
      )}

      {foutmelding && (
        <p className="error" role="alert">
          {foutmelding}
        </p>
      )}

      {lagen.length > 0 && (
        <>
          <div className="layer-summary">
            <div>
              <span>Aantal lagen</span>
              <strong>
                {lagen.length} / {maxLagen}
              </strong>
            </div>

            <div>
              <span>Totale bestandsgrootte van de SVG's</span>
              <strong>
                {(totaleGrootte / 1000).toFixed(2)} KB
              </strong>
            </div>

            <div>
              <span>Zichtbare lagen</span>
              <strong>
                {zichtbareLagen.length} / {lagen.length}
              </strong>
            </div>
          </div>

          {/* Gecombineerde preview */}
          <div className="combined-section">
            <h3>Gecombineerde preview</h3>

            <div
              className="combined-preview"
              role="img"
              aria-label="Gecombineerde SVG-lagen"
            >
              {lagen
                .filter((laag) =>
                  zichtbareLagen.includes(laag.nummer)
                )
                .map((laag) => (
                  <img
                    key={laag.nummer}
                    src={laag.url}
                    alt=""
                  />
                ))}
            </div>

            <div className="visibility-actions">
              <button
                onClick={() =>
                  setZichtbareLagen(
                    lagen.map((laag) => laag.nummer)
                  )
                }
                disabled={
                  zichtbareLagen.length === lagen.length
                }
              >
                Toon alle lagen
              </button>

              <button
                onClick={() => setZichtbareLagen([])}
                disabled={zichtbareLagen.length === 0}
              >
                Verberg alle lagen
              </button>
            </div>

            <p className="layer-placeholder">
              Plaats de lagen in GT7 in numerieke
              volgorde, beginnend met laag 1.
            </p>
          </div>

          {/* Individuele lagen */}
          <div className="layer-grid">
            {lagen.map((laag) => (
              <div
                className="layer-card"
                key={laag.nummer}
              >
                <div className="layer-card-header">
                  <h3>Laag {laag.nummer}</h3>
                  <span className="layer-valid">OK</span>
                </div>

                <div className="layer-preview">
                  <img
                    src={laag.url}
                    alt={`SVG-laag ${laag.nummer}`}
                  />
                </div>

                <div className="layer-details">
                  <span>Bestandsgrootte</span>

                  <strong>
                    {(laag.grootte / 1000).toFixed(2)} KB
                  </strong>

                  <span>Vectorpaden</span>

                  <strong>
                    {laag.aantalPaden}
                  </strong>
                </div>

                <div className="layer-progress">
                  <div
                    style={{
                      width:
                        `${(laag.grootte / 15000) * 100}%`,
                    }}
                  />
                </div>

                <label className="layer-visibility">
                  <input
                    type="checkbox"
                    checked={
                      zichtbareLagen.includes(
                        laag.nummer
                      )
                    }
                    onChange={() =>
                      wisselZichtbaarheid(laag.nummer)
                    }
                  />

                  Zichtbaar in preview
                </label>

                <button
                  className="layer-download"
                  onClick={() => downloadLaag(laag)}
                  disabled={exporteren}
                >
                  Download SVG
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {lagen.length === 0 && geschikt && (
        <p className="layer-placeholder">
          Genereer de afzonderlijke SVG-lagen om
          ze hier te bekijken.
        </p>
      )}
    </section>
  )
}

export default LayerPreview