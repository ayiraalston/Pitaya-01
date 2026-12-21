# Measured skills and lessons

The baseline is commit `31e29bd`. The current diagnostic combines foundational skills, career questions and pathway tags. Finance therefore measures 11 distinct skills. Five had lesson blueprints and six were missing. The earlier ten-skill figure does not identify which skill was excluded.

| Skill | Lesson ID | Finance | Baseline |
| --- | --- | --- | --- |
| SEC-01 | lesson-safe-recruitment | Yes | Missing |
| SEC-05 | lesson-phishing | Yes | Missing |
| DIG-02 | lesson-copy-paste | Yes | Missing |
| DIG-03 | lesson-downloads | Yes | Missing |
| CLD-04 | lesson-drive-viewer | Yes | Missing |
| ERP-01 | lesson-order-search | Yes | Missing |
| EML-03 | lesson-eml-forward | Yes | Existing |
| JOB-04 | lesson-job-upload | Yes | Existing |
| XLS-03 | lesson-xls-sum | Yes | Existing |
| XLS-05 | lesson-xls-filter | Yes | Existing |
| DOC-05 | lesson-doc-pdf | Yes | Existing |
| WPP-03 | lesson-wpp-replies | No | Existing |
| EML-04 | lesson-email-attachment | No | Missing |
| VDO-02 | lesson-meeting-mic | No | Missing |
| POS-03 | lesson-pix-receipt | No | Missing |
| CRM-01 | lesson-customer-record | No | Missing |
| INV-02 | lesson-stock | No | Missing |

## Maintaining the catalog

1. Use the existing competency ID as the join key. Register a unique lesson ID in `js/data/content.js`. The eleven new blueprints estimate five minutes each.
2. Pair a bilingual workplace situation with three screen states and actions in `server/lesson-catalog.js`. Screens are illustrative. The two spreadsheet assignments retain their existing visual worksheets and numeric tasks.
3. Check practice items, explanations and server keys in both languages. The new lessons reuse the two diagnostic items for each skill. Lesson practice never adds diagnostic evidence or issues credentials.
4. Run `npm test` in `server/`. Check both languages on a phone and with keyboard navigation before release. Have a bilingual educator review new copy and confirm the duration estimates.

The server sends the approved IDs, requested ID, reviewed steps and limited learning preferences to the optional model. It accepts only the requested ID and an existing step number to highlight. The default is step one. Pathway order, instructional text and grading come from application rules and the catalog.

## Safety references

- Recruitment fees and fake vacancies — [Brazilian Ministry of Justice fraud guide](https://www.gov.br/mj/pt-br/assuntos/alianca-nacional-de-combate-a-fraudes-bancarias-digitais/glossario_final_iniciativa_1-8_v10.pdf)
- Suspicious links and independent verification — [CERT.br safety guidance](https://cartilha.cert.br/fasciculos/comercio-via-internet/fasciculo-comercio-via-internet.pdf)
- Checking a Pix receipt against account records — [Banco Central do Brasil](https://www.bcb.gov.br/meubc/faqs/p/vitima-fez-um-pix-e-caiu-em-um-golpe)
