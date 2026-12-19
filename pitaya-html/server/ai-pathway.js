// Validates AI-proposed pathways against approved lesson IDs and skill prerequisites.
// Ensures AI never invents lessons, never repeats demonstrated skills unnecessarily,
// and always places unmet prerequisites before dependent lessons.
"use strict";
const content = require("./content.js");

const blueprintById = (id) => content.lessonBlueprints.find((item) => item.id === id) || null;
const blueprintByCompetency = (competencyId) =>
  content.lessonBlueprints.find((item) => item.competencyId === competencyId) || null;

/**
 * Validates and repairs an AI-proposed list of lesson IDs:
 * 1. Drops unknown / unapproved lesson IDs and duplicates.
 * 2. Inserts unmet prerequisite lessons (that exist in the approved catalog) before dependent lessons.
 * 3. Removes lessons whose competency is already demonstrated, unless needed as a prerequisite.
 * 4. Keeps the final list between 3 and 4 approved lessons (backfilling from fallbackIds if needed).
 */
function validateAndRepairPathway(
  proposedLessonIds,
  competencyEvidence = [],
  fallbackLessonIds = [],
) {
  const demonstrated = new Set(
    (competencyEvidence || [])
      .filter((row) => ["demonstrated", "credential_earned"].includes(row.status))
      .map((row) => row.competency_id || row.competencyId),
  );

  const approvedIds = new Set(content.lessonBlueprints.map((item) => item.id));
  const removedInvalid = [];
  const addedPrerequisites = [];
  const skippedDemonstrated = [];

  const cleaned = [];
  for (const id of proposedLessonIds || []) {
    if (!approvedIds.has(id)) {
      removedInvalid.push(id);
      continue;
    }
    if (!cleaned.includes(id)) cleaned.push(id);
  }

  // Filter out demonstrated skills first, then resolve prerequisites in topological order.
  const ordered = [];
  const visit = (lessonId, isPrereq = false) => {
    if (ordered.includes(lessonId)) return;
    const blueprint = blueprintById(lessonId);
    if (!blueprint) return;
    const competency = content.getCompetency(blueprint.competencyId);
    if (!isPrereq && demonstrated.has(blueprint.competencyId)) {
      skippedDemonstrated.push(lessonId);
      return;
    }
    if (competency && Array.isArray(competency.prerequisites)) {
      for (const prereqCompId of competency.prerequisites) {
        if (demonstrated.has(prereqCompId)) continue;
        const prereqLesson = blueprintByCompetency(prereqCompId);
        if (prereqLesson && !ordered.includes(prereqLesson.id)) {
          if (!cleaned.includes(prereqLesson.id)) addedPrerequisites.push(prereqLesson.id);
          visit(prereqLesson.id, true);
        }
      }
    }
    if (!ordered.includes(lessonId)) ordered.push(lessonId);
  };

  for (const id of cleaned) visit(id, false);

  // Backfill from deterministic fallback (or catalog) if fewer than 3 lessons remain.
  const backfillPool = [
    ...(fallbackLessonIds || []),
    ...content.lessonBlueprints.map((item) => item.id),
  ];
  for (const id of backfillPool) {
    if (ordered.length >= 3) break;
    if (!approvedIds.has(id) || ordered.includes(id)) continue;
    const bp = blueprintById(id);
    if (bp && demonstrated.has(bp.competencyId)) continue;
    visit(id, false);
  }
  // If learner already demonstrated almost everything, allow fallback lessons so pathway is not empty.
  for (const id of backfillPool) {
    if (ordered.length >= 3) break;
    if (approvedIds.has(id) && !ordered.includes(id)) ordered.push(id);
  }

  const finalLessons = ordered.slice(0, 4);
  return {
    lessonIds: finalLessons,
    valid: removedInvalid.length === 0 && addedPrerequisites.length === 0 && finalLessons.length >= 3,
    removedInvalid,
    addedPrerequisites,
    skippedDemonstrated,
  };
}

module.exports = { validateAndRepairPathway };
