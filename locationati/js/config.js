/* Live backend settings.
   Empty = demo mode: everything is saved in the visitor's own browser.
   Filled in = live mode on Supabase (run supabase/schema.sql first).
   Find both values in Supabase → Project Settings → API (or Data API):
   the Project URL and the "anon public" key. The anon key is meant to be public;
   never put the service_role key here. */
window.LOC_SUPABASE = {
  url: "https://ewbdiuynbsmdegdurogl.supabase.co",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV3YmRpdXluYnNtZGVnZHVyb2dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM5OTAzNDAsImV4cCI6MjEwOTU2NjM0MH0.GaUnUYUAkRuWQoggwUoS6iEfSICgLoARl4JwjC76apg"
};
