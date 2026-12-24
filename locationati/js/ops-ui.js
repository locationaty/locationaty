/* Ops screens shared by the dashboard: the "where am I" strip on each page (OPS.guide).
   Loaded before app.js; app.js calls OPS.init() with its helpers. */

window.OPS = (() => {
"use strict";
let A;

/* ---------- What each page is for, and where it sits in the flow ---------- */
const FLOWS = {
  properties: ["Properties", [["sourcing", "Sourcing"], ["outreach", "Outreach"], ["inventory", "Listings"]]],
  clients: ["Clients", [["leads", "Leads"], ["projects", "Projects"], ["field", "Field"], ["calendar", "Calendar"]]]
};
const PURPOSE = {
  sourcing: ["properties", "Finding new properties to list. Clients who want to book are in Leads."],
  outreach: ["properties", "Messages to property owners found in Sourcing. Messages to clients are not sent from here."],
  inventory: ["properties", "Properties we have agreed with the owner, checked and published on the site."],
  leads: ["clients", "Clients asking to book, up to the quote. A won lead becomes a project."],
  projects: ["clients", "Confirmed work with a client. Each project holds the supplier jobs, and their dates show in the Calendar."]
};
function guide(key) {
  const [flow, text] = PURPOSE[key];
  const [name, steps] = FLOWS[flow];
  return `<div class="og"><p>${text}</p><nav class="og-flow" aria-label="${name}"><span class="og-n">${name}</span>${steps.map(([k, lb]) => `<a href="#/ops/${k}" ${k === key ? 'class="on" aria-current="page"' : ""}>${lb}</a>`).join('<i aria-hidden="true"></i>')}</nav></div>`;
}

function init(api) { A = api; A.opsGuide = guide; }
return { init, guide };
})();
