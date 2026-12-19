// Answer keys and scoring. This file stays on the server: browsers never receive it.
"use strict";
const { diagnosticQuestions } = require("./content.js");
const { gradeAnswers } = require("./engine.js");

const answerKey = {
  "DIG-02-Q002": "B",
  "DIG-03-Q002": "C",
  "EML-04-Q002": "B",
  "SEC-01-Q002": "C",
  "SEC-05-Q002": "B",
  "CLD-04-Q002": "C",
  "VDO-02-Q002": "B",
  "POS-03-Q002": "C",
  "CRM-01-Q002": "B",
  "ERP-01-Q002": "C",
  "INV-02-Q002": "B",
  "XLS-03-W001": "B",
  "XLS-03-W002": "C",
  "XLS-03-W003": "A",
  "XLS-03-W004": "B",
  "XLS-03-W005": "C",
  "XLS-05-W001": "A",
  "XLS-05-W002": "B",
  "XLS-05-W003": "C",
  "XLS-05-W004": "A",
  "DIG-02-Q001": "A",
  "DIG-03-Q001": "A",
  "EML-03-Q001": "B",
  "EML-03-Q002": "A",
  "EML-03-Q003": "A",
  "EML-03-Q004": "A",
  "EML-03-Q005": "A",
  "EML-04-Q001": "A",
  "SEC-01-Q001": "A",
  "SEC-05-Q001": "A",
  "CLD-04-Q001": "A",
  "JOB-04-Q001": "A",
  "XLS-03-Q001": "A",
  "XLS-03-Q002": "A",
  "XLS-03-Q003": "A",
  "XLS-03-Q004": "A",
  "XLS-03-Q005": "A",
  "XLS-05-Q001": "A",
  "DOC-05-Q001": "A",
  "WPP-03-Q001": "A",
  "VDO-02-Q001": "A",
  "POS-03-Q001": "A",
  "CRM-01-Q001": "A",
  "ERP-01-Q001": "A",
  "INV-02-Q001": "A",
  "XLS-05-Q002": "A",
  "JOB-04-Q002": "A",
  "DOC-05-Q002": "A",
  "WPP-03-Q002": "A",
};

const workProductKey = {
  "XLS-03-W002": 750,
  "XLS-03-W003": 787.5,
  "XLS-03-W004": 212.5,
  "XLS-05-W002": 750,
  "XLS-05-W003": 2,
};

function isCorrectAnswer(questionId, selectedOption) {
  return answerKey[questionId] === selectedOption;
}

function gradeWorkplacePractice(questionId, selectedOption, workValue) {
  const expected = workProductKey[questionId];
  return (
    isCorrectAnswer(questionId, selectedOption) &&
    (expected === undefined ||
      (workValue !== undefined && Math.abs(workValue - expected) < 0.005))
  );
}

const assessmentQuestions = (competencyId) =>
  diagnosticQuestions.filter((question) => question.competencyId === competencyId).slice(0, 5);

function gradeAssessment(competencyId, answers) {
  const questions = assessmentQuestions(competencyId);
  return { questions, result: gradeAnswers(questions, answers, answerKey) };
}

module.exports = {
  isCorrectAnswer,
  gradeWorkplacePractice,
  assessmentQuestions,
  gradeAssessment,
};
