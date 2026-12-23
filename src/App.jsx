import { useState, useEffect } from 'react'
import './App.css'

const CACHE_KEY = 'github-dashboard-cache-v2'
const ONE_HOUR = 60 * 60 * 1000

const LANGUAGE_COLORS = {
  Java: '#b07219',
  JavaScript: '#f1e05a',
  CSS: '#8957e5',
  HTML: '#e34c26',
  Python: '#3572A5',
  Kotlin: '#A97BFF',
  TypeScript: '#3178c6',
}

function languageColor(language) {
  return LANGUAGE_COLORS[language] || '#58a6ff'
}

function readCache() {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY))
    if (saved && Date.now() - saved.time < ONE_HOUR) {
      return saved
    }
  } catch (e) {
    // ignore a broken cache
  }
  return null
}

function App() {
  const [user, setUser] = useState(null)
  const [repos, setRepos] = useState([])
  const [error, setError] = useState(null)
  const [languageCounts, setLanguageCounts] = useState({})

  useEffect(() => {
    const cached = readCache()
    if (cached) {
      setUser(cached.user)
      setRepos(cached.repos)
      setLanguageCounts(cached.languageCounts)
      return
    }

    async function load() {
      try {
        const [userRes, reposRes] = await Promise.all([
          fetch('https://api.github.com/users/JKisaaka'),
          fetch('https://api.github.com/users/JKisaaka/repos?sort=updated'),
        ])
        const userData = await userRes.json()
        const repoData = await reposRes.json()

        if (!userRes.ok || !reposRes.ok) {
          setError(userData.message || repoData.message)
          return
        }

        const totals = {}
        repoData.forEach((repo) => {
          if (repo.language) {
            totals[repo.language] = (totals[repo.language] || 0) + 1
          }
        })

        setUser(userData)
        setRepos(repoData)
        setLanguageCounts(totals)
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({
            time: Date.now(),
            user: userData,
            repos: repoData,
            languageCounts: totals,
          })
        )
      } catch (err) {
        setError(err.message)
      }
    }

    load()
  }, [])

  const maxCount = Math.max(1, ...Object.values(languageCounts))
  const totalCount =
    Object.values(languageCounts).reduce((a, b) => a + b, 0) || 1
  const totalStars = repos.reduce((sum, repo) => sum + repo.stargazers_count, 0)
  const languageCount = Object.keys(languageCounts).length
  const memberSince = user ? new Date(user.created_at).getFullYear() : ''

  if (error) {
    return <p>Error: {error}</p>
  }

  if (!user) {
    return <p>Loading...</p>
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="profile-card">
          <img className="avatar" src={user.avatar_url} alt="avatar" />
          <h1>{user.name || user.login}</h1>
          <p className="muted">@{user.login}</p>
          <p className="bio">{user.bio || 'No bio yet'}</p>
        </div>

        <div className="stats">
          <div className="stat">
            <span className="stat-number">{user.public_repos}</span>
            <span className="muted">Repos</span>
          </div>
          <div className="stat">
            <span className="stat-number">{languageCount}</span>
            <span className="muted">Languages</span>
          </div>
          <div className="stat">
            <span className="stat-number">{totalStars}</span>
            <span className="muted">Stars</span>
          </div>
          <div className="stat">
            <span className="stat-number">{memberSince}</span>
            <span className="muted">On GitHub since</span>
          </div>
        </div>
      </aside>

      <main className="main">
        <section className="panel">
          <h2>Main language by repo</h2>
          {Object.entries(languageCounts)
            .sort((a, b) => b[1] - a[1])
            .map(([language, count]) => (
              <div key={language} className="bar-row">
                <span className="bar-label">{language}</span>
                <div className="bar-track">
                  <div
                    className="bar"
                    style={{
                      width: `${(count / maxCount) * 100}%`,
                      background: languageColor(language),
                    }}
                  ></div>
                </div>
                <span className="bar-percent">
                  {Math.round((count / totalCount) * 100)}%
                </span>
              </div>
            ))}
        </section>

        <section>
          <h2>My Repositories</h2>
          <div className="repo-grid">
            {repos.map((repo) => (
              <a
                key={repo.id}
                href={repo.html_url}
                className="repo-card"
                target="_blank"
                rel="noreferrer"
              >
                <h3>{repo.name}</h3>
                <p className="muted">
                  {repo.description || 'No description yet'}
                </p>
                {repo.language && (
                  <span className="tag">
                    <span
                      className="dot"
                      style={{ background: languageColor(repo.language) }}
                    ></span>
                    {repo.language}
                  </span>
                )}
              </a>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

export default App