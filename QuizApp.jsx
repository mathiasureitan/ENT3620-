import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "quiz-app-v2";

const DEFAULT_DATA = {
  chapters: [
    {
      id: "ch-demo",
      name: "Innovasjon & metode",
      emoji: "💡",
      questions: [
        {
          id: "d1",
          question: "Hva er en MVP (Minimum Viable Product)?",
          options: [
            "Den endelige, ferdige versjonen av et produkt",
            "En enklest mulig versjon av produktet som kan testes med brukere",
            "Et produkt med maksimalt antall funksjoner",
            "En prototype som bare eksisterer på papir",
          ],
          correct: 1,
          stats: { attempts: 0, correct: 0 },
        },
        {
          id: "d2",
          question: "Hva kjennetegner disruptiv innovasjon?",
          options: [
            "Små, gradvise forbedringer av eksisterende produkter",
            "Innovasjon som kun skjer i store selskaper",
            "Ny teknologi eller forretningsmodell som fundamentalt endrer et marked",
            "En innovasjon som alltid er dyrere enn eksisterende løsninger",
          ],
          correct: 2,
          stats: { attempts: 0, correct: 0 },
        },
        {
          id: "d3",
          question: "Hvilken fase kommer typisk først i Design Thinking?",
          options: ["Prototyping", "Testing", "Empati (forstå brukeren)", "Idégenerering"],
          correct: 2,
          stats: { attempts: 0, correct: 0 },
        },
      ],
    },
  ],
};

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function weightedShuffle(questions) {
  const weighted = questions.map((q) => {
    const { attempts, correct } = q.stats;
    if (attempts === 0) return { ...q, weight: 3 };
    const ratio = correct / attempts;
    if (ratio < 0.4) return { ...q, weight: 5 };
    if (ratio < 0.7) return { ...q, weight: 3 };
    return { ...q, weight: 1 };
  });
  const expanded = weighted.flatMap((q) => Array(q.weight).fill(q));
  const seen = new Set();
  return shuffle(expanded).filter((q) => {
    if (seen.has(q.id)) return false;
    seen.add(q.id);
    return true;
  });
}

const EMOJIS = ["📘", "📗", "📙", "📕", "💡", "⚡", "🔬", "🧪", "🛠", "🌐", "🤖", "📊", "🎯", "🧠", "💻", "🏗"];

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.chapters) return parsed;
    }
  } catch (e) {}
  return DEFAULT_DATA;
}

function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {}
}

