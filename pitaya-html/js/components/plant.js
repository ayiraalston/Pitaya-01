// Pitaya plant. Props: stage (0 seeds, 1 sprout, 2 bud, 3 flower, 4+ fruit), label, class.
(function () {
  "use strict";
  const { t, component } = window.Pitaya;

  component("plant", {
    template: `
    <svg viewbox="0 0 180 200" role="img" data-bind="aria-label:label">
      <ellipse cx="90" cy="184" rx="62" ry="10" fill="var(--secondary)"></ellipse>
      <path d="M48 139h84l-10 45H58l-10-45Z" fill="var(--plum)"></path>
      <path d="M44 132h92v16H44z" rx="8" fill="var(--pitaya-soft)"></path>
      <g data-if="seed" fill="var(--plum)">
        <ellipse cx="80" cy="125" rx="4" ry="7"></ellipse>
        <ellipse cx="96" cy="122" rx="4" ry="7"></ellipse>
        <ellipse cx="108" cy="127" rx="4" ry="7"></ellipse>
      </g>
      <path data-if="grown" d="M90 134C88 105 91 74 91 45" stroke="var(--leaf-dark)" stroke-width="7" stroke-linecap="round"></path>
      <path data-if="grown" d="M89 108C60 109 48 95 51 77c24-2 38 9 38 31ZM91 84c27 0 40-14 39-32-24-3-38 8-39 32Z" fill="var(--leaf)"></path>
      <div data-if="grown" class="contents">
        <path data-if="leafy" d="M90 66C66 62 58 47 63 31c21 3 31 15 27 35Z" fill="var(--leaf)"></path>
      </div>
      <div data-if="grown" class="contents">
        <path data-if="bud" d="M92 45c-12-12-8-27 3-31 13 8 13 21-3 31Z" fill="var(--pitaya)"></path>
      </div>
      <div data-if="grown" class="contents">
        <g data-if="blooming" transform="translate(92 30)">
          <g data-if="flower" fill="var(--cream)" stroke="var(--border)">
            <ellipse rx="10" ry="25" transform="rotate(0) translate(0 -13)"></ellipse>
            <ellipse rx="10" ry="25" transform="rotate(60) translate(0 -13)"></ellipse>
            <ellipse rx="10" ry="25" transform="rotate(120) translate(0 -13)"></ellipse>
            <ellipse rx="10" ry="25" transform="rotate(180) translate(0 -13)"></ellipse>
            <ellipse rx="10" ry="25" transform="rotate(240) translate(0 -13)"></ellipse>
            <ellipse rx="10" ry="25" transform="rotate(300) translate(0 -13)"></ellipse>
          </g>
          <path data-if="fruit" d="M0 26C-24 22-31 7-26-9c5-15 21-20 26-20s21 5 26 20c5 16-2 31-26 35Z" fill="var(--pitaya)"></path>
          <path data-if="fruit" d="M-18-17-28-30l20 9M18-17l28-13-20 9M0-24V-39" fill="none" stroke="var(--leaf)" stroke-width="5" stroke-linecap="round"></path>
          <path data-if="fruit" d="M0 17c-14-2-18-11-15-20 3-8 12-11 15-11s12 3 15 11c3 9-1 18-15 20Z" fill="var(--cream)"></path>
          <g data-if="fruit" fill="var(--plum)">
            <circle cx="-5" cy="-5" r="1.6"></circle>
            <circle cx="6" cy="0" r="1.6"></circle>
            <circle cx="-4" cy="7" r="1.6"></circle>
          </g>
          <circle data-if="flower" r="8" fill="var(--pitaya-soft)"></circle>
        </g>
      </div>
    </svg>`,
    data: ({ stage = 2, label }) => {
      const level = Math.max(0, Math.min(5, Number(stage)));
      return {
        label: label || t("Planta de pitaya em crescimento", "Growing pitaya plant"),
        seed: level === 0,
        grown: level > 0,
        leafy: level >= 2,
        bud: level === 2,
        blooming: level >= 3,
        flower: level === 3,
        fruit: level > 3,
      };
    },
  });
})();
