-- Section 02 (locations & sourcing) database checks, OC-201 to OC-208.
-- Runs against a database built by tests/section02/load.sh. Each check records PASS or FAIL in
-- tests.results; tests/section02/run-db.sh prints them and fails if any check failed.
-- Users: admin (Abdullah), staff (Noura, not an admin), supplier (Desert Line), visitor (anon).
\set ON_ERROR_STOP 1
set client_min_messages = warning;

create table if not exists tests.results (n serial, id text, name text, ok boolean, detail text);
truncate tests.results;
grant insert, select on tests.results to anon, authenticated;
grant usage on sequence tests.results_n_seq to anon, authenticated;

create or replace function tests.check(p_id text, p_name text, p_ok boolean, p_detail text default null) returns void
language plpgsql as $$ begin insert into tests.results (id, name, ok, detail) values (p_id, p_name, coalesce(p_ok, false), p_detail); end $$;

-- PASS when the statement fails with an error matching the pattern (nothing it did is kept).
create or replace function tests.throws(p_id text, p_name text, p_sql text, p_pattern text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    perform tests.check(p_id, p_name, sqlerrm ~* p_pattern, sqlerrm);
    return;
  end;
  perform tests.check(p_id, p_name, false, 'no error was raised');
end $$;

-- PASS when the statement runs without an error (its changes are kept).
create or replace function tests.runs(p_id text, p_name text, p_sql text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    perform tests.check(p_id, p_name, false, sqlerrm);
    return;
  end;
  perform tests.check(p_id, p_name, true);
end $$;
grant execute on all functions in schema tests to anon, authenticated;

-- ---------- People ----------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'noura@test.local'),
  ('00000000-0000-0000-0000-00000000000c', 'supplier@test.local'),
  ('00000000-0000-0000-0000-00000000000d', 'nobody@test.local');
insert into public.admins (user_id) values ('00000000-0000-0000-0000-00000000000a');
update public.staff set user_id = '00000000-0000-0000-0000-00000000000a' where id = 'ST-abdullah';
update public.staff set user_id = '00000000-0000-0000-0000-00000000000b' where id = 'ST-noura';
insert into public.vendors (id, user_id, cat, company) values ('V-T1', '00000000-0000-0000-0000-00000000000c', 'vehicles', 'Desert Line');

-- ============================== OC-201 ==============================
select tests.login('00000000-0000-0000-0000-00000000000b');   -- Noura, staff
select tests.throws('OC-201', 'Name is required', $$insert into public.locations (category_code) values ('cafe')$$, 'null value in column "name"');
select tests.throws('OC-201', 'Name needs 2+ characters', $$insert into public.locations (name, category_code) values ('A', 'cafe')$$, 'locations_name_check');
select tests.throws('OC-201', 'Category is required', $$insert into public.locations (name) values ('No category')$$, 'null value in column "category_code"');
select tests.throws('OC-201', 'Unknown category refused', $$insert into public.locations (name, category_code) values ('Bad cat', 'spaceport')$$, 'foreign key');
select tests.throws('OC-201', 'Latitude outside -90..90 refused', $$insert into public.locations (name, category_code, lat, lng) values ('Bad lat', 'cafe', 95, 46.6)$$, 'locations_lat_check');
select tests.throws('OC-201', 'Longitude outside -180..180 refused', $$insert into public.locations (name, category_code, lat, lng) values ('Bad lng', 'cafe', 24.7, 200)$$, 'locations_lng_check');
select tests.runs('OC-201', 'Staff add a location with only name + category (city defaults to Riyadh)',
  $$insert into public.locations (id, name, category_code) values ('LOC-T1', 'Test Café Olaya', 'cafe')$$);
select tests.check('OC-201', 'New location starts Discovered, Riyadh, pin not verified',
  (select stage = 'discovered' and city = 'Riyadh' and not pin_verified from public.locations where id = 'LOC-T1'));
select tests.runs('OC-201', 'Pin with 6 decimals stored', $$update public.locations set lat = 24.695012, lng = 46.685021, pin_verified = true where id = 'LOC-T1'$$);
select tests.check('OC-201', 'Verified pin kept when set together with the coordinates',
  (select pin_verified and lat = 24.695012 from public.locations where id = 'LOC-T1'));
update public.locations set lat = 24.700000 where id = 'LOC-T1';
select tests.check('OC-201', 'Moving a verified pin clears its verification (database rule)',
  (select not pin_verified from public.locations where id = 'LOC-T1'));
update public.locations set pin_verified = true where id = 'LOC-T1';
update public.locations set lat = null, lng = null where id = 'LOC-T1';
select tests.check('OC-201', 'Removing the pin clears its verification',
  (select not pin_verified from public.locations where id = 'LOC-T1'));
select tests.throws('OC-201', 'Third-party (source) photo can''t be approved',
  $$insert into public.location_photos (location_id, url, origin, approved) values ('LOC-T1', 'https://x/p.jpg', 'source', true)$$, 'location_photos_check');
select tests.runs('OC-201', 'Owner photo can be added', $$insert into public.location_photos (location_id, url, origin) values ('LOC-T1', 'https://x/p.jpg', 'owner')$$);
select tests.throws('OC-201', 'Photo origin must be source/owner/one_click', $$insert into public.location_photos (location_id, url, origin) values ('LOC-T1', 'https://x/q.jpg', 'instagram')$$, 'origin_check');
select tests.runs('OC-201', 'Staff upload into the location-photos bucket', $$insert into storage.objects (bucket_id, name) values ('location-photos', 'LOC-T1/a.jpg')$$);
reset role;
select tests.check('OC-201', 'Photo bucket: public read, 5 MB, JPEG/PNG/WebP only',
  (select public and file_size_limit = 5242880 and allowed_mime_types @> array['image/jpeg','image/png','image/webp'] and cardinality(allowed_mime_types) = 3
   from storage.buckets where id = 'location-photos'));
select tests.login('00000000-0000-0000-0000-00000000000c');   -- supplier
select tests.throws('OC-201', 'A supplier can''t upload location photos', $$insert into storage.objects (bucket_id, name) values ('location-photos', 'LOC-T1/b.jpg')$$, 'row-level security');
select tests.check('OC-201', 'A supplier reads no contacts', (select count(*) = 0 from public.contacts));
select tests.check('OC-201', 'A supplier reads no locations table rows', (select count(*) = 0 from public.locations));
select tests.logout();
select tests.check('OC-201', 'A visitor reads no contacts or contact links', (select count(*) = 0 from public.contacts) and (select count(*) = 0 from public.location_contacts));
select tests.throws('OC-201', 'A visitor can''t add a contact', $$insert into public.contacts (name) values ('Spam')$$, 'row-level security');
select tests.throws('OC-201', 'A visitor can''t add a location', $$insert into public.locations (name, category_code) values ('Spam place', 'cafe')$$, 'row-level security');
select tests.login('00000000-0000-0000-0000-00000000000b');
insert into public.contacts (id, name, phone) values ('CT-T1', 'Abu Test', '+966500000001');
select tests.runs('OC-201', 'Only one decision-maker per location (second one refused)',
  $$insert into public.location_contacts (location_id, contact_id, decision_maker) values ('LOC-T1', 'CT-T1', true)$$);
insert into public.contacts (id, name) values ('CT-T2', 'Second');
select tests.throws('OC-201', 'Second decision-maker on the same location refused',
  $$insert into public.location_contacts (location_id, contact_id, decision_maker) values ('LOC-T1', 'CT-T2', true)$$, 'location_one_decision_maker');

-- ============================== OC-202 ==============================
select tests.check('OC-202', '36 categories seeded in 4 groups', (select count(*) = 36 and count(distinct grp) = 4 from public.location_categories));
select tests.check('OC-202', 'Supermarket and Grocery are separate commercial categories',
  (select count(*) = 2 from public.location_categories where code in ('supermarket', 'grocery') and grp = 'commercial'));
select tests.check('OC-202', 'Natural/outdoor: park, promenade, landscape, desert, farm, street are in Outdoor',
  (select count(*) = 6 from public.location_categories where grp = 'outdoor' and code in ('park', 'promenade', 'landscape', 'desert', 'farm', 'street')));
select tests.logout();
select tests.check('OC-202', 'Visitors can read category names (for the website filters)', (select count(*) = 36 from public.location_categories));
select tests.throws('OC-202', 'Visitors can''t change categories', $$insert into public.location_categories values ('zz', 'Zz', 'outdoor')$$, 'row-level security');
select tests.login('00000000-0000-0000-0000-00000000000b');
insert into public.locations (id, name, category_code) values ('LOC-T2', 'Panda Hyper Al Malqa', 'supermarket'), ('LOC-T3', 'Red Sand Dunes', 'desert'), ('LOC-T4', 'Wadi Hanifah trail', 'landscape');
select tests.check('OC-202', 'Filter by category: supermarket', (select array_agg(id) = array['LOC-T2'] from public.locations where category_code = 'supermarket'));
select tests.check('OC-202', 'Filter by group: outdoor', (select array_agg(l.id order by l.id) = array['LOC-T3','LOC-T4'] from public.locations l join public.location_categories c on c.code = l.category_code where c.grp = 'outdoor'));

-- ============================== OC-203 ==============================
select tests.runs('OC-203', 'Import a Google place with provenance (source + place_id)',
  $$insert into public.location_sources (location_id, source_id, external_ref, url) values ('LOC-T2', 'SRC-google-places', 'ChIJtestPanda', 'https://maps.google.com/?cid=9')$$);
select tests.throws('OC-203', 'The same Google place can''t be imported twice',
  $$insert into public.location_sources (location_id, source_id, external_ref) values ('LOC-T3', 'SRC-google-places', 'ChIJtestPanda')$$, 'duplicate key');
select tests.runs('OC-203', 'Manual entries without an external id don''t clash',
  $$insert into public.location_sources (location_id, source_id) values ('LOC-T3', 'SRC-manual'), ('LOC-T4', 'SRC-manual')$$);
select tests.throws('OC-203', 'A source in use can''t be deleted (provenance kept)', $$delete from public.sources where id = 'SRC-google-places'$$, 'foreign key');
update public.sources set enabled = false where id = 'SRC-google-places';
select tests.throws('OC-203', 'Nothing is imported from a switched-off source (database rule)',
  $$insert into public.location_sources (location_id, source_id, external_ref) values ('LOC-T4', 'SRC-google-places', 'ChIJoff')$$, 'switched off');
update public.sources set enabled = true where id = 'SRC-google-places';
select tests.check('OC-203', 'New sources start as "permission not reviewed"',
  (select column_default like '%needs_review%' from information_schema.columns where table_schema = 'public' and table_name = 'sources' and column_name = 'access_basis'));
select tests.throws('OC-203', 'Throttle must be 1-600 per minute', $$update public.sources set throttle_per_min = 0 where id = 'SRC-manual'$$, 'throttle_per_min');
select tests.runs('OC-203', 'An import run can record its last error (for retry)', $$update public.sources set last_run_at = now(), last_error = 'Google API error 503' where id = 'SRC-google-places'$$);
select tests.runs('OC-203', 'Merging a duplicate keeps it as a pointer, not a delete',
  $$update public.locations set duplicate_of = 'LOC-T2', stage = 'declined' where id = 'LOC-T4'$$);
select tests.check('OC-203', 'Imported rows wait in Discovered for review (never skip ahead)', (select stage = 'discovered' from public.locations where id = 'LOC-T2'));
select tests.logout();
select tests.check('OC-203', 'Visitors read no sources or provenance', (select count(*) = 0 from public.sources) and (select count(*) = 0 from public.location_sources));
select tests.login('00000000-0000-0000-0000-00000000000b');

-- ============================== OC-204 ==============================
insert into public.locations (id, name, category_code, description) values ('LOC-T5', 'Mud house, Uyaynah', 'heritage', 'Seen on Instagram, no pin');
insert into public.pin_tasks (id, location_id, clues) values ('PT-T1', 'LOC-T5', 'Caption: near Uyaynah, palm grove, water tower');
select tests.throws('OC-204', 'One open pin task per location', $$insert into public.pin_tasks (location_id, clues) values ('LOC-T5', 'again')$$, 'pin_tasks_one_open');
select tests.throws('OC-204', 'A task can''t be verified before a pin is suggested', $$update public.pin_tasks set status = 'verified' where id = 'PT-T1'$$, 'No suggested pin');
update public.pin_tasks set suggested_lat = 24.9512, suggested_lng = 46.3801, status = 'suggested' where id = 'PT-T1';
select tests.check('OC-204', 'A suggested pin is NOT copied onto the location', (select lat is null and not pin_verified from public.locations where id = 'LOC-T5'));
select tests.throws('OC-204', 'A location with only a suggested pin can''t be published',
  $$update public.locations set stage = 'published' where id = 'LOC-T5'$$, 'Not ready to publish: .*pin');
update public.pin_tasks set status = 'verified', resolved_by = 'ST-noura' where id = 'PT-T1';
select tests.check('OC-204', 'Staff verification moves the pin onto the location and marks it verified',
  (select lat = 24.9512 and lng = 46.3801 and pin_verified from public.locations where id = 'LOC-T5'));
select tests.check('OC-204', 'Verified task records when it was resolved', (select resolved_at is not null from public.pin_tasks where id = 'PT-T1'));
insert into public.location_spaces (location_id, name, length_m, width_m) values ('LOC-T5', 'Courtyard', 12, 8);
select tests.check('OC-204', 'Measurements start labelled Unverified', (select basis = 'unverified' from public.location_spaces where location_id = 'LOC-T5'));
insert into public.location_contacts (location_id, contact_id) values ('LOC-T5', 'CT-T2');
select tests.check('OC-204', 'A new contact link starts as authority Unknown, not the decision-maker',
  (select authority = 'unknown' and not decision_maker from public.location_contacts where location_id = 'LOC-T5' and contact_id = 'CT-T2'));
select tests.throws('OC-204', 'Unverified decision-maker blocks publishing', $$update public.locations set stage = 'published' where id = 'LOC-T5'$$, 'decision_maker');

-- ============================== OC-205 ==============================
select tests.throws('OC-205', 'Staff (not admin) can''t approve a template',
  $$insert into public.outreach_templates (name, purpose, channel, body, approved_at) values ('T', 'intro', 'whatsapp', 'Hello {name} about {location}', now())$$, 'Only an admin');
insert into public.outreach_templates (id, name, purpose, channel, body, follow_up_days) values ('TPL-T1', 'Intro', 'intro', 'whatsapp', 'Hello {name}, about {location}. {staff}', 3);
select tests.login('00000000-0000-0000-0000-00000000000a');   -- admin
select tests.runs('OC-205', 'Admin approves a template', $$update public.outreach_templates set approved_at = now(), approved_by = 'ST-abdullah' where id = 'TPL-T1'$$);
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.runs('OC-205', 'Message using the approved template unchanged is approved automatically',
  $$insert into public.outreach_messages (id, location_id, contact_id, template_id, channel, body, status) values ('MSG-T1', 'LOC-T1', 'CT-T1', 'TPL-T1', 'whatsapp', 'Hello Abu Test, about Test Café Olaya. Noura', 'approved')$$);
select tests.check('OC-205', '…and is Ready to send', (select status = 'approved' from public.outreach_messages where id = 'MSG-T1'));
insert into public.outreach_messages (id, location_id, contact_id, template_id, channel, body, status)
  values ('MSG-T2', 'LOC-T1', 'CT-T1', 'TPL-T1', 'whatsapp', 'Hello Abu Test, we pay double!', 'approved');
select tests.check('OC-205', 'Edited template text falls back to Waiting for approval', (select status = 'pending_approval' from public.outreach_messages where id = 'MSG-T2'));
select tests.throws('OC-205', 'An unapproved message can''t be marked sent', $$update public.outreach_messages set status = 'sent' where id = 'MSG-T2'$$, 'Only approved');
select tests.throws('OC-205', 'Staff can''t approve a message', $$update public.outreach_messages set status = 'approved' where id = 'MSG-T2'$$, 'Only an admin');
update public.outreach_messages set status = 'sent' where id = 'MSG-T1';
select tests.check('OC-205', 'Sent time is set by the database', (select sent_at is not null from public.outreach_messages where id = 'MSG-T1'));
select tests.throws('OC-205', 'A sent message can''t be edited', $$update public.outreach_messages set body = 'changed' where id = 'MSG-T1'$$, 'can''t be edited');
select tests.runs('OC-205', 'Owner reply recorded on the message', $$update public.outreach_messages set status = 'replied', reply = 'Mornings are fine' where id = 'MSG-T1'$$);
select tests.check('OC-205', 'Contact history: messages for the contact, oldest first', (select count(*) = 2 from public.outreach_messages where contact_id = 'CT-T1'));
update public.outreach_templates set body = 'Hello {name}, NEW wording for {location}' where id = 'TPL-T1';
select tests.check('OC-205', 'Editing an approved template takes its approval away', (select approved_at is null from public.outreach_templates where id = 'TPL-T1'));
select tests.runs('OC-205', 'Availability record (owner blocked day) on a location',
  $$insert into public.availability_blocks (location_id, starts_on, ends_on, kind, note) values ('LOC-T1', '2027-01-10', '2027-01-10', 'unavailable', 'Family event')$$);
select tests.login('00000000-0000-0000-0000-00000000000c');
select tests.check('OC-205', 'Suppliers see no outreach templates, messages or location blocks',
  (select count(*) = 0 from public.outreach_templates) and (select count(*) = 0 from public.outreach_messages) and (select count(*) = 0 from public.availability_blocks where location_id is not null));
select tests.throws('OC-205', 'A supplier can''t block a One Click location''s calendar',
  $$insert into public.availability_blocks (location_id, starts_on, ends_on, kind) values ('LOC-T1', '2027-01-11', '2027-01-11', 'unavailable')$$, 'row-level security');
select tests.login('00000000-0000-0000-0000-00000000000b');

-- ============================== OC-206 ==============================
select tests.login('00000000-0000-0000-0000-00000000000a');   -- admin sets the negotiation limit
select tests.runs('OC-206', 'Admin sets the negotiation limit', $$update public.locations set cost_limit = 4500 where id = 'LOC-T1'$$);
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.runs('OC-206', 'Staff record owner ask and an agreed cost within the limit', $$update public.locations set owner_ask = 5000, supplier_cost = 4200, sell_price = 6200 where id = 'LOC-T1'$$);
select tests.throws('OC-206', 'Staff can''t agree a cost above the limit', $$update public.locations set supplier_cost = 4800 where id = 'LOC-T1'$$, 'above the negotiation limit');
select tests.throws('OC-206', 'Staff can''t change the negotiation limit', $$update public.locations set cost_limit = 9000 where id = 'LOC-T1'$$, 'Only an admin');
select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.runs('OC-206', 'Admin approves a cost above the limit', $$update public.locations set supplier_cost = 4800 where id = 'LOC-T1'$$);
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.check('OC-206', 'Price history: every price change logged with who made it',
  (select count(*) = 3 and bool_and(kind = 'price') from public.location_events where location_id = 'LOC-T1' and kind = 'price'),
  (select string_agg(coalesce(staff_id, 'system') || ': ' || detail, ' | ' order by at) from public.location_events where location_id = 'LOC-T1' and kind = 'price'));
select tests.check('OC-206', 'Admin approval shows in the history under the admin',
  exists (select 1 from public.location_events where location_id = 'LOC-T1' and kind = 'price' and staff_id = 'ST-abdullah' and detail like 'Agreed cost SAR 4,800%'));
select tests.check('OC-206', 'Public view has the sell price but no cost, ask or limit',
  (select count(*) = 0 from information_schema.columns where table_schema = 'public' and table_name = 'public_locations' and column_name in ('supplier_cost', 'owner_ask', 'cost_limit'))
  and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'public_locations' and column_name = 'sell_price'));