export default function QuizApp() {
  const [data, setData] = useState(() => loadData());
  const [view, setView] = useState("home");
  const [activeChapter, setActiveChapter] = useState(null);
  const [quizScope, setQuizScope] = useState(null);

  useEffect(() => {
    saveData(data);
  }, [data]);

  const allQuestions = data.chapters.flatMap((ch) =>
    ch.questions.map((q) => ({ ...q, chapterId: ch.id, chapterName: ch.name }))
  );

  const updateData = useCallback((fn) => {
    setData((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      fn(next);
      return next;
    });
  }, []);

  const addChapter = useCallback(
    (name, emoji) => {
      updateData((d) =>
        d.chapters.push({ id: "ch-" + uid(), name, emoji: emoji || "📘", questions: [] })
      );
    },
    [updateData]
  );

  const renameChapter = useCallback(
    (id, name, emoji) => {
      updateData((d) => {
        const ch = d.chapters.find((c) => c.id === id);
        if (ch) {
          ch.name = name;
          if (emoji) ch.emoji = emoji;
        }
      });
    },
    [updateData]
  );

  const deleteChapter = useCallback(
    (id) => {
      updateData((d) => {
        d.chapters = d.chapters.filter((c) => c.id !== id);
      });
    },
    [updateData]
  );

  const addQuestion = useCallback(
    (chapterId, q) => {
      updateData((d) => {
        const ch = d.chapters.find((c) => c.id === chapterId);
        if (ch) ch.questions.push({ ...q, id: "q-" + uid(), stats: { attempts: 0, correct: 0 } });
      });
    },
    [updateData]
  );

  const deleteQuestion = useCallback(
    (chapterId, qId) => {
      updateData((d) => {
        const ch = d.chapters.find((c) => c.id === chapterId);
        if (ch) ch.questions = ch.questions.filter((q) => q.id !== qId);
      });
    },
    [updateData]
  );

  const updateStats = useCallback(
    (chapterId, qId, wasCorrect) => {
      updateData((d) => {
        const ch = d.chapters.find((c) => c.id === chapterId);
        if (!ch) return;
        const q = ch.questions.find((q) => q.id === qId);
        if (q) {
          q.stats.attempts++;
          if (wasCorrect) q.stats.correct++;
        }
      });
    },
    [updateData]
  );

  const resetStats = useCallback(
    (chapterId) => {
      updateData((d) => {
        const target = chapterId ? [d.chapters.find((c) => c.id === chapterId)] : d.chapters;
        target.forEach((ch) => {
          if (ch) ch.questions.forEach((q) => (q.stats = { attempts: 0, correct: 0 }));
        });
      });
    },
    [updateData]
  );

  const startQuiz = (scope) => {
    setQuizScope(scope);
    setView("quiz");
  };

  return (
    <div style={S.app}>
      <style>{CSS}</style>
      {view === "home" && (
        <Home
          data={data}
          allQuestions={allQuestions}
          startQuiz={startQuiz}
          addChapter={addChapter}
          setView={setView}
          setActiveChapter={setActiveChapter}
        />
      )}
      {view === "chapter" && (
        <ChapterView
          data={data}
          chapterId={activeChapter}
          startQuiz={startQuiz}
          addQuestion={addQuestion}
          deleteQuestion={deleteQuestion}
          renameChapter={renameChapter}
          deleteChapter={deleteChapter}
          resetStats={resetStats}
          setView={setView}
        />
      )}
      {view === "quiz" && (
        <QuizView data={data} scope={quizScope} updateStats={updateStats} setView={setView} />
      )}
      {view === "add" && (
        <AddView
          data={data}
          chapterId={activeChapter}
          addQuestion={addQuestion}
          setView={setView}
        />
      )}
    </div>
  );
}

