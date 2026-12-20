# Pitaya demonstration

Start the server with `node server/server.js` from `pitaya-html` and open [the demo](http://localhost:3000/demo/). Use the fictional Marlene profile. Entering again starts a clean demo in this browser. The static demo also works by opening `demo/index.html` directly.

## A three-minute walkthrough

1. Choose **Enter** and use Marlene’s prefilled answers. Her first topic is Excel. Answer the two spreadsheet questions with **I don’t know yet**. Answer the safety and email scenarios by checking the employer independently and keeping internal information private.
2. Compare the reported experience with the three scored results. Open **View personalized pathway**. If both other topics scored 2/2, only spreadsheet totals appear.
3. Open the lesson. Check an incorrect answer, read the explanation and select **Get a hint from Lia**. Choose **Practice this topic again**. Two consecutive correct checks finish the lesson. Practice updates the garden and never issues a credential.
4. In **Learn**, retake the diagnostic with the same career. This time solve both spreadsheet tasks but miss both safety questions. Show how the same total score now produces a different first lesson.
5. Open **Opportunities**. Compare skill-based ordering with hybrid work or Perus first. Open the job agent, start it, then use **Skip to the jobs**. Add a missing skill and find it in Learn. The agent uses demonstrated quiz skills. Its skill switches are temporary what-if controls.
6. Optional second example: change the first topic to **Artificial intelligence**. Miss both AI checks, then open the first lesson and review the invented refund promise.

## Claims and limits

- This browser-only demo measures three topics with two questions each. A 2/2 skips the topic. An explicitly chosen topic comes first if it still needs practice. The signed-in diagnostic covers a wider skill set.
- Job ads are fictional. Location and work mode guide sorting. The app does not verify vacancies, predict employment or estimate travel times. External search buttons open a separate service.
- Topic selection, scoring, reinforcement and job matching use rules. The optional hint model can only select an existing reviewed step. The interface identifies a model selection separately from a local hint.
- The new hint endpoint is off by default. It requires explicit server opt-in via `PITAYA_DEMO_HINTS=on` and a configured Lovable gateway key. Keep keys server-side. A live request may be billable. No key is needed for the walkthrough.
- Hint requests use the lesson ID, question ID and selected option. Identical requests share a cache. At most 30 model attempts per UTC day per server process are allowed for this endpoint, with a 160-token output limit each. Restarts reset this in-memory counter. This does not cap the separate companion or authenticated AI features.
- Use `cd server && npm test` for synthetic regression checks. No paid AI or real learner records are required.
