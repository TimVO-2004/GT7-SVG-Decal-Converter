import { useEffect, useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { converteerNaarSvg } from './vectorizer'
import type { SvgResultaat } from './vectorizer'
import { splitsSvg } from './splitter'
import type { SvgLaag } from './splitter'
import LayerPreview from './LayerPreview'
import Icon from './Icon'
import {
  translations,
  errorKey,
  formatKB,
  formatNumber,
  formatProfile,
} from './translations'
import type { Language, MessageKey } from './translations'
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

function getInitialLanguage(): Language {
  try {
    const stored = localStorage.getItem('gt7-language')
    if (stored === 'nl' || stored === 'en') return stored
  } catch {
    // De app blijft werken wanneer browseropslag niet beschikbaar is.
  }
  return navigator.language.toLowerCase().startsWith('nl') ? 'nl' : 'en'
}

function App() {
  const [language, setLanguage] = useState<Language>(getInitialLanguage)
  const [afbeelding, setAfbeelding] = useState<PngAfbeelding | null>(null)
  const [resultaat, setResultaat] = useState<SvgResultaat | null>(null)
  const [lagen, setLagen] = useState<SvgLaag[]>([])
  const [zichtbareLagen, setZichtbareLagen] = useState<number[]>([])
  const [foutmelding, setFoutmelding] = useState<MessageKey | null>(null)
  const [laagFout, setLaagFout] = useState<MessageKey | null>(null)
  const [laden, setLaden] = useState(false)
  const [slepen, setSlepen] = useState(false)
  const [converteren, setConverteren] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const bezig = laden || converteren
  const t = translations[language]

  useEffect(() => {
    document.documentElement.lang = language
    try {
      localStorage.setItem('gt7-language', language)
    } catch {
      // De taal kan nog steeds tijdens deze sessie worden gewijzigd.
    }
  }, [language])

  function wisConversie() {
    setResultaat(null)
    setLagen([])
    setZichtbareLagen([])
    setLaagFout(null)
  }

  // Behoud de oorspronkelijke PNG-validatie en lossless bestandspreview.
  async function importeerBestand(bestand: File) {
    if (bezig) return
    setFoutmelding(null)
    if (!bestand.name.toLowerCase().endsWith('.png')) {
      setFoutmelding('invalidType')
      return
    }

    setLaden(true)
    try {
      const bytes = new Uint8Array(await bestand.slice(0, 8).arrayBuffer())
      const pngSignature = [137, 80, 78, 71, 13, 10, 26, 10]
      if (!pngSignature.every((byte, index) => bytes[index] === byte)) {
        setFoutmelding('invalidPng')
        return
      }

      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = reject
        reader.readAsDataURL(bestand)
      })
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
      wisConversie()
    } catch (error) {
      setFoutmelding(errorKey(error, 'openFailed'))
    } finally {
      setLaden(false)
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setSlepen(false)
    const bestand = event.dataTransfer.files[0]
    if (bestand) void importeerBestand(bestand)
  }

  function verwijderAfbeelding() {
    if (bezig) return
    setAfbeelding(null)
    wisConversie()
    setFoutmelding(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  // Gebruik de bestaande splitsfunctie en controleer de werkelijke laaglimiet.
  function genereerLagen(conversie: SvgResultaat) {
    if (conversie.aantalLagen === null || conversie.aantalLagen < 1 ||
        conversie.aantalLagen > MAX_LAGEN) return

    setLaagFout(null)
    setLagen([])
    setZichtbareLagen([])
    try {
      const nieuweLagen = splitsSvg(conversie.svg, MAX_LAGEN)
      if (nieuweLagen.length !== conversie.aantalLagen) {
        setLaagFout('countMismatch')
        return
      }
      setLagen(nieuweLagen)
      setZichtbareLagen(nieuweLagen.map(laag => laag.nummer))
    } catch (error) {
      setLaagFout(errorKey(error, 'splitFailed'))
    }
  }

  async function startConversie() {
    if (!afbeelding || bezig) return
    setFoutmelding(null)
    setConverteren(true)
    wisConversie()
    try {
      // De bestaande VTracer- en SVGO-conversie blijft ongewijzigd.
      // Geen gesimuleerde voortgang of vaste voorbeeldresultaten.
      const geconverteerd = await converteerNaarSvg(afbeelding.url)
      setResultaat(geconverteerd)
      genereerLagen(geconverteerd)
    } catch (error) {
      setFoutmelding(errorKey(error, 'conversionFailed'))
    } finally {
      setConverteren(false)
    }
  }

  function wisselZichtbaarheid(nummer: number) {
    setZichtbareLagen(vorige => vorige.includes(nummer)
      ? vorige.filter(laag => laag !== nummer)
      : [...vorige, nummer])
  }

  const geschikt = resultaat !== null &&
    resultaat.aantalLagen !== null &&
    resultaat.aantalLagen > 0 &&
    resultaat.aantalLagen <= MAX_LAGEN

  const statusKey: MessageKey = !resultaat ? 'limit'
    : lagen.length > 0 ? 'success'
    : resultaat.aantalLagen === null ? 'optimizeMore'
    : resultaat.aantalLagen > MAX_LAGEN ? 'tooMany'
    : resultaat.grootte <= MAX_GT7_BYTES && resultaat.aantalLagen === 1
      ? 'singleDecal' : 'withinBudget'

  const svgTitle = lagen.length > 0
    ? zichtbareLagen.length === 1
      ? `${t.layer} ${String(zichtbareLagen[0]).padStart(2, '0')}`
      : t.combinedPreview
    : t.optimized

  const profile = resultaat ? formatProfile(resultaat.profiel, language) : '—'
  const zichtbareSvgLagen = lagen.filter(laag => zichtbareLagen.includes(laag.nummer))
  const previewGrootte = lagen.length > 0
    ? zichtbareSvgLagen.reduce((totaal, laag) => totaal + laag.grootte, 0)
    : resultaat?.grootte ?? 0
  const previewPaden = lagen.length > 0
    ? zichtbareSvgLagen.reduce((totaal, laag) => totaal + laag.aantalPaden, 0)
    : resultaat?.aantalPaden ?? 0

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span>GT7</span>
          <span className="brand-subtitle">SVG Decal Converter</span>
        </div>
        <div className="language-switch" role="group" aria-label={t.language}>
          <button type="button" lang="nl" aria-pressed={language === 'nl'}
            onClick={() => setLanguage('nl')}>NL</button>
          <button type="button" lang="en" aria-pressed={language === 'en'}
            onClick={() => setLanguage('en')}>EN</button>
        </div>
      </header>

      <main className="workspace">
        <aside className="sidebar panel">
          <div className="section-heading">
            <h1>{t.upload}</h1>
          </div>

          <div className={`dropzone ${slepen ? 'is-dragging' : ''}`}
            onDragOver={event => {
              event.preventDefault()
              if (!bezig) setSlepen(true)
            }}
            onDragLeave={() => setSlepen(false)}
            onDrop={handleDrop}>
            <input ref={inputRef} type="file" accept=".png,image/png" hidden
              disabled={bezig}
              onChange={event => {
                const bestand = event.target.files?.[0]
                if (bestand) void importeerBestand(bestand)
                event.target.value = ''
              }} />
            <button type="button" className="dropzone-trigger" disabled={bezig}
              onClick={() => inputRef.current?.click()}>
              <span className="drop-icon"><Icon name="upload" size={19} /></span>
              <span>
                <strong>{laden ? t.loading : afbeelding ? t.replace : t.drop}</strong>
                <span>{afbeelding ? t.chooseOther : t.browse}</span>
              </span>
            </button>
          </div>

          <div className="file-card">
            <div className="file-thumb checker">
              {afbeelding ? <img alt="" src={afbeelding.url} />
                : <Icon name="image" size={20} />}
            </div>
            <div className="file-copy">
              <strong title={afbeelding?.naam}>{afbeelding?.naam ?? t.noFile}</strong>
              <span>{afbeelding
                ? `${afbeelding.breedte} × ${afbeelding.hoogte} px · ${formatKB(afbeelding.grootte, language)}`
                : '—'}</span>
            </div>
            {afbeelding && <span className="file-valid"><Icon name="check" size={13} /></span>}
          </div>

          <div className="control-block">
            <strong>{t.autoQuality}</strong>
            <p>{t.qualityDescription}</p>
          </div>

          <div className="actions">
            <button className="primary-button" disabled={!afbeelding || bezig}
              onClick={() => void startConversie()}>
              <Icon name={converteren ? 'refresh' : 'spark'} />
              {converteren ? t.converting : resultaat ? t.reconvert : t.convert}
            </button>
            <button className="icon-button danger" disabled={!afbeelding || bezig}
              aria-label={t.remove} title={t.remove} onClick={verwijderAfbeelding}>
              <Icon name="trash" />
            </button>
          </div>

          {foutmelding && <p className="error" role="alert">{t[foutmelding]}</p>}

          <div className="stats">
            <div><span>{t.svgSize}</span><strong>
              {resultaat ? formatKB(resultaat.grootte, language) : '—'}
            </strong></div>
            <div><span>{t.paths}</span><strong>
              {resultaat ? formatNumber(resultaat.aantalPaden, language) : '—'}
            </strong></div>
            <div><span>{t.requiredLayers}</span><strong className="accent-text">
              {resultaat ? resultaat.aantalLagen ?? '—' : '—'}{resultaat?.aantalLagen != null ? ' / 10' : ''}
            </strong></div>
            <div><span>{t.svgFormat}</span><strong>{resultaat ? 'SVG 1.1' : '—'}</strong></div>
          </div>

          <div className="profile-card">
            <span>{t.profile}</span>
            <strong title={profile}>{profile}</strong>
          </div>

          {laagFout && <p className="error" role="alert">{t[laagFout]}</p>}

          <div className={`limit-note ${resultaat
            ? (!geschikt || laagFout ? 'warning' : 'success') : 'neutral'}`}
            role="status">
            <Icon name="info" size={15} />
            <span>{t[laagFout ? 'optimizeMore' : statusKey]}</span>
          </div>
        </aside>

        <section className="preview-panel panel">
          <div className="panel-toolbar">
            <h2>{t.preview}</h2>
          </div>
          <div className="preview-grid">
            <Preview title={t.original} meta={afbeelding ? formatKB(afbeelding.grootte, language) : ''}
              urls={afbeelding ? [afbeelding.url] : []} emptyText={t.uploadFirst}
              fitLabel={t.fit} />
            <Preview title={svgTitle} converted
              meta={resultaat && previewGrootte > 0
                ? `${formatKB(previewGrootte, language)} · ${formatNumber(previewPaden, language)} ${t.paths.toLowerCase()}` : ''}
              urls={lagen.length > 0
                ? zichtbareSvgLagen.map(laag => laag.url)
                : resultaat ? [resultaat.url] : []}
              emptyText={converteren ? t.converting : lagen.length > 0
                ? t.noVisibleLayers : t.convertFirst}
              busy={converteren} fitLabel={t.fit} />
          </div>
        </section>

        <LayerPreview language={language} lagen={lagen}
          zichtbareLagen={zichtbareLagen} onShowAll={() => setZichtbareLagen(lagen.map(laag => laag.nummer))}
          onHideAll={() => setZichtbareLagen([])} onSelect={nummer => setZichtbareLagen([nummer])}
          onToggle={wisselZichtbaarheid} canGenerate={geschikt && !lagen.length && !bezig}
          onGenerate={() => { if (resultaat) genereerLagen(resultaat) }}
          bestandsNaam={afbeelding?.naam ?? 'decal.png'} maxLagen={MAX_LAGEN}
          busy={bezig} />
      </main>
    </div>
  )
}

interface PreviewProps {
  title: string
  meta: string
  urls: string[]
  emptyText: string
  fitLabel: string
  converted?: boolean
  busy?: boolean
}

function Preview({ title, meta, urls, emptyText, fitLabel, converted, busy }: PreviewProps) {
  return (
    <article className="preview-card">
      <div className="preview-header">
        <div className="preview-label">
          <span className={converted ? 'vector-dot' : 'original-dot'} />
          <strong>{title}</strong>
        </div>
        <span>{meta}</span>
      </div>
      <div className="preview-canvas checker" aria-busy={busy || undefined}>
        {urls.length > 0 ? (
          <div className="preview-stack" role="img" aria-label={title}>
            {urls.map((url, index) => <img src={url} alt="" key={index} />)}
          </div>
        ) : (
          <div className="preview-empty">
            <Icon name={busy ? 'refresh' : converted ? 'spark' : 'image'} size={24} />
            <span role={busy ? 'status' : undefined}>{emptyText}</span>
          </div>
        )}
        {!!urls.length && <span className="zoom-badge">
          <Icon name="zoom" size={13} />{fitLabel}
        </span>}
      </div>
    </article>
  )
}

export default App
