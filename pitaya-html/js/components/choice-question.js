// One questionnaire question: title, listen button, picture answers and optional voice answer.
// Props: question, selected (list of ids), onChange(ids), compact (no title: the page shows it).
(function () {
  "use strict";
  const { t, local, component } = window.Pitaya;
  const { chooseAnswer } = window.PitayaData;

  component("choice-question", {
    template: `
    <div>
      <div class="choice-head">
        <div>
          <h1 data-if="showTitle" class="choice-title" data-text="title"></h1>
          <p data-if="hint" data-text="hint"></p>
          <p data-text="instruction"></p>
        </div>
        <div data-component="listen-button" data-props="text:spoken"></div>
      </div>
      <div class="answer-grid" role="group" data-bind="aria-label:title">
        <button data-each="options" class="answer" data-class="active ? is-on" type="button" data-bind="onclick:choose aria-pressed:pressed"><span class="answer-picture"><svg data-each="pictures" data-bind="data-icon:icon" data-icon="check"></svg></span><span data-text="label"></span><svg data-if="active" data-icon="check" class="answer-check"></svg></button>
      </div>
      <div data-component="voice-answer" data-props="name:key options:spokenOptions multiple:multiple onPick:pick"></div>
    </div>`,
    data: ({ question, selected, onChange, compact }) => {
      const choose = (current, id) => chooseAnswer(question, current, id);
      const options = question.options.map((option) => ({ id: option.id, label: local(option.label) }));
      return {
        key: question.id,
        title: local(question.title),
        showTitle: !compact,
        hint: local(question.hint),
        multiple: question.multiple,
        instruction: question.multiple
          ? t("Escolha uma ou mais respostas.", "Choose one or more answers.")
          : t("Escolha uma resposta.", "Choose one answer."),
        spoken: [question.title, question.hint]
          .filter(Boolean)
          .map(local)
          .concat(options.map((option) => option.label.replace(/\.?$/, ".")))
          .join(" "),
        options: question.options.map((option, index) => ({
          key: option.id,
          label: options[index].label,
          pictures: option.icon ? [{ icon: option.icon }] : [],
          active: selected.includes(option.id),
          pressed: String(selected.includes(option.id)),
          choose: () => onChange(choose(selected, option.id)),
        })),
        spokenOptions: options,
        // Speaking adds answers; it never removes one that was already chosen.
        pick: (ids) =>
          onChange(ids.reduce((list, id) => (list.includes(id) ? list : choose(list, id)), selected)),
      };
    },
  });
})();
