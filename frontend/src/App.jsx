import { useState } from 'react'
import './App.css'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001'

const INDUSTRIES = ['Tech', 'E-commerce', 'B2B SaaS', 'Healthcare', 'Finance']

function getScoreClass(score) {
  if (score >= 71) return 'score-green'
  if (score >= 41) return 'score-yellow'
  return 'score-red'
}

function getScoreLabel(score) {
  if (score >= 71) return 'Strong AI Visibility'
  if (score >= 41) return 'Moderate AI Visibility'
  return 'Poor AI Visibility'
}

function ScoreCard({ result }) {
  const cls = getScoreClass(result.score)
  return (
    <div className="score-card">
      <div className="score-display">
        <div className={`score-number ${cls}`}>{result.score}</div>
        <div className="score-label">GEO Score</div>
      </div>
      <div className="score-meta">
        <div className="score-title">{getScoreLabel(result.score)}</div>
        <div className="score-subtitle">
          {result.industry ? `Industry: ${result.industry} · ` : ''}
          Analyzed {new Date(result.analyzedAt).toLocaleTimeString()}
        </div>
        <hr className="score-divider" />
        <div className="score-stats">
          <div className="stat">
            <span className="stat-value">{result.extractedData.headingsCount}</span>
            <span className="stat-key">Headings</span>
          </div>
          <div className="stat">
            <span className="stat-value">{result.extractedData.faqSectionsFound}</span>
            <span className="stat-key">FAQ Sections</span>
          </div>
          <div className="stat">
            <span className="stat-value">{result.extractedData.structuredDataFound}</span>
            <span className="stat-key">Schema Blocks</span>
          </div>
          <div className="stat">
            <span className="stat-value">{result.extractedData.metaDescription ? 'Yes' : 'No'}</span>
            <span className="stat-key">Meta Desc</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function ListCard({ title, items, bulletClass, numbered }) {
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">{title}</span>
        <span className="card-badge">{items.length}</span>
      </div>
      <div className="card-body">
        {items.map((item, i) => (
          <div key={i} className="list-item">
            <div className={`item-bullet ${bulletClass}`}>
              {numbered ? i + 1 : '!'}
            </div>
            <span className="item-text">{item}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function App() {
  const [url, setUrl] = useState('')
  const [industry, setIndustry] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  async function handleAnalyze(e) {
    e.preventDefault()
    setError(null)
    setResult(null)
    setLoading(true)

    try {
      const res = await fetch(`${API_BASE}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, industry: industry || undefined }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Analysis failed')
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function handleReset() {
    setResult(null)
    setError(null)
  }

  return (
    <div className="app">
      <header className="header">
        <div className="logo">GeoPilot <span>/ GEO Analyzer</span></div>
        <div className="tagline">Check how visible your website is to AI search engines</div>
      </header>

      <section className="form-section">
        <form onSubmit={handleAnalyze}>
          <div className="form-grid">
            <div className="form-row">
              <div className="input-group">
                <label htmlFor="url">Website URL</label>
                <input
                  id="url"
                  type="url"
                  placeholder="https://example.com"
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>
              <div className="input-group">
                <label htmlFor="industry">Industry (optional)</label>
                <select
                  id="industry"
                  value={industry}
                  onChange={e => setIndustry(e.target.value)}
                  disabled={loading}
                >
                  <option value="">Any</option>
                  {INDUSTRIES.map(i => (
                    <option key={i} value={i}>{i}</option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" className="btn-analyze" disabled={loading || !url}>
              {loading ? 'Analyzing…' : 'Analyze'}
            </button>
          </div>
        </form>

        {error && <div className="error-banner">{error}</div>}
      </section>

      {loading && (
        <div className="loading">
          <div className="spinner" />
          <span>Fetching and analyzing your site…</span>
        </div>
      )}

      {result && (
        <div className="results">
          <ScoreCard result={result} />
          <ListCard
            title="Top Issues"
            items={result.issues}
            bulletClass="bullet-issue"
            numbered={false}
          />
          <ListCard
            title="Recommended Actions"
            items={result.recommendations}
            bulletClass="bullet-rec"
            numbered={true}
          />
          <div className="results-footer">
            <div className="analyzed-url">
              Analyzed: <a href={result.url} target="_blank" rel="noreferrer">{result.url}</a>
            </div>
            <button className="btn-reanalyze" onClick={handleReset}>
              New Analysis
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
