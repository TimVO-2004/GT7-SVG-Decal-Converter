import { useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { converteerNaarSvg } from './vectorizer'
import type { SvgResultaat } from './vectorizer'
import LayerPreview from './LayerPreview'
import './App.css'

interface PngAfbeelding {
  naam: string
  grootte: number
  breedte: number
  hoogte: number
  url: string
}

const MAX_GT7_BYTES = 15000
const MAX_LAGEN = 10

function App() {
  const [afbeelding, setAfbeelding] =
    useState<PngAfbeelding | null>(null)

  const [resultaat, setResultaat] =
    useState<SvgResultaat | null>(null)

  const [foutmelding, setFoutmelding] =
    useState('')

  const [laden, setLaden] = useState(false)
  const [slepen, setSlepen] = useState(false)
  const [converteren, setConverteren] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)

  const bezig = laden || converteren

  // PNG-bestand controleren en inladen
  async function importeerBestand(bestand: File) {
    if (bezig) return

    setFoutmelding('')

    if (!bestand.name.toLowerCase().endsWith('.png')) {
      setFoutmelding('Selecteer een PNG-bestand.')
      return
    }

    setLaden(true)

    try {
      const bytes = new Uint8Array(
        await bestand.slice(0, 8).arrayBuffer()
      )

      const pngSignature = [
        137, 80, 78, 71, 13, 10, 26, 10
      ]

      const geldig = pngSignature.every(
        (byte, index) => bytes[index] === byte
      )

      if (!geldig) {
        throw new Error('Dit is geen geldig PNG-bestand.')
      }

      const url = await new Promise<string>(
        (resolve, reject) => {
          const reader = new FileReader()

          reader.onload = () => {
            resolve(reader.result as string)
          }

          reader.onerror = reject
          reader.readAsDataURL(bestand)
        }
      )

      const image = new Image()
      image.src = url

      await image.decode()

      setAfbeelding({
        naam: bestand.name,
        grootte: bestand.size,
        breedte: image.naturalWidth,
        hoogte: image.naturalHeight,
        url,
      })

      setResultaat(null)
    } catch (error) {
      setFoutmelding(
        error instanceof Error
          ? error.message
          : 'Het bestand kon niet worden geopend.'
      )
    } finally {
      setLaden(false)
    }
  }

  // Drag-and-drop verwerken
  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setSlepen(false)

    const bestand = event.dataTransfer.files[0]

    if (bestand) {
      void importeerBestand(bestand)
    }
  }

  // Afbeelding verwijderen
  function verwijderAfbeelding() {
    setAfbeelding(null)
    setResultaat(null)
    setFoutmelding('')

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  // PNG omzetten naar SVG
  async function startConversie() {
    if (!afbeelding || bezig) return

    setFoutmelding('')
    setConverteren(true)
    setResultaat(null)

    try {
      const geconverteerd = await converteerNaarSvg(
        afbeelding.url
      )

      setResultaat(geconverteerd)
    } catch (error) {
      setFoutmelding(
        error instanceof Error
          ? error.message
          : 'Conversie mislukt.'
      )
    } finally {
      setConverteren(false)
    }
  }

  return (
    <div className="app">
      {/* Hoofding */}
      <header className="header">
        <div>
          <h1>GT7 Decal Converter</h1>
          <p>PNG naar GT7-compatibele SVG</p>
        </div>

        <div className="header-limit">
          <span>Decallagen</span>
          <strong>Max. {MAX_LAGEN}</strong>
        </div>
      </header>

      <main className="workspace">
        {/* Importeren */}
        <section className="panel import-panel">
          <h2>Afbeelding importeren</h2>

          <div
            className={`upload-zone ${slepen ? 'dragging' : ''}`}
            onDragOver={(event) => {
              event.preventDefault()

              if (!bezig) {
                setSlepen(true)
              }
            }}
            onDragLeave={() => setSlepen(false)}
            onDrop={handleDrop}
          >
            <p>Sleep je PNG hierheen</p>
            <span>PNG-bestanden</span>

            <input
              ref={inputRef}
              type="file"
              accept=".png,image/png"
              hidden
              disabled={bezig}
              onChange={(event) => {
                const bestand = event.target.files?.[0]

                if (bestand) {
                  void importeerBestand(bestand)
                }

                event.target.value = ''
              }}
            />

            <button
              onClick={() => inputRef.current?.click()}
              disabled={bezig}
            >
              {laden ? 'Bezig met laden...' : 'Selecteer PNG'}
            </button>
          </div>

          {foutmelding && (
            <p className="error" role="alert">
              {foutmelding}
            </p>
          )}

          {afbeelding && (
            <div className="file-info">
              <h3>Bestandsinformatie</h3>

              <dl className="file-meta">
                <div>
                  <dt>Bestandsnaam</dt>
                  <dd>{afbeelding.naam}</dd>
                </div>

                <div>
                  <dt>Bestandsgrootte</dt>
                  <dd>
                    {(afbeelding.grootte / 1000).toFixed(2)} KB
                  </dd>
                </div>

                <div>
                  <dt>Resolutie</dt>
                  <dd>
                    {afbeelding.breedte} × {afbeelding.hoogte} px
                  </dd>
                </div>

                <div>
                  <dt>Formaat</dt>
                  <dd>PNG</dd>
                </div>
              </dl>
            </div>
          )}

          <div className="import-actions">
            <button
              className="convert-button"
              onClick={startConversie}
              disabled={!afbeelding || bezig}
            >
              {converteren
                ? 'Bezig met converteren...'
                : 'Converteer naar SVG'}
            </button>

            {afbeelding && (
              <button
                className="remove-button"
                onClick={verwijderAfbeelding}
                disabled={bezig}
              >
                Afbeelding verwijderen
              </button>
            )}
          </div>
        </section>

        {/* Afbeeldingen vergelijken */}
        <section className="panel comparison-panel">
          <h2>Afbeeldingen vergelijken</h2>

          <div className="comparison">
            <div className="comparison-item">
              <h3>Originele PNG</h3>

              <div className="preview">
                {afbeelding ? (
                  <img
                    src={afbeelding.url}
                    alt="Originele PNG"
                  />
                ) : (
                  <p>Geen afbeelding geselecteerd</p>
                )}
              </div>
            </div>

            <div className="comparison-item">
              <h3>Geconverteerde SVG</h3>

              <div className="preview">
                {converteren ? (
                  <p>Bezig met vectoriseren...</p>
                ) : resultaat ? (
                  <img
                    src={resultaat.url}
                    alt="Geconverteerde SVG"
                  />
                ) : (
                  <p>Nog geen SVG gegenereerd</p>
                )}
              </div>
            </div>
          </div>

          {/* Compacte conversiestatistieken */}
          {resultaat && (
            <div className="result-info">
              <h3>Conversieresultaat</h3>

              <div className="metrics-grid">
                <div className="metric">
                  <span>Bestandsgrootte</span>
                  <strong>
                    {(resultaat.grootte / 1000).toFixed(2)} KB
                  </strong>
                </div>

                <div className="metric">
                  <span>Vectorpaden</span>
                  <strong>{resultaat.aantalPaden}</strong>
                </div>

                <div className="metric">
                  <span>Formaat</span>
                  <strong>SVG 1.1</strong>
                </div>

                <div className="metric">
                  <span>Benodigde lagen</span>
                  <strong>
                    {resultaat.aantalLagen === null
                      ? 'Te groot'
                      : `${resultaat.aantalLagen} / ${MAX_LAGEN}`}
                  </strong>
                </div>
              </div>

              <div className="result-profile">
                <span>Kwaliteitsprofiel</span>
                <strong>{resultaat.profiel}</strong>
              </div>

              <div
                className={
                  resultaat.aantalLagen !== null &&
                  resultaat.aantalLagen <= MAX_LAGEN
                    ? 'status-success'
                    : 'status-warning'
                }
              >
                {resultaat.grootte <= MAX_GT7_BYTES &&
                resultaat.aantalLagen === 1
                  ? 'Geschikt voor één decal qua grootte'
                  : resultaat.aantalLagen === null
                    ? 'Verdere optimalisatie nodig'
                    : resultaat.aantalLagen <= MAX_LAGEN
                      ? `Past binnen het budget van ${MAX_LAGEN} lagen`
                      : `Meer dan ${MAX_LAGEN} lagen nodig`}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Afzonderlijke decallagen */}
      {resultaat && (
        <LayerPreview
          svg={resultaat.svg}
          verwachtAantal={resultaat.aantalLagen}
          maxLagen={MAX_LAGEN}
          bestandsNaam={afbeelding?.naam ?? 'decal.png'}
        />
      )}
    </div>
  )
}

export default App