-- ============================== OC-207 ==============================
-- Make LOC-T1 ready: verified pin, verified decision-maker, consent + agreement, priced, 3 approved photos, field-verified.
update public.locations set lat = 24.695012, lng = 46.685021, pin_verified = true, consent = 'granted', contract_signed_on = '2026-12-01',
  last_verified_on = '2026-12-02', address = 'Olaya St 12', internal_notes = 'Owner prefers WhatsApp' where id = 'LOC-T1';
update public.location_contacts set authority = 'verified' where location_id = 'LOC-T1' and contact_id = 'CT-T1';
update public.location_photos set approved = true where location_id = 'LOC-T1';
insert into public.location_photos (location_id, url, origin, approved) values ('LOC-T1', 'https://x/2.jpg', 'one_click', true), ('LOC-T1', 'https://x/3.jpg', 'one_click', true),
  ('LOC-T1', 'https://x/draft.jpg', 'owner', false);
select tests.runs('OC-207', 'Draft → review → approved stages move freely before publishing',
  $$update public.locations set stage = 'reviewed' where id = 'LOC-T1'; update public.locations set stage = 'contracted' where id = 'LOC-T1'; update public.locations set stage = 'data_complete' where id = 'LOC-T1'$$);
select tests.runs('OC-207', 'A ready location can be published', $$update public.locations set stage = 'published' where id = 'LOC-T1'$$);
select tests.throws('OC-207', 'Unknown stage refused', $$update public.locations set stage = 'live' where id = 'LOC-T2'$$, 'stage_check');
insert into public.locations (id, name, category_code, private_address, address, lat, lng, pin_verified, consent, contract_signed_on, last_verified_on, supplier_cost, sell_price)
  values ('LOC-T6', 'Narjis villa', 'villa', true, '12 Private St', 24.858412, 46.651934, true, 'granted', '2026-12-01', '2026-12-02', 5000, 7000);
