import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  calculateGDSScore,
  GDS30,
  getGDSAdvice,
  interpretGDSScore,
  type GDSAdvice,
  type GDSAnswer,
} from './gds'
import {
  appendGDSResult,
  clearGDSResultHistory,
  loadGDSResultHistory,
  mergeGDSResultHistory,
  MAX_GDS_HISTORY_RECORDS,
  parseGDSResultRecords,
  type GDSResultRecord,
} from './gdsHistory'
import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces'
import './App.css'

const CONTACT_PREFERENCES_KEY = 'gds_contact_preferences'
const REPORT_DATA_PREFIX = 'GDS30_HISTORY_V1:'

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (character) => {
    const entities: Record<string, string> = {
      '<': '&lt;',
      '>': '&gt;',
      '&': '&amp;',
      "'": '&apos;',
      '"': '&quot;',
    }

    return entities[character]
  })
}

function createResultHistorySvg(entries: GDSResultRecord[]): string {
  const orderedEntries = [...entries].sort(
    (first, second) => Date.parse(first.timestamp) - Date.parse(second.timestamp),
  )
  const width = 640
  const height = 270
  const left = 44
  const right = 18
  const top = 18
  const bottom = 220
  const plotWidth = width - left - right
  const plotHeight = bottom - top
  const x = (index: number) =>
    orderedEntries.length === 1
      ? left + plotWidth / 2
      : left + (index / (orderedEntries.length - 1)) * plotWidth
  const y = (score: number) => bottom - (score / 30) * plotHeight
  const points = orderedEntries.map((entry, index) => `${x(index)},${y(entry.score)}`).join(' ')
  const labelStep = Math.max(1, Math.ceil((orderedEntries.length - 1) / 5))
  const guides = [0, 10, 20, 30].map((score) => (
    `<g><line x1="${left}" x2="${width - right}" y1="${y(score)}" y2="${y(score)}" stroke="#e0e8e4"/>` +
    `<text x="${left - 10}" y="${y(score) + 4}" text-anchor="end">${score}</text></g>`
  )).join('')
  const markers = orderedEntries.map((entry, index) => {
    const showLabel =
      index === 0 || index === orderedEntries.length - 1 || index % labelStep === 0
    const dateLabel = escapeXml(new Date(entry.timestamp).toLocaleDateString('pl-PL'))

    return (
      `<circle cx="${x(index)}" cy="${y(entry.score)}" r="5"><title>${entry.score}/30, ${dateLabel}</title></circle>` +
      (showLabel
        ? `<text x="${x(index)}" y="${height - 8}" text-anchor="middle" font-size="11">${dateLabel}</text>`
        : '')
    )
  }).join('')

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<g fill="#64736f" font-family="Roboto, sans-serif" font-size="12">${guides}</g>` +
    (orderedEntries.length > 1
      ? `<polyline points="${points}" fill="none" stroke="#237a66" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
      : '') +
    `<g fill="#237a66" stroke="#fff" stroke-width="2">${markers}</g></svg>`
  )
}

function chooseTwoRandomAdvice(advice: GDSAdvice[]): GDSAdvice[] {
  const shuffled = [...advice]

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const currentAdvice = shuffled[index]
    shuffled[index] = shuffled[swapIndex]
    shuffled[swapIndex] = currentAdvice
  }

  return shuffled.slice(0, 2)
}

