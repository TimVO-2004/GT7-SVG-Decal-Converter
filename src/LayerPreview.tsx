import { useState } from 'react'
import JSZip from 'jszip'
import type { SvgLaag } from './splitter'
import Icon from './Icon'
import { translations, errorKey, formatKB, formatNumber } from './translations'
import type { Language, MessageKey } from './translations'
import './LayerPreview.css'

interface LayerPreviewProps {
  language: Language
  lagen: SvgLaag[]
  zichtbareLagen: number[]
  onShowAll: () => void
  onHideAll: () => void
  onSelect: (nummer: number) => void
  onToggle: (nummer: number) => void
  canGenerate: boolean
  onGenerate: () => void
  maxLagen: number
  bestandsNaam: string
  busy: boolean
}

const MAX_GT7_BYTES = 15000

function downloadBestand(blob: Blob, bestandsNaam: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = bestandsNaam
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}

function LayerPreview({
  language, lagen, zichtbareLagen, onShowAll, onHideAll, onSelect,
  onToggle, canGenerate, onGenerate, maxLagen, bestandsNaam, busy,
}: LayerPreviewProps) {
  const [exporteren, setExporteren] = useState(false)
  const [exportFout, setExportFout] = useState<{ key: MessageKey, lagen: SvgLaag[] } | null>(null)
  const t = translations[language]
  const foutmelding = exportFout?.lagen === lagen ? exportFout.key : null

  const basisNaam = bestandsNaam
    .replace(/\.png$/i, '')
    .replace(/[<>:"/\\|?*]+/g, '_')
    .trim()
    .replace(/\.+$/g, '') || 'decal'

  function maakLaagNaam(nummer: number): string {
    return `${basisNaam}_${String(nummer).padStart(2, '0')}.svg`
  }

  function downloadLaag(laag: SvgLaag) {
    setExportFout(null)
    try {
      const blob = new Blob([laag.svg], { type: 'image/svg+xml;charset=utf-8' })
      if (blob.size > MAX_GT7_BYTES) {
        setExportFout({ key: 'oversizedLayer', lagen })
        return
      }
      downloadBestand(blob, maakLaagNaam(laag.nummer))
    } catch (error) {
      setExportFout({ key: errorKey(error, 'downloadFailed'), lagen })
    }
  }

  async function downloadZip() {
    if (!lagen.length || exporteren || busy) return
    setExportFout(null)
    setExporteren(true)
    try {
      if (lagen.length > maxLagen) {
        setExportFout({ key: 'tooManyLayers', lagen })
        return
      }

      // De oorspronkelijke SVG's worden zonder inhoudelijke wijzigingen geëxporteerd.
      const zip = new JSZip()
      const encoder = new TextEncoder()
      for (const laag of lagen) {
        if (encoder.encode(laag.svg).length > MAX_GT7_BYTES) {
          setExportFout({ key: 'oversizedLayer', lagen })
          return
        }
        zip.file(maakLaagNaam(laag.nummer), laag.svg)
      }
      const zipBestand = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' })
      downloadBestand(zipBestand, `${basisNaam}.zip`)
    } catch (error) {
      setExportFout({ key: errorKey(error, 'zipFailed'), lagen })
    } finally {
      setExporteren(false)
    }
  }

  const totaleGrootte = lagen.reduce((totaal, laag) => totaal + laag.grootte, 0)
  const volledigZichtbaar = lagen.length > 0 && zichtbareLagen.length === lagen.length

  return (
    <section className="layers-panel panel">
      <div className="layers-header">
        <div className="layers-title">
          <div className="layers-icon"><Icon name="layers" size={16} /></div>
          <div>
            <h2>{t.layers}</h2>
            <span>{lagen.length} / {maxLagen}
              {lagen.length > 0 ? ` · ${formatKB(totaleGrootte, language)}` : ''}
            </span>
          </div>
        </div>
        <div className="layer-actions">
          {canGenerate && <button className="combined-button" onClick={onGenerate}>{t.generate}</button>}
          <button className={`combined-button ${volledigZichtbaar ? 'active' : ''}`}
            disabled={!lagen.length || busy}
            aria-pressed={volledigZichtbaar}
            onClick={onShowAll}>{t.showAll}</button>
          <button className="combined-button" disabled={!zichtbareLagen.length || busy}
            onClick={onHideAll}>{t.hideAll}</button>
          <button className="download-all" disabled={!lagen.length || exporteren || busy}
            onClick={() => void downloadZip()}>
            <Icon name="download" size={15} />
            {exporteren ? t.exporting : t.downloadZip}
          </button>
        </div>
      </div>

      <div className="layer-strip">
        {lagen.map(laag => {
          const label = `${t.layer} ${String(laag.nummer).padStart(2, '0')}`
          const zichtbaar = zichtbareLagen.includes(laag.nummer)
          const solo = zichtbaar && zichtbareLagen.length === 1
          return (
            <div className={`layer-card ${solo ? 'selected' : ''}`} key={laag.nummer}>
              <button type="button" className="layer-preview checker" onClick={() => onSelect(laag.nummer)}
                disabled={busy} aria-label={`${t.selectLayer}: ${label}`}
                aria-pressed={solo}
                title={`${label} · ${formatKB(laag.grootte, language)} · ${t.paths}: ${formatNumber(laag.aantalPaden, language)}`}>
                <img alt="" className={!zichtbaar ? 'muted' : ''} src={laag.url} />
                <span className="layer-number">{String(laag.nummer).padStart(2, '0')}</span>
              </button>
              <div className="layer-info">
                <label className="layer-visibility" title={t.visibility}>
                  <input type="checkbox" checked={zichtbaar} disabled={busy}
                    aria-label={`${label}: ${t.visibility}`} onChange={() => onToggle(laag.nummer)} />
                  <small>{formatKB(laag.grootte, language)}</small>
                </label>
                <button className="mini-download" type="button" title={`${t.downloadSvg}: ${label}`}
                  aria-label={`${t.downloadSvg}: ${label}`}
                  disabled={exporteren || busy} onClick={() => downloadLaag(laag)}>
                  <Icon name="download" size={13} />
                </button>
              </div>
            </div>
          )
        })}
        {Array.from({ length: Math.max(0, maxLagen - lagen.length) }).map((_, index) =>
          <div className="layer-card empty-layer" key={`empty-${index}`} aria-hidden="true" />)}
      </div>
      <p className={`layer-note ${foutmelding ? 'layer-error' : ''}`}
        role={foutmelding ? 'alert' : undefined}>
        {foutmelding ? t[foutmelding] : lagen.length ? t.order : ''}
      </p>
    </section>
  )
}

export default LayerPreview