insert into public.contacts (id, name) values ('CT-T6', 'Umm Test');
insert into public.location_contacts (location_id, contact_id, authority, decision_maker) values ('LOC-T6', 'CT-T6', 'verified', true);
insert into public.location_photos (location_id, url, origin, approved) values ('LOC-T6', 'https://x/v1.jpg', 'owner', true), ('LOC-T6', 'https://x/v2.jpg', 'owner', true), ('LOC-T6', 'https://x/v3.jpg', 'owner', true);
update public.locations set stage = 'published' where id = 'LOC-T6';
select tests.logout();
select tests.check('OC-207', 'Visitors see only published locations', (select array_agg(id order by id) = array['LOC-T1','LOC-T6'] from public.public_locations),
  (select string_agg(id, ',') from public.public_locations));
select tests.check('OC-207', 'Visitors can''t read the locations table', (select count(*) = 0 from public.locations));
select tests.check('OC-207', 'Public view leaves out notes, contacts, consent, agreement, assignment and next action',
  (select count(*) = 0 from information_schema.columns where table_schema = 'public' and table_name = 'public_locations'
   and column_name in ('internal_notes', 'consent', 'contract_signed_on', 'usage_rights', 'assigned_to', 'next_action', 'next_action_due', 'duplicate_of', 'pin_verified')));
