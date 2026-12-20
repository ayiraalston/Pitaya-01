# Skill results v1 for Members 2 and 3

Use the authenticated response from `generateLearningPath` or the `learningPath` field of `getBootstrap` after generation. The server recomputes the view from current evidence on reload. The saved lesson IDs record the selection at generation time.

## Stable identifiers

Join on `skillId`. It equals `competencies[].id` in `js/data/content.js`, the lesson blueprint's `competencyId`, the diagnostic evidence key and the database's `competency_id`. For example, `XLS-03` means SUM, `XLS-05` means filtering and `WPP-03` means chat quick replies. Resolve translated names with `PitayaData.getCompetency(skillId).name`. Keep IDs stable across translations and content revisions.

## Example excerpt

```json
{
  "schemaVersion": 1,
  "pathwayType": "finance",
  "results": [
    {
      "skillId": "XLS-03",
      "required": true,
      "status": "gap",
      "answered": 2,
      "correct": 1,
      "transferable": false,
      "lessonId": "lesson-xls-sum"
    }
  ],
  "recommendations": [
    {
      "skillId": "XLS-03",
      "lessonId": "lesson-xls-sum",
      "why": {
        "pt": "O diagnóstico indicou que vale praticar “Conferir totais em uma planilha” (1 de 2 acertos).",
        "en": "Your diagnostic suggests practicing “Check totals in a spreadsheet” (1 of 2 correct)."
      }
    }
  ],
  "lessonIds": ["lesson-xls-sum"]
}
```

## Integration

- Member 2 can render ordered recommendations with `why.pt` or `why.en`. Each recommendation has a reviewed lesson. The parallel `lessonIds` array preserves the existing client contract. An empty array is valid.
- Member 3 can compare results and ordered recommendations across synthetic profiles. Exclude the database record ID from comparisons. Age, identity and work status are absent from the selection inputs. Run `node --test test/pathway.test.js test/fairness.test.js` from `server/` for offline checks.
- `required` marks the diagnostic skill set for the selected career. Additional interests may extend it. A null `lessonId` means the catalog lacks a reviewed lesson for that skill.
- `not_assessed` means zero responses, `pending` means one, and `gap` means a completed pair with fewer than two correct. Two correct answers or an earned credential yield `demonstrated`. Counts describe diagnostic answers only. A credential can therefore establish proficiency with zero diagnostic answers.
- `transferable` flags a connection to prior work. It never changes evidence or awards competence.
- Foundational gaps come first, then other gaps, then remaining topics. Reviewed prerequisites precede their dependents. Demonstrated topics are skipped. The résumé lesson is optional for people focused only on their current job or business.
