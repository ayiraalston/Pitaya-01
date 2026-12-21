// Learner progress and practice answers stay in this browser.
// Account answer keys stay on the server (server/grading.js).
(function () {
  "use strict";
  const P = window.Pitaya;
  const { demoProfiles, getBlueprint, parseWorkValue } = window.PitayaData;
  const STORE = "kare-demo-state";

  // Every demo question not listed here has "A" as its answer.
  const answers = {
    "SEC-01-DEMO": "B", "SEC-05-DEMO": "B", "DIG-03-DEMO": "C",
    "CLD-04-DEMO": "C", "POS-03-DEMO": "B", "INV-02-DEMO": "C",
    "XLS-03-W001": "B",
    "XLS-03-W002": "C",
    "XLS-03-W004": "B",
    "XLS-03-W005": "C",
    "XLS-05-W002": "B",
    "XLS-05-W003": "C",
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

  const defaults = () => ({ q1: [], q4: [], q5: [], q6: [], q7: [], q11: [] });
  // Earlier sign-ins preloaded four example lessons before the first quiz.
  if (!saved.version && sessionName() && !saved.answers && saved.completed?.join(",") ===
      "lesson-eml-forward,lesson-xls-sum,lesson-xls-filter,lesson-wpp-replies") {
    saved = { profileId: "learner" };
  }
  const profile = saved.profileId === "learner" ? { id: "learner" }
    : demoProfiles.find(item => item.id === saved.profileId);
  const demo = (P.demo = {
    answers: { ...defaults(), ...saved.answers },
    responses: saved.version === 2 ? saved.responses || {} : {},
    resetQuiz(answers = demo.answers) {
      demo.answers = answers;
      demo.responses = {};
      demo.save();
    },
    profile: withSessionName(profile),
    get configured() { return this.answers.q5.length > 0 && this.answers.q7.length > 0; },
    get started() { return Object.keys(this.responses).length > 0; },
    get experienceArea() {
      const areas = { finance: "finance", customer: "service", food: "service", retail: "retail",
        entrepreneur: "retail", admin: "administrative", logistics: "logistics" };
      return this.answers.q4.map(id => areas[id]).find(Boolean) || this.area || "administrative";
    },
    completed: saved.completed || [],
    practiceProgress: saved.practiceProgress || {},
    toLearn: saved.toLearn || [], // Skills added from the job agent.

    start(profile) {
      demo.profile = withSessionName(profile);
      demo.completed = [];
      demo.practiceProgress = {};
      demo.toLearn = [];
      demo.resetQuiz(defaults());
    },
    complete(lessonId) {
      if (!demo.completed.includes(lessonId)) demo.completed.push(lessonId);
      demo.save();
    },
    setSkillToLearn(skillId, wanted) {
      demo.toLearn = demo.toLearn.filter((id) => id !== skillId);
      if (wanted) demo.toLearn.push(skillId);
      demo.save();
    },
    save() {
      try {
        const state = { profileId: demo.profile.id, completed: demo.completed,
          version: 2, practiceProgress: demo.practiceProgress, toLearn: demo.toLearn, answers: demo.answers, responses: demo.responses };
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
    lesson: () => getBlueprint(P.param("id")) || getBlueprint(demo.plan?.()[0]?.lessonId || demo.queue?.[0]?.competencyId || "EML-03"),
    isCorrect: (question, selected) => selected === (question.correctChoice || answers[question.id] || "A"),
    isWorkCorrect(question, text) {
      const expected = workValues[question.id];
      const value = parseWorkValue(text);
      return expected === undefined || (value !== undefined && Math.abs(value - expected) < 0.005);
    },
  });
})();