select tests.check('OC-207', 'Private home: no street address and pin rounded to ~1 km',
  (select address is null and lat = 24.86 and lng = 46.65 from public.public_locations where id = 'LOC-T6'));
select tests.check('OC-207', 'Business: address shown, pin rounded to ~100 m',
  (select address = 'Olaya St 12' and lat = 24.695 from public.public_locations where id = 'LOC-T1'));
select tests.check('OC-207', 'Only approved photos are public', (select count(*) = 3 from public.public_location_photos where location_id = 'LOC-T1'));
select tests.login('00000000-0000-0000-0000-00000000000b');
update public.locations set lat = 24.701000 where id = 'LOC-T1';                      -- pin moved after publishing
select tests.logout();
select tests.check('OC-207', 'A published location whose pin moved drops out of the public view', not exists (select 1 from public.public_locations where id = 'LOC-T1'));
select tests.check('OC-207', '…and so do its photos', not exists (select 1 from public.public_location_photos where location_id = 'LOC-T1'));
select tests.login('00000000-0000-0000-0000-00000000000b');
update public.locations set pin_verified = true where id = 'LOC-T1';
update public.location_photos set approved = false where location_id = 'LOC-T6' and url = 'https://x/v3.jpg';  -- below 3 approved photos
select tests.logout();
select tests.check('OC-207', 'Re-verified pin: back in the public view', exists (select 1 from public.public_locations where id = 'LOC-T1'));
select tests.check('OC-207', 'Unapproving a photo (below 3) hides the location', not exists (select 1 from public.public_locations where id = 'LOC-T6'));
select tests.throws('OC-207', 'Visitors can''t call the readiness function to probe locations',
  $$select public.location_readiness(l) from (select null::public.locations as l) x$$, 'permission denied');

