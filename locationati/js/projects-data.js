/* Projects and supplier jobs: demo rows used when there is no database
   (shapes match supabase/projects.sql). Times are relative to now so reminders and
   calendars always have something current to show. */
const PROJECTS_SEED = (() => {
  const H = 36e5;
  const at = (hours) => { const t = new Date(Date.now() + hours * H); t.setUTCMinutes(0, 0, 0); return t.toISOString(); };
  const ago = (hours) => at(-hours);
  return {
    projects: [
      { id: "PRJ-101", title: "Pharma spot — two-day shoot", client_name: "Reem K.", client_company: "Sadu Productions", client_contact: "+966 55 000 2201", request_ref: "MKT-2611-1042", status: "confirmed", owner: "ST-noura", notes: "Client wants the caravan on set an hour before call time.", created_at: ago(120), updated_at: ago(30) },
      { id: "PRJ-102", title: "Desert road series — recce week", client_name: "Faisal A.", client_company: "Wadi Films", client_contact: "faisal@wadifilms.example", request_ref: "MKT-2611-1077", status: "quoted", owner: "ST-majed", notes: null, created_at: ago(70), updated_at: ago(20) },
      { id: "PRJ-100", title: "Corporate interview", client_name: "Omar H.", client_company: "Independent", client_contact: "+966 50 111 2233", request_ref: null, status: "completed", owner: "ST-abdullah", notes: null, created_at: ago(400), updated_at: ago(200) }
    ],
    project_lines: [
      { id: "PL-1", project_id: "PRJ-101", item_id: "ITM-4001", location_id: null, vendor_id: null, description: null, qty: 1, starts_at: at(20), ends_at: at(44),
        address: "Al Rawdah Courtyard Café, Al Rawdah, Riyadh", map_url: "https://maps.google.com/?q=24.7302,46.7745", instructions: "Park on the side street. Generator on, AC running by 6:00. Ask for Noura on arrival.",
        supplier_cost: 4400, sell_price: 5300, status: "accepted", offered_at: ago(28), responded_at: ago(26), decline_reason: null, created_at: ago(100) },
      { id: "PL-2", project_id: "PRJ-101", item_id: "ITM-1001", location_id: null, vendor_id: null, description: null, qty: 1, starts_at: at(20), ends_at: at(44),
        address: "Al Rawdah Courtyard Café, Al Rawdah, Riyadh", map_url: "https://maps.google.com/?q=24.7302,46.7745", instructions: "Prepped kit with 4 drives. Camera assistant to check in with the DOP at call time.",
        supplier_cost: 9000, sell_price: 9900, status: "offered", offered_at: ago(3), responded_at: null, decline_reason: null, created_at: ago(100) },
      { id: "PL-3", project_id: "PRJ-101", item_id: null, location_id: "LOC-5001", vendor_id: null, description: null, qty: 1, starts_at: at(20), ends_at: at(44),
        address: null, map_url: null, instructions: "Owner opens at 5:30. Café stays closed to the public both mornings.", supplier_cost: 6000, sell_price: 8500, status: "accepted", offered_at: null, responded_at: ago(26), decline_reason: null, created_at: ago(100) },
      { id: "PL-4", project_id: "PRJ-102", item_id: "ITM-4003", location_id: null, vendor_id: null, description: null, qty: 2, starts_at: at(24 * 9), ends_at: at(24 * 12),
        address: "Exit 18 meeting point", map_url: null, instructions: null, supplier_cost: 5400, sell_price: 6600, status: "draft", offered_at: null, responded_at: null, decline_reason: null, created_at: ago(60) },
      { id: "PL-5", project_id: "PRJ-102", item_id: "ITM-6001", location_id: null, vendor_id: null, description: null, qty: 1, starts_at: at(24 * 9), ends_at: at(24 * 12),
        address: null, map_url: null, instructions: null, supplier_cost: 10500, sell_price: 12600, status: "draft", offered_at: null, responded_at: null, decline_reason: null, created_at: ago(60) },
      { id: "PL-6", project_id: "PRJ-102", item_id: null, location_id: null, vendor_id: "V-104", description: "Shade canopy fitted to the grip truck for the desert unit base", qty: 1, starts_at: at(24 * 9), ends_at: at(24 * 12),
        address: null, map_url: null, instructions: null, supplier_cost: null, sell_price: null, status: "draft", offered_at: null, responded_at: null, decline_reason: null, created_at: ago(50) },
      { id: "PL-7", project_id: "PRJ-100", item_id: "ITM-4004", location_id: null, vendor_id: null, description: null, qty: 1, starts_at: ago(240), ends_at: ago(230),
        address: "King Fahd Rd tower, Riyadh", map_url: null, instructions: null, supplier_cost: 650, sell_price: 800, status: "completed", offered_at: ago(300), responded_at: ago(299), decline_reason: null, created_at: ago(320) }
    ]
  };
})();
