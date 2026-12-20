// Store only the preferred work city for this tab. No GPS or home address needed.
Pitaya.jobLocation = function (update) {
  const cities = [...new Set(PitayaData.currentJobs().map(job => job.city))].sort();
  const state = {
    city: "",
    cities: cities.map(city => ({ key: city, city })),
    changeCity(event) {
      state.city = event.target.value;
      try { sessionStorage.setItem("pitaya.jobCity", state.city); } catch {}
      update();
    },
  };
  try {
    const previous = sessionStorage.getItem("pitaya.jobCity");
    if (cities.includes(previous)) state.city = previous;
  } catch {}
  return state;
};

Pitaya.component("job-location", {
  template: `<label class="block my-4">
    <span class="font-semibold" data-en="Show jobs in this city first">Mostrar primeiro as vagas desta cidade</span>
    <select class="block w-full rounded-xl border bg-background p-4" data-bind="value:city onchange:changeCity">
      <option value="" data-en="Any city">Qualquer cidade</option>
      <option data-each="cities" data-bind="value:city" data-text="city"></option>
    </select>
  </label>`,
  data: ({ location }) => location,
});