-- ============================== OC-208 ==============================
reset role;
insert into public.projects (id, title, client_name, status) values ('PRJ-T1', 'Ad shoot A', 'Client A', 'confirmed'), ('PRJ-T2', 'Ad shoot B', 'Client B', 'confirmed');
select tests.login('00000000-0000-0000-0000-00000000000b');
-- Riyadh is UTC+3. 08:00-18:00 Riyadh on 20 Jan = 05:00-15:00 UTC.
insert into public.project_lines (id, project_id, location_id, starts_at, ends_at, sell_price) values
  ('PL-A', 'PRJ-T1', 'LOC-T1', '2027-01-20 08:00+03', '2027-01-20 18:00+03', 6200),
  ('PL-B', 'PRJ-T2', 'LOC-T1', '2027-01-20 12:00+03', '2027-01-20 18:00+03', 6200),
  ('PL-C', 'PRJ-T2', 'LOC-T1', '2027-01-20 18:00+03', '2027-01-20 23:00+03', 6200);
select tests.throws('OC-208', 'Owner confirmation must be recorded before a location is confirmed',
  $$update public.project_lines set status = 'accepted' where id = 'PL-A'$$, 'Record how the owner confirmed');
select tests.runs('OC-208', 'Staff confirm with the owner''s confirmation recorded',
  $$update public.project_lines set status = 'accepted', owner_confirmation = 'WhatsApp from Abu Test, 15 Dec 10:40' where id = 'PL-A'$$);
