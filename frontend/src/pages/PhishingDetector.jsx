import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './PhishingDetector.css';

const DIFFICULTY_LABEL = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };
const CATEGORY_ICON    = { email: '📧', url: '🔗', webpage: '🌐' };

export default function PhishingDetector() {
  const [questions, setQuestions]   = useState([]);
  const [current, setCurrent]       = useState(0);
  const [answered, setAnswered]     = useState(null);   // result from /answer
  const [score, setScore]           = useState(0);
  const [streak, setStreak]         = useState(0);
  const [finished, setFinished]     = useState(false);
  const [loading, setLoading]       = useState(true);
  const [answering, setAnswering]   = useState(false);
  const [history, setHistory]       = useState([]);     // {q, userAnswer, correct}

  const load = useCallback(async () => {
    setLoading(true);
    setScore(0); setStreak(0); setCurrent(0);
    setAnswered(null); setFinished(false); setHistory([]);
    try {
      const { data } = await axios.get('/api/simulate/phishing?limit=8');
      setQuestions(data.questions);
    } catch (_) {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const answer = async (isPhishing) => {
    const q = questions[current];
    if (!q || answering) return;
    setAnswering(true);
    try {
      const { data } = await axios.post('/api/simulate/phishing/answer', {
        questionId: q.id,
        userAnswer: isPhishing,
      });
      setAnswered(data);
      setHistory(h => [...h, { q, userAnswer: isPhishing, ...data }]);
      if (data.correct) {
        setScore(s => s + (q.difficulty === 3 ? 3 : q.difficulty === 2 ? 2 : 1));
        setStreak(s => s + 1);
      } else {
        setStreak(0);
      }
    } catch (_) {}
    finally { setAnswering(false); }
  };

  const next = () => {
    const nextIdx = current + 1;
    if (nextIdx >= questions.length) {
      setFinished(true);
    } else {
      setCurrent(nextIdx);
      setAnswered(null);
    }
  };

  if (loading) {
    return (
      <div className="page phish-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', animation: 'float 1.5s ease-in-out infinite' }}>🎣</div>
          <p className="text-muted" style={{ marginTop: '16px' }}>Loading questions…</p>
        </div>
      </div>
    );
  }

  const q = questions[current];

  return (
    <div className="page phish-page">
      <div className="container">

        {/* Header */}
        <div className="sim-header">
          <div className="sim-header__icon">🎣</div>
          <div>
            <div style={{ marginBottom: '8px' }}>
              <span className="badge badge-success">Awareness Training</span>
            </div>
            <h1 className="section-title" style={{ marginBottom: '8px' }}>
              Phishing <span className="text-gradient">Detector</span>
            </h1>
            <p className="text-muted">
              Can you spot the phishing attempt? Analyse each email or URL and decide
              if it's legitimate or a social engineering attack.
            </p>
          </div>
        </div>

        {/* Score Bar */}
        <div className="phish-scorebar glass-card">
          <div className="phish-stat">
            <span className="phish-stat__val" style={{ color: 'var(--color-green)' }}>{score}</span>
            <span className="phish-stat__label">Score</span>
          </div>
          <div className="phish-stat">
            <span className="phish-stat__val" style={{ color: 'var(--color-primary)' }}>
              {history.filter(h => h.correct).length}/{history.length || '—'}
            </span>
            <span className="phish-stat__label">Correct</span>
          </div>
          <div className="phish-stat">
            <span className="phish-stat__val" style={{ color: 'var(--color-yellow)' }}>
              {streak > 0 ? `🔥 ${streak}` : streak}
            </span>
            <span className="phish-stat__label">Streak</span>
          </div>
          <div className="phish-stat">
            <span className="phish-stat__val" style={{ color: 'var(--color-text-muted)' }}>
              {current + 1}/{questions.length}
            </span>
            <span className="phish-stat__label">Question</span>
          </div>

          {/* Progress dots */}
          <div className="phish-progress">
            {questions.map((_, i) => {
              const h = history[i];
              return (
                <div
                  key={i}
                  className={`progress-dot ${
                    i < history.length
                      ? h?.correct ? 'progress-dot--correct' : 'progress-dot--wrong'
                      : i === current ? 'progress-dot--current' : ''
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Finished State */}
        {finished ? (
          <FinalScreen
            history={history}
            score={score}
            total={questions.length}
            onRetry={load}
          />
        ) : q ? (
          <div className="phish-main">

            {/* Question Card */}
            <div className={`phish-question-card glass-card ${answered ? answered.correct ? 'phish-q--correct' : 'phish-q--wrong' : ''}`}>
              {/* Meta */}
              <div className="phish-q-meta">
                <span className="badge badge-info">
                  {CATEGORY_ICON[q.category]} {q.category}
                </span>
                <span className={`badge ${q.difficulty === 1 ? 'badge-success' : q.difficulty === 2 ? 'badge-warning' : 'badge-danger'}`}>
                  {DIFFICULTY_LABEL[q.difficulty]}
                </span>
                <span className="text-dim" style={{ fontSize: '0.78rem', marginLeft: 'auto' }}>
                  Q{current + 1} of {questions.length}
                </span>
              </div>

              {/* Content */}
              <div className="phish-content">
                {q.category === 'url' ? (
                  <div className="url-box">
                    <span className="url-box__label text-dim">URL</span>
                    <code className="url-box__url">{q.content}</code>
                  </div>
                ) : (
                  <pre className="email-box">{q.content}</pre>
                )}
              </div>

              {/* Buttons */}
              {!answered ? (
                <div className="phish-buttons">
                  <button
                    id="btn-legitimate"
                    className="phish-btn phish-btn--legit"
                    onClick={() => answer(false)}
                    disabled={answering}
                  >
                    ✅ Legitimate
                  </button>
                  <button
                    id="btn-phishing"
                    className="phish-btn phish-btn--phish"
                    onClick={() => answer(true)}
                    disabled={answering}
                  >
                    🚨 Phishing
                  </button>
                </div>
              ) : (
                <div className="phish-result animate-fade-up">
                  {/* Verdict */}
                  <div className={`phish-verdict ${answered.correct ? 'phish-verdict--correct' : 'phish-verdict--wrong'}`}>
                    <span className="phish-verdict__icon">{answered.correct ? '🎉' : '😬'}</span>
                    <div>
                      <div className="phish-verdict__title">{answered.feedback}</div>
                      <div className="phish-verdict__truth">
                        This was{' '}
                        <strong style={{ color: answered.isPhishing ? 'var(--color-red)' : 'var(--color-green)' }}>
                          {answered.isPhishing ? '🚨 a phishing attempt' : '✅ legitimate'}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Explanation */}
                  <div className="phish-explanation">
                    <div className="phish-explanation__title">📚 Explanation</div>
                    <p>{answered.explanation}</p>
                  </div>

                  <button
                    id="btn-next"
                    className="btn btn-primary w-full"
                    onClick={next}
                  >
                    {current + 1 >= questions.length ? '🏁 See Results' : 'Next Question →'}
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function FinalScreen({ history, score, total, onRetry }) {
  const correct  = history.filter(h => h.correct).length;
  const pct      = Math.round((correct / total) * 100);
  const grade    = pct >= 80 ? { label: 'Expert', color: 'var(--color-green)',   icon: '🏆' }
                 : pct >= 60 ? { label: 'Good',   color: 'var(--color-primary)', icon: '👍' }
                 : pct >= 40 ? { label: 'Fair',   color: 'var(--color-yellow)',  icon: '📚' }
                 :             { label: 'Beginner',color: 'var(--color-red)',     icon: '⚠️' };

  return (
    <div className="final-screen animate-fade-up">
      <div className="glass-card final-card">
        <div className="final-icon">{grade.icon}</div>
        <h2 className="final-grade" style={{ color: grade.color }}>{grade.label}</h2>
        <p className="final-score">{correct} / {total} correct · {pct}%</p>
        <div className="final-pts">Score: <strong style={{ color: grade.color }}>{score} pts</strong></div>

        <div className="final-history">
          {history.map((h, i) => (
            <div key={i} className={`final-item ${h.correct ? 'final-item--correct' : 'final-item--wrong'}`}>
              <span>{h.correct ? '✅' : '❌'}</span>
              <span className="final-item__cat">{CATEGORY_ICON[h.q.category]}</span>
              <span className="final-item__preview">
                {h.q.content.slice(0, 60)}{h.q.content.length > 60 ? '…' : ''}
              </span>
              <span className={`badge ${h.q.is_phishing ? 'badge-danger' : 'badge-success'}`} style={{ fontSize: '0.65rem' }}>
                {h.q.is_phishing ? 'Phishing' : 'Legit'}
              </span>
            </div>
          ))}
        </div>

        <button id="btn-retry" className="btn btn-primary w-full" style={{ marginTop: '16px' }} onClick={onRetry}>
          🔄 Try Again
        </button>
      </div>
    </div>
  );
}