/* ═══════ HOME ═══════ */
function Home({ data, allQuestions, startQuiz, addChapter, setView, setActiveChapter }) {
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmoji, setNewEmoji] = useState("📘");

  const total = allQuestions.length;
  const attempted = allQuestions.filter((q) => q.stats.attempts > 0).length;
  const correct = allQuestions.reduce((s, q) => s + q.stats.correct, 0);
  const attempts = allQuestions.reduce((s, q) => s + q.stats.attempts, 0);
  const pct = attempts > 0 ? Math.round((correct / attempts) * 100) : 0;
  const daysLeft = Math.max(0, Math.ceil((new Date("2026-04-07") - new Date()) / 86400000));

  const handleCreate = () => {
    if (!newName.trim()) return;
    addChapter(newName.trim(), newEmoji);
    setNewName("");
    setNewEmoji("📘");
    setShowNew(false);
  };

  return (
    <div>
      <div style={S.hero}>
        <div style={S.tagline}>AVKRYSNINGSPRØVE</div>
        <h1 style={S.heroTitle}>
          Teknologi &<br />
          Innovasjon
        </h1>
        <div style={S.countdown}>
          <span style={S.countNum}>{daysLeft}</span>
          <span style={S.countLabel}>dager igjen</span>
        </div>
      </div>

      <div style={S.miniStats}>
        <div style={S.miniStat}>
          <strong>{total}</strong> spørsmål
        </div>
        <div style={S.miniDot}>·</div>
        <div style={S.miniStat}>
          <strong>{attempted}</strong> besvart
        </div>
        <div style={S.miniDot}>·</div>
        <div style={S.miniStat}>
          <strong>{pct}%</strong> riktig
        </div>
      </div>

      {total > 0 && (
        <button style={{ ...S.btn, ...S.btnBig }} onClick={() => startQuiz(null)}>
          ▶&ensp;Quiz alle kapitler ({total} spørsmål)
        </button>
      )}

      <div style={S.sectionHead}>
        <h2 style={S.sectionTitle}>Kapitler</h2>
        <button style={S.addSmall} onClick={() => setShowNew(true)}>
          + Nytt
        </button>
      </div>

      {data.chapters.length === 0 && (
        <div style={S.emptyState}>Ingen kapitler ennå. Opprett ditt første kapittel!</div>
      )}

      {data.chapters.map((ch) => {
        const qCount = ch.questions.length;
        const chAttempts = ch.questions.reduce((s, q) => s + q.stats.attempts, 0);
        const chCorrect = ch.questions.reduce((s, q) => s + q.stats.correct, 0);
        const chPct = chAttempts > 0 ? Math.round((chCorrect / chAttempts) * 100) : null;

        return (
          <button
            key={ch.id}
            style={S.chapterCard}
            onClick={() => {
              setActiveChapter(ch.id);
              setView("chapter");
            }}
          >
            <span style={S.chEmoji}>{ch.emoji}</span>
            <div style={S.chInfo}>
              <span style={S.chName}>{ch.name}</span>
              <span style={S.chMeta}>
                {qCount} spørsmål{chPct !== null ? ` · ${chPct}% riktig` : ""}
              </span>
            </div>
            <span style={S.chArrow}>›</span>
          </button>
        );
      })}

      {showNew && (
        <div style={S.newChapterBox}>
          <div style={S.emojiRow}>
            {EMOJIS.map((e) => (
              <button
                key={e}
                style={newEmoji === e ? S.emojiActive : S.emojiBtn}
                onClick={() => setNewEmoji(e)}
              >
                {e}
              </button>
            ))}
          </div>
          <input
            style={S.input}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Kapittelnavn..."
            autoFocus
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          />
          <div style={S.rowBtns}>
            <button style={{ ...S.btn, ...S.btnPrimary, flex: 1 }} onClick={handleCreate}>
              Opprett
            </button>
            <button style={{ ...S.btn, ...S.btnGhost }} onClick={() => setShowNew(false)}>
              Avbryt
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════ CHAPTER VIEW ═══════ */
function ChapterView({
  data,
  chapterId,
  startQuiz,
  addQuestion,
  deleteQuestion,
  renameChapter,
  deleteChapter,
  resetStats,
  setView,
}) {
  const ch = data.chapters.find((c) => c.id === chapterId);
  const [confirmDel, setConfirmDel] = useState(null);
  const [confirmDelCh, setConfirmDelCh] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmoji, setEditEmoji] = useState("");

  if (!ch) {
    setView("home");
    return null;
  }

  const qCount = ch.questions.length;
  const att = ch.questions.reduce((s, q) => s + q.stats.attempts, 0);
  const cor = ch.questions.reduce((s, q) => s + q.stats.correct, 0);
  const pct = att > 0 ? Math.round((cor / att) * 100) : null;

  return (
    <div>
      <div style={S.topBar}>
        <button style={S.back} onClick={() => setView("home")}>
          ← Kapitler
        </button>
        <button
          style={S.editBtn}
          onClick={() => {
            setEditing(!editing);
            setEditName(ch.name);
            setEditEmoji(ch.emoji);
          }}
        >
          ⋯
        </button>
      </div>

      <div style={S.chHero}>
        <span style={{ fontSize: 40 }}>{ch.emoji}</span>
        <h2 style={S.chHeroName}>{ch.name}</h2>
        <div style={S.chHeroMeta}>
          {qCount} spørsmål{pct !== null ? ` · ${pct}% riktig · ${att} forsøk` : ""}
        </div>
      </div>

      {editing && (
        <div style={S.editBox}>
          <div style={S.emojiRow}>
            {EMOJIS.map((e) => (
              <button
                key={e}
                style={editEmoji === e ? S.emojiActive : S.emojiBtn}
                onClick={() => setEditEmoji(e)}
              >
                {e}
              </button>
            ))}
          </div>
          <input style={S.input} value={editName} onChange={(e) => setEditName(e.target.value)} />
          <div style={S.rowBtns}>
            <button
              style={{ ...S.btn, ...S.btnPrimary, flex: 1 }}
              onClick={() => {
                renameChapter(chapterId, editName, editEmoji);
                setEditing(false);
              }}
            >
              Lagre
            </button>
            <button style={{ ...S.btn, ...S.btnDanger }} onClick={() => setConfirmDelCh(true)}>
              Slett kapittel
            </button>
          </div>
          {confirmDelCh && (
            <div style={S.confirmRow}>
              <span>Slette kapittel og alle spørsmål?</span>
              <button
                style={S.confirmYes}
                onClick={() => {
                  deleteChapter(chapterId);
                  setView("home");
                }}
              >
                Ja
              </button>
              <button style={S.confirmNo} onClick={() => setConfirmDelCh(false)}>
                Nei
              </button>
            </div>
          )}
        </div>
      )}

      <div style={S.chActions}>
        {qCount > 0 && (
          <button
            style={{ ...S.btn, ...S.btnPrimary, flex: 1 }}
            onClick={() => startQuiz(chapterId)}
          >
            ▶&ensp;Start quiz
          </button>
        )}
        <button style={{ ...S.btn, ...S.btnSecondary, flex: 1 }} onClick={() => setView("add")}>
          + Legg til spørsmål
        </button>
      </div>

      {ch.questions.length === 0 && (
        <div style={S.emptyState}>Ingen spørsmål ennå. Legg til ditt første spørsmål!</div>
      )}

      {ch.questions.map((q, i) => {
        const qPct =
          q.stats.attempts > 0 ? Math.round((q.stats.correct / q.stats.attempts) * 100) : null;
        return (
          <div key={q.id} style={S.qItem}>
            <div style={S.qTop}>
              <span style={S.qNum}>{i + 1}.</span>
              <span style={S.qText}>{q.question}</span>
              <button style={S.delBtn} onClick={() => setConfirmDel(q.id)}>
                ✕
              </button>
            </div>
            {qPct !== null && (
              <div style={S.qBar}>
                <div
                  style={{
                    ...S.qBarFill,
                    width: `${qPct}%`,
                    background: qPct >= 70 ? C.green : qPct >= 40 ? C.amber : C.red,
                  }}
                />
                <span style={S.qBarLabel}>
                  {qPct}% ({q.stats.correct}/{q.stats.attempts})
                </span>
              </div>
            )}
            {confirmDel === q.id && (
              <div style={S.confirmRow}>
                <span>Slette?</span>
                <button
                  style={S.confirmYes}
                  onClick={() => {
                    deleteQuestion(chapterId, q.id);
                    setConfirmDel(null);
                  }}
                >
                  Ja
                </button>
                <button style={S.confirmNo} onClick={() => setConfirmDel(null)}>
                  Nei
                </button>
              </div>
            )}
          </div>
        );
      })}

      {att > 0 && (
        <button
          style={{ ...S.btn, ...S.btnGhost, marginTop: 24 }}
          onClick={() => resetStats(chapterId)}
        >
          Nullstill statistikk for dette kapittelet
        </button>
      )}
    </div>
  );
}

/* ═══════ QUIZ ═══════ */
function QuizView({ data, scope, updateStats, setView }) {
  const questions = scope
    ? data.chapters
        .find((c) => c.id === scope)
        ?.questions.map((q) => ({ ...q, chapterId: scope })) || []
    : data.chapters.flatMap((ch) => ch.questions.map((q) => ({ ...q, chapterId: ch.id })));

  const [queue] = useState(() => weightedShuffle(questions));
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [session, setSession] = useState({ correct: 0, wrong: 0 });
  const [done, setDone] = useState(false);

  const cur = queue[idx];

  const pick = (i) => {
    if (showResult) return;
    setSelected(i);
    setShowResult(true);
    const ok = i === cur.correct;
    updateStats(cur.chapterId, cur.id, ok);
    setSession((s) => ({
      correct: s.correct + (ok ? 1 : 0),
      wrong: s.wrong + (ok ? 0 : 1),
    }));
  };

  const next = () => {
    if (idx + 1 >= queue.length) {
      setDone(true);
      return;
    }
    setIdx(idx + 1);
    setSelected(null);
    setShowResult(false);
  };

  if (queue.length === 0) {
    return (
      <div style={{ padding: "60px 20px", textAlign: "center" }}>
        <p style={{ color: C.muted }}>Ingen spørsmål å vise.</p>
        <button
          style={{ ...S.btn, ...S.btnPrimary, marginTop: 16 }}
          onClick={() => setView("home")}
        >
          Tilbake
        </button>
      </div>
    );
  }

  if (done) {
    const t = session.correct + session.wrong;
    const p = t > 0 ? Math.round((session.correct / t) * 100) : 0;
    return (
      <div style={S.doneWrap}>
        <div style={S.doneEmoji}>{p >= 80 ? "🎯" : p >= 50 ? "💪" : "📚"}</div>
        <h2 style={S.doneTitle}>Runde ferdig!</h2>
        <div style={S.donePct}>{p}%</div>
        <p style={S.doneSub}>
          {session.correct} av {t} riktig
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <button
            style={{ ...S.btn, ...S.btnPrimary }}
            onClick={() => {
              setIdx(0);
              setSelected(null);
              setShowResult(false);
              setSession({ correct: 0, wrong: 0 });
              setDone(false);
            }}
          >
            Ny runde
          </button>
          <button style={{ ...S.btn, ...S.btnSecondary }} onClick={() => setView("home")}>
            Hjem
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={S.quizWrap}>
      <div style={S.qzHeader}>
        <button style={S.back} onClick={() => setView("home")}>
          ✕
        </button>
        <div style={S.progBar}>
          <div
            style={{ ...S.progFill, width: `${((idx + 1) / queue.length) * 100}%` }}
          />
        </div>
        <span style={S.progText}>
          {idx + 1}/{queue.length}
        </span>
      </div>

      <h2 style={S.questionBig}>{cur.question}</h2>

      <div style={S.optsWrap}>
        {cur.options.map((o, i) => {
          let st = S.opt;
          if (showResult) {
            if (i === cur.correct) st = { ...st, ...S.optOk };
            else if (i === selected) st = { ...st, ...S.optBad };
            else st = { ...st, opacity: 0.35 };
          }
          return (
            <button key={i} style={st} onClick={() => pick(i)}>
              <span style={S.optLetter}>{String.fromCharCode(65 + i)}</span>
              <span>{o}</span>
            </button>
          );
        })}
      </div>

      {showResult && (
        <div style={{ textAlign: "center", marginTop: 20 }}>
          <div style={selected === cur.correct ? S.fbOk : S.fbBad}>
            {selected === cur.correct
              ? "Riktig! ✓"
              : `Feil — riktig svar: ${String.fromCharCode(65 + cur.correct)}`}
          </div>
          <button style={{ ...S.btn, ...S.btnPrimary, marginTop: 12 }} onClick={next}>
            {idx + 1 >= queue.length ? "Se resultat" : "Neste →"}
          </button>
        </div>
      )}
    </div>
  );
}

/* ═══════ ADD ═══════ */
function AddView({ data, chapterId, addQuestion, setView }) {
  const [selCh, setSelCh] = useState(chapterId || data.chapters[0]?.id || "");
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correct, setCorrect] = useState(0);
  const [saved, setSaved] = useState(false);

  const ok = question.trim() && options.every((o) => o.trim()) && selCh;

  const save = () => {
    if (!ok) return;
    addQuestion(selCh, {
      question: question.trim(),
      options: options.map((o) => o.trim()),
      correct,
    });
    setSaved(true);
    setTimeout(() => {
      setQuestion("");
      setOptions(["", "", "", ""]);
      setCorrect(0);
      setSaved(false);
    }, 700);
  };

  return (
    <div>
      <div style={S.topBar}>
        <button style={S.back} onClick={() => setView(chapterId ? "chapter" : "home")}>
          ← Tilbake
        </button>
      </div>
      <h2 style={S.pageTitle}>Nytt spørsmål</h2>

      <label style={S.label}>Kapittel</label>
      <select style={S.select} value={selCh} onChange={(e) => setSelCh(e.target.value)}>
        {data.chapters.map((ch) => (
          <option key={ch.id} value={ch.id}>
            {ch.emoji} {ch.name}
          </option>
        ))}
      </select>

      <label style={S.label}>Spørsmål</label>
      <textarea
        style={S.textarea}
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Skriv spørsmålet her..."
        rows={3}
      />

      <label style={S.label}>Alternativer (trykk bokstav = riktig svar)</label>
      {options.map((o, i) => (
        <div key={i} style={S.optInput}>
          <button style={correct === i ? S.markActive : S.mark} onClick={() => setCorrect(i)}>
            {String.fromCharCode(65 + i)}
          </button>
          <input
            style={S.inputFlex}
            value={o}
            onChange={(e) => {
              const n = [...options];
              n[i] = e.target.value;
              setOptions(n);
            }}
            placeholder={`Alternativ ${String.fromCharCode(65 + i)}`}
          />
        </div>
      ))}

      <button
        style={{
          ...S.btn,
          ...S.btnPrimary,
          marginTop: 20,
          width: "100%",
          opacity: ok ? 1 : 0.4,
        }}
        onClick={save}
        disabled={!ok}
      >
        {saved ? "✓ Lagret!" : "Lagre spørsmål"}
      </button>
    </div>
  );
}

/* ═══════ COLORS & STYLES ═══════ */
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif&family=DM+Sans:wght@400;500;600;700&display=swap');
  *{box-sizing:border-box;margin:0;padding:0}
  html{height:100%;overflow-y:auto;-webkit-overflow-scrolling:touch}
  body{font-family:'DM Sans',sans-serif;background:#f5efe7;min-height:100%;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
  button{cursor:pointer;font-family:'DM Sans',sans-serif;-webkit-tap-highlight-color:transparent}
  input,textarea,select{font-family:'DM Sans',sans-serif;font-size:16px}
  ::selection{background:#1a3a2a;color:#f5efe7}
  @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
`;

const C = {
  bg: "#f5efe7",
  card: "#fffcf7",
  dark: "#1a1a18",
  green: "#1a3a2a",
  greenL: "#2d8a4e",
  amber: "#c4820e",
  red: "#c0392b",
  muted: "#8a8078",
  border: "#e0d6cc",
  cream: "#eee7db",
};

const S = {
  app: {
    fontFamily: "'DM Sans',sans-serif",
    background: C.bg,
    color: C.dark,
    minHeight: "100vh",
    minHeight: "100dvh",
    maxWidth: 520,
    margin: "0 auto",
    padding: "16px 16px 40px",
  },
  loadWrap: { display: "flex", justifyContent: "center", alignItems: "center", height: "60vh" },
  spinner: {
    width: 28,
    height: 28,
    border: `3px solid ${C.border}`,
    borderTopColor: C.green,
    borderRadius: "50%",
    animation: "spin .7s linear infinite",
  },

  hero: { textAlign: "center", padding: "28px 0 16px" },
  tagline: { fontSize: 10, letterSpacing: 3, color: C.muted, fontWeight: 700 },
  heroTitle: {
    fontFamily: "'Instrument Serif',serif",
    fontSize: 34,
    lineHeight: 1.15,
    color: C.green,
    margin: "6px 0 16px",
  },
  countdown: {
    display: "inline-flex",
    flexDirection: "column",
    alignItems: "center",
    background: C.green,
    color: "#fff",
    borderRadius: 12,
    padding: "10px 22px",
    gap: 1,
  },
  countNum: { fontFamily: "'Instrument Serif',serif", fontSize: 30, lineHeight: 1 },
  countLabel: { fontSize: 10, letterSpacing: 1, textTransform: "uppercase", opacity: 0.75 },

  miniStats: {
    display: "flex",
    justifyContent: "center",
    gap: 6,
    margin: "18px 0",
    fontSize: 13,
    color: C.muted,
  },
  miniStat: {},
  miniDot: { color: C.border },

  btn: {
    border: "none",
    borderRadius: 10,
    padding: "13px 18px",
    fontSize: 14,
    fontWeight: 600,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    transition: "all .15s",
    WebkitTapHighlightColor: "transparent",
  },
  btnBig: {
    background: C.green,
    color: "#fff",
    width: "100%",
    padding: "15px",
    fontSize: 15,
    marginBottom: 24,
  },
  btnPrimary: { background: C.green, color: "#fff" },
  btnSecondary: { background: C.card, color: C.dark, border: `1px solid ${C.border}` },
  btnGhost: { background: "transparent", color: C.muted, border: `1px dashed ${C.border}` },
  btnDanger: { background: "#fdf0ef", color: C.red, border: `1px solid #f0c6c2` },

  sectionHead: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: { fontFamily: "'Instrument Serif',serif", fontSize: 20, color: C.green },
  addSmall: {
    background: "none",
    border: `1px solid ${C.border}`,
    borderRadius: 8,
    padding: "5px 14px",
    fontSize: 13,
    fontWeight: 600,
    color: C.green,
  },

  chapterCard: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    width: "100%",
    background: C.card,
    border: `1px solid ${C.border}`,
    borderRadius: 12,
    padding: "14px 16px",
    marginBottom: 8,
    textAlign: "left",
    animation: "fadeIn .3s ease",
  },
  chEmoji: { fontSize: 28, flexShrink: 0 },
  chInfo: { flex: 1, display: "flex", flexDirection: "column", gap: 2 },
  chName: { fontSize: 15, fontWeight: 600 },
  chMeta: { fontSize: 12, color: C.muted },
  chArrow: { fontSize: 22, color: C.border, fontWeight: 300 },

  emptyState: {
    textAlign: "center",
    color: C.muted,
    fontSize: 13,
    padding: "32px 20px",
    lineHeight: 1.6,
  },

  newChapterBox: {
    background: C.card,
    border: `1px solid ${C.border}`,
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
  },
  emojiRow: { display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 10 },
  emojiBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    border: `1px solid ${C.border}`,
    background: "transparent",
    fontSize: 18,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  emojiActive: {
    width: 36,
    height: 36,
    borderRadius: 8,
    border: `2px solid ${C.green}`,
    background: "#eef5f0",
    fontSize: 18,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  rowBtns: { display: "flex", gap: 8, marginTop: 10 },

  input: {
    width: "100%",
    padding: "10px 14px",
    borderRadius: 8,
    border: `1px solid ${C.border}`,
    fontSize: 16,
    background: C.card,
    outline: "none",
  },
  select: {
    width: "100%",
    padding: "10px 14px",
    borderRadius: 8,
    border: `1px solid ${C.border}`,
    fontSize: 16,
    background: C.card,
    outline: "none",
    marginBottom: 4,
  },
  textarea: {
    width: "100%",
    padding: "10px 14px",
    borderRadius: 8,
    border: `1px solid ${C.border}`,
    fontSize: 16,
    background: C.card,
    outline: "none",
    resize: "vertical",
  },
  label: {
    display: "block",
    fontSize: 11,
    fontWeight: 700,
    color: C.muted,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginBottom: 5,
    marginTop: 16,
  },
  inputFlex: {
    flex: 1,
    padding: "10px 14px",
    borderRadius: 8,
    border: `1px solid ${C.border}`,
    fontSize: 16,
    background: C.card,
    outline: "none",
  },

  topBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  back: {
    background: "none",
    border: "none",
    fontSize: 14,
    color: C.muted,
    fontWeight: 500,
    padding: "6px 0",
  },
  editBtn: {
    background: "none",
    border: "none",
    fontSize: 20,
    color: C.muted,
    padding: "4px 8px",
  },

  chHero: { textAlign: "center", padding: "16px 0 20px" },
  chHeroName: {
    fontFamily: "'Instrument Serif',serif",
    fontSize: 26,
    color: C.green,
    margin: "6px 0 4px",
  },
  chHeroMeta: { fontSize: 13, color: C.muted },
  chActions: { display: "flex", gap: 8, marginBottom: 20 },
  editBox: {
    background: C.card,
    border: `1px solid ${C.border}`,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },

  qItem: { padding: "12px 0", borderBottom: `1px solid ${C.border}` },
  qTop: { display: "flex", alignItems: "flex-start", gap: 6 },
  qNum: { fontSize: 12, fontWeight: 700, color: C.muted, minWidth: 20 },
  qText: { flex: 1, fontSize: 13, lineHeight: 1.45, fontWeight: 500 },
  delBtn: {
    background: "none",
    border: "none",
    fontSize: 13,
    color: C.muted,
    opacity: 0.4,
    padding: "2px 4px",
  },
  qBar: {
    position: "relative",
    height: 20,
    background: C.cream,
    borderRadius: 5,
    marginTop: 6,
    overflow: "hidden",
  },
  qBarFill: {
    position: "absolute",
    left: 0,
    top: 0,
    height: "100%",
    borderRadius: 5,
    transition: "width .4s",
  },
  qBarLabel: {
    position: "relative",
    zIndex: 1,
    fontSize: 10,
    fontWeight: 600,
    lineHeight: "20px",
    paddingLeft: 8,
  },
  confirmRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
    fontSize: 12,
    color: C.muted,
  },
  confirmYes: {
    background: C.red,
    color: "#fff",
    border: "none",
    borderRadius: 6,
    padding: "3px 10px",
    fontSize: 11,
    fontWeight: 600,
  },
  confirmNo: {
    background: "none",
    color: C.muted,
    border: `1px solid ${C.border}`,
    borderRadius: 6,
    padding: "3px 10px",
    fontSize: 11,
  },

  pageTitle: {
    fontFamily: "'Instrument Serif',serif",
    fontSize: 22,
    color: C.green,
    marginBottom: 4,
  },
  optInput: { display: "flex", gap: 8, alignItems: "center", marginBottom: 8 },
  mark: {
    width: 34,
    height: 34,
    borderRadius: 8,
    border: `1.5px solid ${C.border}`,
    background: C.card,
    fontWeight: 700,
    fontSize: 13,
    color: C.muted,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  markActive: {
    width: 34,
    height: 34,
    borderRadius: 8,
    border: `1.5px solid ${C.green}`,
    background: C.green,
    fontWeight: 700,
    fontSize: 13,
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  quizWrap: { paddingTop: 4 },
  qzHeader: { display: "flex", alignItems: "center", gap: 10, marginBottom: 24 },
  progBar: {
    flex: 1,
    height: 5,
    background: C.cream,
    borderRadius: 3,
    overflow: "hidden",
  },
  progFill: {
    height: "100%",
    background: C.green,
    borderRadius: 3,
    transition: "width .35s ease",
  },
  progText: {
    fontSize: 12,
    color: C.muted,
    fontWeight: 600,
    minWidth: 38,
    textAlign: "right",
  },
  questionBig: {
    fontFamily: "'Instrument Serif',serif",
    fontSize: 22,
    lineHeight: 1.35,
    marginBottom: 22,
  },
  optsWrap: { display: "flex", flexDirection: "column", gap: 9 },
  opt: {
    display: "flex",
    alignItems: "flex-start",
    gap: 12,
    padding: "13px 14px",
    background: C.card,
    border: `1.5px solid ${C.border}`,
    borderRadius: 10,
    textAlign: "left",
    fontSize: 14,
    lineHeight: 1.4,
    transition: "all .15s",
    WebkitTapHighlightColor: "transparent",
  },
  optOk: { borderColor: C.greenL, background: "#e8f5ec" },
  optBad: { borderColor: C.red, background: "#fdf0ef" },
  optLetter: {
    fontWeight: 700,
    fontSize: 12,
    color: C.green,
    minWidth: 22,
    height: 22,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
    background: C.cream,
    flexShrink: 0,
  },
  fbOk: { color: C.greenL, fontWeight: 700, fontSize: 15 },
  fbBad: { color: C.red, fontWeight: 600, fontSize: 14 },

  doneWrap: { textAlign: "center", padding: "48px 20px" },
  doneEmoji: { fontSize: 48, marginBottom: 10 },
  doneTitle: {
    fontFamily: "'Instrument Serif',serif",
    fontSize: 26,
    color: C.green,
    marginBottom: 6,
  },
  donePct: { fontFamily: "'Instrument Serif',serif", fontSize: 52, color: C.dark },
  doneSub: { fontSize: 14, color: C.muted, marginBottom: 24 },
};