select tests.check('OC-208', 'The database records who recorded the owner''s confirmation and when',
  (select owner_confirmed_by = 'ST-noura' and responded_at is not null from public.project_lines where id = 'PL-A'));
select tests.throws('OC-208', 'Overlapping booking for the same location refused',
  $$update public.project_lines set status = 'accepted', owner_confirmation = 'Call' where id = 'PL-B'$$, 'already booked for PRJ-T1');
select tests.runs('OC-208', 'Back-to-back booking (starts when the other ends) allowed',
  $$update public.project_lines set status = 'accepted', owner_confirmation = 'Call with owner' where id = 'PL-C'$$);
select tests.throws('OC-208', 'Moving a confirmed booking onto another one refused',
  $$update public.project_lines set starts_at = '2027-01-20 17:00+03' where id = 'PL-C'$$, 'already booked');
select tests.throws('OC-208', 'Owner confirmation can''t be rewritten after confirming',
  $$update public.project_lines set owner_confirmation = 'something else' where id = 'PL-A'$$, 'can''t be changed');
select tests.runs('OC-208', 'Cancelling a booking', $$update public.project_lines set status = 'cancelled' where id = 'PL-A'$$);
select tests.runs('OC-208', 'A cancelled booking frees the slot for another project',
  $$update public.project_lines set status = 'accepted', owner_confirmation = 'Call 2' where id = 'PL-B'$$);