function ResultHistoryChart({ entries }: { entries: GDSResultRecord[] }) {
  const orderedEntries = [...entries].sort(
    (first, second) => Date.parse(first.timestamp) - Date.parse(second.timestamp),
  )
  const width = 640
  const height = 270
  const left = 44
  const right = 18
  const top = 18
  const bottom = 220
  const plotWidth = width - left - right
  const plotHeight = bottom - top
  const x = (index: number) =>
    orderedEntries.length === 1
      ? left + plotWidth / 2
      : left + (index / (orderedEntries.length - 1)) * plotWidth
  const y = (score: number) => bottom - (score / 30) * plotHeight
  const points = orderedEntries.map((entry, index) => `${x(index)},${y(entry.score)}`).join(' ')
  const labelStep = Math.max(1, Math.ceil((orderedEntries.length - 1) / 5))

  return (
    <section className="history-card" aria-labelledby="history-title">
      <h2 id="history-title">Historia wyników GDS-30</h2>
      <p className="history-description">
        Zestawienie wyników z kolejnych pomiarów. Wyższa wartość oznacza większą liczbę
        odpowiedzi punktowanych zgodnie z algorytmem skali.
      </p>
      {entries.length === 1 && (
        <p className="history-hint">
          Zapisano jeden pomiar. Kolejne wyniki umożliwią obserwację zmian w czasie.
        </p>
      )}
      <svg
        className="history-chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Wykres historii wyników GDS-30, liczba pomiarów: ${orderedEntries.length}`}
      >
        {[0, 10, 20, 30].map((score) => (
          <g key={score}>
            <line x1={left} x2={width - right} y1={y(score)} y2={y(score)} />
            <text x={left - 10} y={y(score) + 4} textAnchor="end">{score}</text>
          </g>
        ))}
        {orderedEntries.length > 1 && <polyline points={points} />}
        {orderedEntries.map((entry, index) => {
          const labelIndex = index === 0 || index === orderedEntries.length - 1 || index % labelStep === 0
          const date = new Date(entry.timestamp)
          const dateLabel = date.toLocaleDateString('pl-PL')
          const dateTimeLabel = date.toLocaleString('pl-PL')

          return (
            <g key={`${entry.timestamp}-${index}`}>
              <circle cx={x(index)} cy={y(entry.score)} r="5">
                <title>{`Pomiar ${index + 1}: ${entry.score}/30, ${dateTimeLabel}`}</title>
              </circle>
              {labelIndex && (
                <text className="history-date" x={x(index)} y={height - 8} textAnchor="middle">
                  {dateLabel}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </section>
  )
}




function App() {
  const [startView, setStartView] = useState<'choice' | 'history' | 'questionnaire'>('choice')
  const [isPageLoading, setIsPageLoading] = useState(false)
  const pageTransitionTimeout = useRef<number | null>(null)
  const [answers, setAnswers] = useState<Record<number, GDSAnswer>>({})
  const [resultRecord, setResultRecord] = useState<GDSResultRecord | null>(null)
  const [pendingResult, setPendingResult] = useState<GDSResultRecord | null>(null)
  const [preferencesResult, setPreferencesResult] = useState<GDSResultRecord | null>(null)
  const saveResultDialog = useRef<HTMLDialogElement>(null)
  const clearHistoryDialog = useRef<HTMLDialogElement>(null)
  const [clearHistoryPending, setClearHistoryPending] = useState(false)
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [reminderRequested, setReminderRequested] = useState(false)
  const [phoneNumber, setPhoneNumber] = useState('')
  const [smsReminderRequested, setSmsReminderRequested] = useState(false)
  const [contactStatus, setContactStatus] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)
  const [reportError, setReportError] = useState<string | null>(null)
  const [historyStatus, setHistoryStatus] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)
  const [debugScore, setDebugScore] = useState('0')
  const [debugDate, setDebugDate] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  })
  const [history, setHistory] = useState(() => {
    try {
      return { entries: loadGDSResultHistory(), error: null as string | null }
    } catch {
      return {
        entries: [] as GDSResultRecord[],
        error: 'Nie można odczytać historii wyników zapisanej w pliku cookie.',
      }
    }
  })
  const answeredCount = Object.keys(answers).length
  const isComplete = answeredCount === GDS30.length
  const result = resultRecord?.score ?? null
  const recommendations = useMemo(() => {
    if (result === null) {
      return []
    }

    const category = getGDSAdvice(result)
    return category ? chooseTwoRandomAdvice(category.advice) : []
  }, [result])

  useEffect(() => {
    if (pendingResult !== null && saveResultDialog.current && !saveResultDialog.current.open) {
      saveResultDialog.current.showModal()
    }
  }, [pendingResult])

  useEffect(() => {
    if (clearHistoryPending && clearHistoryDialog.current && !clearHistoryDialog.current.open) {
      clearHistoryDialog.current.showModal()
    }
  }, [clearHistoryPending])

  useEffect(() => () => {
    if (pageTransitionTimeout.current !== null) {
      window.clearTimeout(pageTransitionTimeout.current)
    }
  }, [])

  function transitionPage(updatePage: () => void) {
    if (pageTransitionTimeout.current !== null) {
      return
    }

    setIsPageLoading(true)
    pageTransitionTimeout.current = window.setTimeout(() => {
      updatePage()
      pageTransitionTimeout.current = null
      setIsPageLoading(false)
    }, 400)
  }

  function saveResultToHistory(record: GDSResultRecord) {
    try {
      setHistory({ entries: appendGDSResult(record), error: null })
    } catch {
      setHistory((current) => ({
        entries: [...current.entries, record].slice(-MAX_GDS_HISTORY_RECORDS),
        error: 'Nie można zapisać historii wyników. Prosimy sprawdzić ustawienia plików cookie przeglądarki.',
      }))
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isComplete) {
      return
    }

    setPendingResult({ score: calculateGDSScore(answers), timestamp: new Date().toISOString() })
  }

  function handleDebugSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPendingResult({
      score: Number(debugScore),
      timestamp: new Date(`${debugDate}T12:00:00`).toISOString(),
    })
  }

  function completeResult(saveToCookie: boolean) {
    if (!pendingResult) {
      return
    }

    if (saveToCookie) {
      saveResultToHistory(pendingResult)
    }

    const completedResult = pendingResult
    setPendingResult(null)
    saveResultDialog.current?.close()
    transitionPage(() => setPreferencesResult(completedResult))
  }

  function continueToSummary() {
    if (!preferencesResult) {
      return
    }

    const completedResult = preferencesResult
    transitionPage(() => {
      setResultRecord(completedResult)
      setPreferencesResult(null)
    })
  }

  function handleContactSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const email = newsletterEmail.trim()
    const phone = phoneNumber.trim()

    if (!email && !phone) {
      setContactStatus({
        type: 'error',
        message: 'Prosimy podać adres e-mail lub numer telefonu.',
      })
      return
    }

    try {
      window.localStorage.setItem(
        CONTACT_PREFERENCES_KEY,
        JSON.stringify({
          email: email || null,
          emailReminderRequested: Boolean(email && reminderRequested),
          phoneNumber: phone || null,
          smsReminderRequested: Boolean(phone && smsReminderRequested),
          savedAt: new Date().toISOString(),
        }),
      )
      setContactStatus({
        type: 'success',
        message: 'Dane zapisano lokalnie w przeglądarce. Nie wysłano wiadomości e-mail ani SMS.',
      })
    } catch {
      setContactStatus({
        type: 'error',
        message: 'Nie można zapisać danych lokalnie. Prosimy sprawdzić ustawienia pamięci przeglądarki.',
      })
    }
  }

  function renderNewsletterSection() {
    return (
      <section className="newsletter-section" aria-labelledby="contact-title">
        <h2 id="contact-title">Preferencje dotyczące przypomnień</h2>
        <p className="newsletter-notice">
          Można podać adres e-mail, numer telefonu lub oba kanały kontaktu. Wersja demonstracyjna
          zapisuje dane i zgody wyłącznie w tej przeglądarce; nie wysyła wiadomości e-mail ani SMS.
        </p>
        <form className="newsletter-form" onSubmit={handleContactSubmit}>
          <label className="newsletter-email">
            <span>Adres e-mail</span>
            <input
              type="email"
              autoComplete="email"
              value={newsletterEmail}
              onChange={(event) => {
                setNewsletterEmail(event.target.value)
                if (!event.target.value.trim()) {
                  setReminderRequested(false)
                }
                setContactStatus(null)
              }}
            />
          </label>
          <label className="newsletter-reminder">
            <input
              type="checkbox"
              checked={reminderRequested}
              disabled={!newsletterEmail.trim()}
              onChange={(event) => {
                setReminderRequested(event.target.checked)
                setContactStatus(null)
              }}
            />
            <span>Wyrażam zgodę na otrzymanie wiadomości e-mail za miesiąc z przypomnieniem o ponownym wypełnieniu kwestionariusza.</span>
          </label>
          <label className="newsletter-email">
            <span>Numer telefonu</span>
            <input
              type="tel"
              autoComplete="tel"
              value={phoneNumber}
              onChange={(event) => {
                setPhoneNumber(event.target.value)
                if (!event.target.value.trim()) {
                  setSmsReminderRequested(false)
                }
                setContactStatus(null)
              }}
            />
          </label>
          <label className="newsletter-reminder">
            <input
              type="checkbox"
              checked={smsReminderRequested}
              disabled={!phoneNumber.trim()}
              onChange={(event) => {
                setSmsReminderRequested(event.target.checked)
                setContactStatus(null)
              }}
            />
            <span>Wyrażam zgodę na otrzymanie wiadomości SMS za miesiąc z przypomnieniem o ponownym wypełnieniu kwestionariusza.</span>
          </label>
          <button className="submit-button" type="submit">Zapisz preferencje kontaktu</button>
          {contactStatus && (
            <p
              className={`newsletter-status ${contactStatus.type}`}
              role={contactStatus.type === 'error' ? 'alert' : 'status'}
            >
              {contactStatus.message}
            </p>
          )}
        </form>
      </section>
    )
  }

  async function handleImportReport(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) {
      return
    }

    setHistoryStatus(null)

    try {
      if (file.size > 10 * 1024 * 1024) {
        throw new Error('The selected PDF is larger than 10 MB.')
      }

      const { PDFDocument } = await import('pdf-lib')
      const pdfDocument = await PDFDocument.load(await file.arrayBuffer())
      const subject = pdfDocument.getSubject()
      if (!subject?.startsWith(REPORT_DATA_PREFIX)) {
        throw new Error('The selected PDF does not contain GDS-30 history data.')
      }

      const records = parseGDSResultRecords(
        JSON.parse(atob(subject.slice(REPORT_DATA_PREFIX.length))),
      )
      const entries = mergeGDSResultHistory(records)
      setHistory({ entries, error: null })
      setHistoryStatus({
        type: 'success',
        message: `Zaimportowano dane. Łączna liczba wyników w historii: ${entries.length}.`,
      })
    } catch (error) {
      console.error('Nie udało się wczytać historii z raportu PDF.', error)
      setHistoryStatus({
        type: 'error',
        message: 'Nie udało się odczytać danych GDS-30 z tego pliku PDF. Historia wyników nie została zmieniona.',
      })
    } finally {
      input.value = ''
    }
  }

  function confirmClearHistory() {
    try {
      clearGDSResultHistory()
      setHistory({ entries: [], error: null })
      setHistoryStatus({ type: 'success', message: 'Historia wyników została usunięta z pliku cookie.' })
    } catch (error) {
      console.error('Nie udało się usunąć historii wyników.', error)
      setHistoryStatus({
        type: 'error',
        message: 'Nie udało się usunąć historii wyników z pliku cookie.',
      })
    } finally {
      setClearHistoryPending(false)
      clearHistoryDialog.current?.close()
    }
  }

  async function handleDownloadReport() {
    if (!resultRecord) {
      return
    }

    setReportError(null)

    try {
      const interpretation = interpretGDSScore(resultRecord.score)
      const [pdfMakeModule, pdfFonts] = await Promise.all([
        import('pdfmake/build/pdfmake'),
        import('pdfmake/build/vfs_fonts'),
      ])
      const pdfMake = pdfMakeModule.default
      pdfMake.addVirtualFileSystem(pdfFonts.default)
      pdfMake.addFonts({
        Roboto: {
          normal: 'Roboto-Regular.ttf',
          bold: 'Roboto-Medium.ttf',
          italics: 'Roboto-Italic.ttf',
          bolditalics: 'Roboto-MediumItalic.ttf',
        },
      })

      const reportEntries = history.entries.some(
        (entry) => entry.timestamp === resultRecord.timestamp && entry.score === resultRecord.score,
      )
        ? history.entries
        : [...history.entries, resultRecord].slice(-MAX_GDS_HISTORY_RECORDS)
      const reportContent: Content[] = [
        { text: 'Raport z kwestionariusza GDS-30', style: 'title' },
        { text: 'Skala Depresji Geriatrycznej — wynik przesiewowy', style: 'subtitle' },
        { text: `${resultRecord.score} / ${GDS30.length} punktów`, style: 'score' },
        {
          text: `Data pomiaru: ${new Date(resultRecord.timestamp).toLocaleString('pl-PL')}`,
          style: 'date',
        },
        { text: 'Interpretacja wyniku', style: 'sectionHeader' },
        { text: interpretation.title, style: 'subheading' },
        { text: interpretation.explanation, style: 'body' },
        { text: 'Zalecane działania wspierające', style: 'sectionHeader' },
        ...recommendations.flatMap((advice): Content[] => [
          { text: advice.title, style: 'adviceTitle' },
          { text: advice.description, style: 'body' },
        ]),
        { text: 'Historia wyników GDS-30', style: 'sectionHeader' },
        {
          text: 'Wykres obejmuje zapisane pomiary oraz bieżący wynik. Wyższa wartość oznacza większą liczbę odpowiedzi punktowanych zgodnie z algorytmem skali.',
          style: 'body',
        },
        { svg: createResultHistorySvg(reportEntries), fit: [500, 220], alignment: 'center' },
        { text: 'Ograniczenia interpretacyjne', style: 'sectionHeader' },
        {
          text: 'GDS-30 jest narzędziem przesiewowym. Uzyskany wynik nie stanowi rozpoznania klinicznego ani nie zastępuje badania lekarskiego. W przypadku utrzymujących się objawów lub pogorszenia samopoczucia wskazana jest konsultacja z lekarzem lub psychologiem, niezależnie od wyniku.',
          style: 'body',
        },
      ]
      const reportDefinition: TDocumentDefinitions = {
        pageSize: 'A4',
        pageMargins: [48, 48, 48, 56],
        defaultStyle: { font: 'Roboto', fontSize: 10, color: '#354d46', lineHeight: 1.35 },
        content: reportContent,
        styles: {
          title: { fontSize: 22, bold: true, color: '#16392f', margin: [0, 0, 0, 6] },
          subtitle: { fontSize: 11, color: '#64736f', margin: [0, 0, 0, 18] },
          score: { fontSize: 20, bold: true, color: '#237a66', margin: [0, 0, 0, 4] },
          date: { fontSize: 9, color: '#64736f', margin: [0, 0, 0, 14] },
          sectionHeader: {
            fontSize: 14,
            bold: true,
            color: '#16392f',
            margin: [0, 16, 0, 7],
          },
          subheading: { fontSize: 11, bold: true, color: '#237a66', margin: [0, 0, 0, 4] },
          body: { margin: [0, 0, 0, 8] },
          adviceTitle: { fontSize: 10, bold: true, color: '#16392f', margin: [0, 4, 0, 2] },
        },
        footer: (currentPage, pageCount) => ({
          text: `Raport informacyjny GDS-30 · Strona ${currentPage} z ${pageCount}`,
          alignment: 'center',
          fontSize: 8,
          color: '#64736f',
          margin: [0, 20, 0, 0],
        }),
        info: {
          title: 'Raport GDS-30',
          subject: `${REPORT_DATA_PREFIX}${btoa(JSON.stringify(reportEntries))}`,
        },
      }
      const fileDate = new Date(resultRecord.timestamp).toISOString().slice(0, 10)
      const generatedPdf = await pdfMake.createPdf(reportDefinition).getBlob()
      const { PDFDocument } = await import('pdf-lib')
      const pdfDocument = await PDFDocument.load(await generatedPdf.arrayBuffer())
      pdfDocument.setSubject(`${REPORT_DATA_PREFIX}${btoa(JSON.stringify(reportEntries))}`)
      const pdfBytes = await pdfDocument.save()
      const reportBlob = new Blob([new Uint8Array(pdfBytes).buffer], { type: 'application/pdf' })
      const downloadUrl = URL.createObjectURL(reportBlob)
      const downloadLink = document.createElement('a')
      downloadLink.href = downloadUrl
      downloadLink.download = `raport-gds-30-${fileDate}.pdf`
      document.body.append(downloadLink)
      downloadLink.click()
      downloadLink.remove()
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)
    } catch (error) {
      console.error('Nie udało się wygenerować raportu PDF.', error)
      setReportError('Nie udało się wygenerować raportu. Prosimy spróbować ponownie.')
    }
  }

  function renderReportImportControl() {
    return (
      <section className="report-import-section" aria-labelledby="report-import-title">
        <h2 id="report-import-title">Wczytaj historię z raportu PDF</h2>
        <p>
          Raport przechowuje wyniki w metadanych, niewidocznych na stronach dokumentu, ale dostępnych
          we właściwościach PDF. Dane nie są szyfrowane; importowane pomiary zostaną połączone z
          historią w tej przeglądarce.
        </p>
        <label className="report-import-label">
          <span>Wybierz raport PDF</span>
          <input type="file" accept=".pdf,application/pdf" onChange={handleImportReport} />
        </label>
        <button
          className="secondary-button"
          type="button"
          disabled={history.entries.length === 0 && !history.error}
          onClick={() => setClearHistoryPending(true)}
        >
          Usuń historię z pliku cookie
        </button>
        {historyStatus && (
          <p
            className={`newsletter-status ${historyStatus.type}`}
            role={historyStatus.type === 'error' ? 'alert' : 'status'}
          >
            {historyStatus.message}
          </p>
        )}
      </section>
    )
  }

  function renderClearHistoryDialog() {
    return (
      <dialog
        className="save-result-dialog"
        ref={clearHistoryDialog}
        aria-labelledby="clear-history-title"
        onCancel={() => setClearHistoryPending(false)}
      >
        <div className="save-result-dialog-content">
          <p className="eyebrow">Usuwanie danych</p>
          <h2 id="clear-history-title">Usunąć zapisaną historię wyników?</h2>
          <p>
            Usunięta zostanie historia pomiarów z pliku cookie tej przeglądarki. Bieżące podsumowanie
            i wcześniej pobrane raporty PDF nie zostaną zmienione.
          </p>
          <div className="save-result-dialog-actions">
            <button
              className="secondary-button"
              type="button"
              onClick={() => {
                setClearHistoryPending(false)
                clearHistoryDialog.current?.close()
              }}
            >
              Anuluj
            </button>
            <button className="submit-button" type="button" onClick={confirmClearHistory}>
              Usuń historię
            </button>
          </div>
        </div>
      </dialog>
    )
  }

  function renderPageHeader() {
    return (
      <header className="page-header">
        <p className="eyebrow">Kwestionariusz samooceny</p>
        <h1>Skala Depresji Geriatrycznej</h1>
        <p className="intro">
          Prosimy odpowiedzieć na każde pytanie, odnosząc się do samopoczucia w ciągu ostatniego tygodnia.
        </p>
        <p className="privacy-note">
          Po zakończeniu kwestionariusza można wybrać, czy zapisać wynik i datę pomiaru w pliku
          cookie przeglądarki (maksymalnie {MAX_GDS_HISTORY_RECORDS} ostatnich wyników przez rok).
          Odpowiedzi na poszczególne pytania nie są przechowywane.
        </p>
        {history.error && <p className="storage-warning" role="alert">{history.error}</p>}
      </header>
    )
  }

  function renderPageLoader() {
    if (!isPageLoading) {
      return null
    }

    return (
      <div className="page-transition-loader" role="status" aria-live="polite">
        <span className="page-transition-spinner" aria-hidden="true" />
        <span>Ładowanie widoku</span>
      </div>
    )
  }

  if (preferencesResult !== null) {
    return (
      <main className="app-shell" aria-busy={isPageLoading}>
        <section className="summary-page reminder-preferences-page" aria-labelledby="reminder-preferences-title">
          <p className="eyebrow">Kwestionariusz zakończony</p>
          <h1 id="reminder-preferences-title">Preferencje dotyczące przypomnień</h1>
          <p className="summary-intro">
            Przed wyświetleniem podsumowania możesz zapisać preferencje przypomnienia za miesiąc.
            Podanie danych kontaktowych jest dobrowolne.
          </p>
          {renderNewsletterSection()}
          <div className="summary-actions">
            <button className="submit-button" type="button" onClick={continueToSummary}>
              Przejdź do podsumowania
            </button>
          </div>
        </section>
        {renderPageLoader()}
      </main>
    )
  }

  if (resultRecord !== null) {
    const result = resultRecord.score
    const interpretation = interpretGDSScore(result)

    return (
      <main className="app-shell" aria-busy={isPageLoading}>
        <section className="summary-page" aria-labelledby="summary-title">
          <p className="eyebrow">Kwestionariusz zakończony</p>
          <h1 id="summary-title">Podsumowanie badania</h1>
          <p className="summary-intro">
            Poniżej przedstawiono interpretację wyniku przesiewowego oraz ogólne zalecenia wspierające dobrostan.
          </p>

          <section className="result-overview" aria-labelledby="overview-title">
            <h2 id="overview-title">Interpretacja wyniku przesiewowego</h2>
            <p className="overview-heading">{interpretation.title}</p>
            <p>{interpretation.explanation}</p>
          </section>

          <section className="advice-section" aria-labelledby="advice-title">
            <h2 id="advice-title">Zalecane działania wspierające</h2>
            <p>
              Poniższe propozycje mają charakter ogólny i nie zastępują indywidualnej konsultacji ze specjalistą.
            </p>
            <div className="advice-list">
              {recommendations.map((advice) => (
                <article className="advice-card" key={advice.id}>
                  <h3>{advice.title}</h3>
                  <p>{advice.description}</p>
                </article>
              ))}
            </div>
          </section>

          <aside className="summary-note">
            <h2>Ograniczenia interpretacyjne</h2>
            <p>
              GDS-30 jest narzędziem przesiewowym. Uzyskany wynik nie stanowi rozpoznania klinicznego
              ani nie zastępuje badania lekarskiego. W przypadku utrzymujących się objawów lub
              pogorszenia samopoczucia wskazana jest konsultacja z lekarzem lub psychologiem,
              niezależnie od wyniku.
            </p>
          </aside>

          {history.error && <p className="storage-warning" role="alert">{history.error}</p>}

          <details className="result-details">
            <summary>Szczegółowy wynik punktowy i historia pomiarów</summary>
            <div className="result-details-content">
              <p className="history-privacy-note">
                Wynik przedstawia liczbę punktów uzyskanych w skali GDS-30. Historia obejmuje
                wyłącznie wyniki i daty pomiarów; odpowiedzi na poszczególne pytania nie są zapisywane.
              </p>
              <div className="summary-card">
                <p className="summary-score">
                  {result}<span> / {GDS30.length} punktów</span>
                </p>
                <p className="summary-timestamp">
                  Data pomiaru: {new Date(resultRecord.timestamp).toLocaleString('pl-PL')}
                </p>
                <div className="summary-progress" aria-hidden="true">
                  <span style={{ width: `${(result / GDS30.length) * 100}%` }} />
                </div>
              </div>
              {history.entries.length > 0 && <ResultHistoryChart entries={history.entries} />}
            </div>
          </details>

          <div className="summary-actions">
            <button
              className="submit-button"
              type="button"
              onClick={() => transitionPage(() => setResultRecord(null))}
            >
              Edytuj odpowiedzi
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={() => {
                transitionPage(() => {
                  setAnswers({})
                  setResultRecord(null)
                })
              }}
            >
              Rozpocznij nowe badanie
            </button>
          </div>

          {renderReportImportControl()}

          <div className="report-actions">
            <button className="submit-button" type="button" onClick={handleDownloadReport}>
              Pobierz raport (PDF)
            </button>
            {reportError && <p className="newsletter-status error" role="alert">{reportError}</p>}
          </div>
        </section>
        {renderClearHistoryDialog()}
        {renderPageLoader()}
      </main>
    )
  }

  if (startView === 'choice') {
    return (
      <main className="app-shell" aria-busy={isPageLoading}>
        {renderPageHeader()}
        <section className="entry-choice" aria-labelledby="entry-choice-title">
          <h2 id="entry-choice-title">Jak chcesz kontynuować?</h2>
          <p>Wybierz rozpoczęcie kwestionariusza albo wczytanie historii z raportu PDF.</p>
          <div className="entry-choice-actions">
            <button
              className="submit-button"
              type="button"
              onClick={() => transitionPage(() => setStartView('questionnaire'))}
            >
              Rozpocznij kwestionariusz
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={() => transitionPage(() => setStartView('history'))}
            >
              Wczytaj historię
            </button>
          </div>
        </section>
        {renderClearHistoryDialog()}
        {renderPageLoader()}
      </main>
    )
  }

  if (startView === 'history') {
    return (
      <main className="app-shell" aria-busy={isPageLoading}>
        {renderPageHeader()}
        {renderReportImportControl()}
        <div className="entry-view-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => transitionPage(() => setStartView('choice'))}
          >
            Wróć do wyboru
          </button>
          <button
            className="submit-button"
            type="button"
            onClick={() => transitionPage(() => setStartView('questionnaire'))}
          >
            Przejdź do kwestionariusza
          </button>
        </div>
        {renderClearHistoryDialog()}
        {renderPageLoader()}
      </main>
    )
  }

  return (
    <main className="app-shell" aria-busy={isPageLoading}>
      {renderPageHeader()}
      <div className="entry-view-actions">
        <button
          className="secondary-button"
          type="button"
          onClick={() => transitionPage(() => setStartView('choice'))}
        >
          Wróć do wyboru
        </button>
      </div>

      <form className="questionnaire" onSubmit={handleSubmit}>
        <div className="form-progress" aria-live="polite">
          <span>Udzielone odpowiedzi</span>
          <span>{answeredCount} z {GDS30.length}</span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-label="Postęp wypełniania kwestionariusza"
          aria-valuemin={0}
          aria-valuemax={GDS30.length}
          aria-valuenow={answeredCount}
        >
          <span style={{ width: `${(answeredCount / GDS30.length) * 100}%` }} />
        </div>

        <div className="question-list">
          {GDS30.map(({ id, question }) => (
            <fieldset className="question-card" key={id}>
              <legend>
                <span className="question-number">{String(id).padStart(2, '0')}</span>
                <span>{question}</span>
              </legend>
              <div className="answer-options">
                {(['tak', 'nie'] as const).map((answer) => (
                  <label className="answer-option" key={answer}>
                    <input
                      type="radio"
                      name={`question-${id}`}
                      value={answer}
                      checked={answers[id] === answer}
                      onChange={() => setAnswers((current) => ({ ...current, [id]: answer }))}
                    />
                    <span>{answer === 'tak' ? 'Tak' : 'Nie'}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>

        <div className="submit-area">
          {!isComplete && (
            <p className="completion-hint">Aby wyświetlić podsumowanie, należy udzielić odpowiedzi na wszystkie pytania.</p>
          )}
          <button className="submit-button" type="submit" disabled={!isComplete}>
            Wyświetl podsumowanie
          </button>
        </div>
      </form>

      {import.meta.env.DEV && (
        <section className="debug-panel" aria-labelledby="debug-title">
          <h2 id="debug-title">Narzędzie deweloperskie</h2>
          <p>Dodaj testowy pomiar do historii bez wypełniania kwestionariusza.</p>
          <form className="debug-form" onSubmit={handleDebugSubmit}>
            <label>
              <span>Data wyniku</span>
              <input
                type="date"
                required
                value={debugDate}
                onChange={(event) => setDebugDate(event.target.value)}
              />
            </label>
            <label>
              <span>Wynik (0–30)</span>
              <input
                type="number"
                min={0}
                max={30}
                step={1}
                required
                value={debugScore}
                onChange={(event) => setDebugScore(event.target.value)}
              />
            </label>
            <button className="submit-button" type="submit">Zapisz i pokaż podsumowanie</button>
          </form>
        </section>
      )}

      <dialog
        className="save-result-dialog"
        ref={saveResultDialog}
        aria-labelledby="save-result-title"
        onCancel={(event) => event.preventDefault()}
      >
        <div className="save-result-dialog-content">
          <p className="eyebrow">Preferencje przechowywania</p>
          <h2 id="save-result-title">Czy zapisać wynik w pliku cookie?</h2>
          <p>
            Zapis obejmuje wyłącznie wynik punktowy i datę pomiaru, bez odpowiedzi na poszczególne
            pytania. Wybór można pominąć — podsumowanie zostanie wyświetlone niezależnie od decyzji.
          </p>
          <div className="save-result-dialog-actions">
            <button className="secondary-button" type="button" onClick={() => completeResult(false)}>
              Nie zapisuj
            </button>
            <button className="submit-button" type="button" onClick={() => completeResult(true)}>
              Zapisz wynik
            </button>
          </div>
        </div>
      </dialog>
      {renderClearHistoryDialog()}
      {renderPageLoader()}
    </main>
  )
}

export default App
