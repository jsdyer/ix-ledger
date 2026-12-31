import { services, periods } from "./vanix-fees.mjs?v=vanix27";
import { money } from "./fee-table.mjs";

export const rates = services.map(
  ([label, speed, ports, install, ...annual]) => ({
    label,
    install,
    annual: annual.reverse(),
  }),
);
export function change(values) {
  const available = values.filter(Number.isFinite);
  if (available.length < 2 || !available[0]) return "One listed rate";
  const delta = available.at(-1) - available[0];
  return delta === 0
    ? "Unchanged between first and last listed rates"
    : money(Math.abs(delta)) +
        " " +
        (delta < 0 ? "less" : "more") +
        " per year (" +
        ((100 * Math.abs(delta)) / available[0]).toLocaleString("en-CA", {
          maximumFractionDigits: 1,
        }) +
        "%)";
}
if (typeof document !== "undefined") {
  const pick = document.querySelector("#service"),
    view = document.querySelector("#bars");
  for (const r of rates) pick.add(new Option(r.label, r.label));
  pick.value = new URL(location.href).searchParams.get("service");
  if (!pick.value) pick.value = "2 × 100 Gbps bundle";
  function draw() {
    const r = rates[pick.selectedIndex],
      max = Math.max(...r.annual.filter(Number.isFinite));
    view.replaceChildren();
    r.annual.forEach((v, i) => {
      const line = document.createElement("p"),
        bar = document.createElement("span");
      line.textContent =
        periods.at(-1 - i) +
        "   ·   " +
        (v === null ? "Unlisted" : money(v) + " per year");
      if (v !== null) {
        bar.style.cssText =
          "display:block;background:#19847e;height:1rem;border-radius:3px;width:" +
          (100 * v) / max +
          "%";
        line.append(bar);
      }
      view.append(line);
    });
    const note = document.createElement("p");
    note.textContent =
      change(r.annual) +
      (r.annual.at(-1) === null
        ? ". Last listed in " + periods.find((_,i) => r.annual.at(-1-i) !== null) + " with a " + money(r.install) + " installation fee."
        : ". A new installation in 2027 adds " + money(r.install) + " once.");
    view.append(note);
  }
  pick.onchange = () => {
    draw();
    const u = new URL(location.href);
    u.searchParams.set("service", pick.value);
    u.hash = "history";
    history.replaceState(null, "", u);
  };
  draw();
}