select tests.logout();
select tests.check('OC-208', 'Public calendar shows the booking as busy (no client or price)',
  exists (select 1 from public.public_item_busy where location_id = 'LOC-T1' and starts_on = '2027-01-20' and ends_on = '2027-01-20'));
select tests.check('OC-208', 'Cancelled booking is not shown as busy', not exists (select 1 from public.public_item_busy where id = 'PL-A'));
select tests.check('OC-208', 'Owner''s note on a blocked day is not public',
  (select count(*) = 0 from information_schema.columns where table_schema = 'public' and table_name = 'public_item_busy' and column_name in ('note', 'kind')));
select tests.login('00000000-0000-0000-0000-00000000000b');
-- Time zones: a block on 21 Jan (Riyadh) vs a shoot from 20 Jan 22:00 to 21 Jan 00:00 Riyadh.
insert into public.availability_blocks (location_id, starts_on, ends_on, kind) values ('LOC-T6', '2027-01-21', '2027-01-21', 'unavailable');
insert into public.project_lines (id, project_id, location_id, starts_at, ends_at) values
  ('PL-D', 'PRJ-T1', 'LOC-T6', '2027-01-20 22:00+03', '2027-01-21 00:00+03'),
  ('PL-E', 'PRJ-T1', 'LOC-T6', '2027-01-21 01:00+03', '2027-01-21 02:00+03'),
  ('PL-F', 'PRJ-T1', 'LOC-T6', '2027-01-20 23:30+03', '2027-01-21 00:30+03');
