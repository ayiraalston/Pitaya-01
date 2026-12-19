// Turns what someone said into one of the answers on the screen. Nothing is sent anywhere.
// Plain script: in the browser everything is added to window.PitayaData; the tests load it with require().
(function (root) {
  "use strict";
  const data = (root.PitayaData = root.PitayaData || {});
  const words = (list) => new Set(list.split(" "));

  // Small words that say nothing about the answer.
  const SMALL = words(
    "a o as os e em de da do das dos um uma para por que com no na nos nas eu meu minha quero gosto prefiro ja usei " +
      "the an and or of to in on for with my me i it is am be would like want some ou outra other",
  );
  // "Letra B", "option two": the word before the letter, and how letters may be written down.
  const BEFORE_LETTER = words("letra opcao resposta alternativa letter option answer choice");
  const LETTERS = { a: "A ah", b: "B be bee", c: "C ce se see sea", d: "D de dee", e: "E eh" };
  const NOT_SURE = /\b(nao sei|nao tenho certeza|don t know|do not know|not sure|no idea)\b/;
  const NEGATIVE = /\b(nao|nunca|nem|not|don t|never|no)\b/;

  const clean = (text) =>
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/wi-fi/g, "wifi")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const keywords = (text) => [...new Set(clean(text).split(" "))].filter((w) => w && !SMALL.has(w));

  /**
   * options: [{ id, label, letter? }]. `letter` is set when the screen shows A, B, C…
   * Returns the matching ids. When the speech is unclear it returns [], and the person taps instead.
   */
  function matchSpokenAnswer(spoken, options, multiple = false) {
    const said = clean(spoken);
    if (!said) return [];

    if (options.some((option) => option.letter)) {
      const parts = said.split(" ").filter((word) => !BEFORE_LETTER.has(word));
      const letter =
        parts.length === 1 &&
        Object.keys(LETTERS).find((key) => words(LETTERS[key].toLowerCase()).has(parts[0]));
      const found = letter && options.find((option) => option.letter.toLowerCase() === letter);
      if (found) return [found.id];
    }

    const exact = options.find((option) => clean(option.label) === said);
    if (exact) return [exact.id];
    if (NOT_SURE.test(said)) {
      const unsure = options.find(
        (option) =>
          ["unsure", "recommend"].includes(option.id) || NOT_SURE.test(clean(option.label)),
      );
      return unsure ? [unsure.id] : [];
    }

    // "I do not want Excel" must not choose Excel, and "I worked in a kitchen" must not choose
    // "I have not worked yet".
    const negative = NEGATIVE.test(said);
    const possible = options.filter((option) => {
      const label = NEGATIVE.test(clean(option.label));
      return negative ? label : !(label && ["none", "unsure", "recommend"].includes(option.id));
    });
    const heard = new Set(keywords(spoken));
    const scores = possible
      .map((option) => {
        const label = keywords(option.label);
        const found = label.filter((word) => heard.has(word));
        // A word that only this answer has is enough; shared words need most of the label.
        const unique = found.some(
          (word) =>
            word.length > 3 && options.filter((o) => keywords(o.label).includes(word)).length === 1,
        );
        const part = label.length ? found.length / label.length : 0;
        return { id: option.id, part, good: part >= 0.6 || (unique && part >= 0.25) };
      })
      .filter((item) => item.good)
      .sort((a, b) => b.part - a.part);
    if (!scores.length) return [];
    if (multiple) return scores.map((item) => item.id);
    if (scores.length > 1 && scores[0].part === scores[1].part) return [];
    return [scores[0].id];
  }

  data.matchSpokenAnswer = matchSpokenAnswer;
  if (typeof module !== "undefined") module.exports = data;
})(typeof globalThis !== "undefined" ? globalThis : window);
