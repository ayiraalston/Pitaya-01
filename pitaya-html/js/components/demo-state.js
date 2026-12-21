// Marlene's demo: progress saved only in this browser, and local answers.
// Account answer keys stay on the server (server/grading.js).
(function () {
  "use strict";
  const P = window.Pitaya;
  const { demoProfiles, getBlueprint, parseWorkValue } = window.PitayaData;
  const STORE = "kare-demo-state";

  // Every demo question not listed here has "A" as its answer.
  const answers = {
    "XLS-03-W001": "B",
    "XLS-03-W002": "C",
    "XLS-03-W004": "B",
    "XLS-03-W005": "C",
    "XLS-05-W002": "B",
    "XLS-05-W003": "C",
    "EML-03-Q001": "B",
  };
  const workValues = {
    "XLS-03-W002": 750,
    "XLS-03-W003": 787.5,
    "XLS-03-W004": 212.5,
    "XLS-05-W002": 750,
    "XLS-05-W003": 2,
  };

  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORE) || "{}");
  } catch {
    /* Start again when the saved state cannot be read. */
  }

  function sessionName() {
    try {
      const session = JSON.parse(localStorage.getItem("pitaya:session") || "null");
      return session && typeof session.name === "string" && session.name.trim()
        ? session.name.trim()
        : null;
    } catch {
      return null;
    }
  }

  function withSessionName(profile) {
    if (!profile) return null;
    const customName = sessionName();
    return customName ? { ...profile, name: customName } : profile;
  }

  const DEFAULT_COMPLETED = [
    "lesson-eml-forward",
    "lesson-xls-sum",
    "lesson-xls-filter",
    "lesson-wpp-replies",
  ];

  const demo = (P.demo = {
    profile: withSessionName(demoProfiles.find((item) => item.id === saved.profileId) || null),
    completed:
      Array.isArray(saved.completed) && saved.completed.length > 0
        ? saved.completed
        : [...DEFAULT_COMPLETED],

    start(profile) {
      demo.profile = withSessionName(profile);
      demo.completed = [...DEFAULT_COMPLETED];
      demo.save();
    },
    complete(lessonId) {
      if (!demo.completed.includes(lessonId)) demo.completed.push(lessonId);
      demo.save();
    },
    save() {
      try {
        const state = { profileId: demo.profile.id, completed: demo.completed };
        localStorage.setItem(STORE, JSON.stringify(state));
      } catch {
        /* no-op */
      }
    },
    restart() {
      localStorage.removeItem(STORE);
      P.go("index.html");
    },

    /** The lesson in the address (?id=...), or the first one of the pathway. */
    lesson: () => getBlueprint(P.param("id")) || getBlueprint(demoProfiles[0].lessonIds[0]),
    isCorrect: (question, selected) => selected === (answers[question.id] || "A"),
    isWorkCorrect(question, text) {
      const expected = workValues[question.id];
      const value = parseWorkValue(text);
      return expected === undefined || (value !== undefined && Math.abs(value - expected) < 0.005);
    },
  });
})();