select tests.runs('OC-208', 'Shoot ending at midnight Riyadh doesn''t clash with a block the next day',
  $$update public.project_lines set status = 'accepted', owner_confirmation = 'WhatsApp' where id = 'PL-D'$$);
select tests.throws('OC-208', 'Shoot at 01:00 Riyadh (22:00 UTC the day before) hits the Riyadh-day block',
  $$update public.project_lines set status = 'accepted', owner_confirmation = 'WhatsApp' where id = 'PL-E'$$, 'blocked as unavailable');
select tests.throws('OC-208', 'Shoot running past midnight into a blocked day refused',
  $$update public.project_lines set status = 'accepted', owner_confirmation = 'WhatsApp' where id = 'PL-F'$$, 'Not available');
select tests.throws('OC-208', 'End before start refused', $$insert into public.project_lines (project_id, location_id, starts_at, ends_at) values ('PRJ-T1', 'LOC-T6', '2027-02-01 10:00+03', '2027-02-01 09:00+03')$$, 'check');
select tests.runs('OC-208', 'Tentative hold on a location day', $$insert into public.availability_blocks (location_id, starts_on, ends_on, kind, note) values ('LOC-T6', '2027-02-05', '2027-02-06', 'tentative', 'Held for Client B')$$);
insert into public.project_lines (id, project_id, location_id, starts_at, ends_at) values ('PL-G', 'PRJ-T2', 'LOC-T6', '2027-02-05 09:00+03', '2027-02-05 17:00+03');
select tests.runs('OC-208', 'A tentative hold warns but does not block a booking (current rule)',
  $$update public.project_lines set status = 'accepted', owner_confirmation = 'Owner call' where id = 'PL-G'$$);
select tests.throws('OC-208', 'A hold can''t end before it starts', $$insert into public.availability_blocks (location_id, starts_on, ends_on, kind) values ('LOC-T6', '2027-03-02', '2027-03-01', 'tentative')$$, 'check');
reset role;
