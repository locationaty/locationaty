/* Owner outreach: demo rows used when there is no database (shapes match supabase/outreach.sql). */
const OUTREACH_SEED = {
  outreach_templates: [
    { id: "TPL-1", name: "Introduction — location owner (Arabic)", purpose: "intro", channel: "whatsapp", lang: "ar", subject: null,
      body: "السلام عليكم {name}، معك {staff} من ون كليك. نحن شركة إنتاج في الرياض ننسّق تصوير الإعلانات والأفلام، ونبحث عن أماكن مميزة مثل {location}. ودّنا نعرف إذا يناسبك تأجير المكان للتصوير بمقابل يومي، وكل التنسيق مع فريق التصوير علينا. هذا ملفنا التعريفي: {profile}",
      follow_up_days: 3, active: true, approved_by: "ST-abdullah", approved_at: "2026-10-12T09:00:00Z", created_at: "2026-10-10T09:00:00Z", updated_at: "2026-10-12T09:00:00Z" },
    { id: "TPL-2", name: "Introduction — location owner (English)", purpose: "intro", channel: "email", lang: "en", subject: "Filming at {location}",
      body: "Hello {name},\n\nI'm {staff} from One Click, a production company in Riyadh. We arrange filming for commercials and films and are looking for places like {location}. Would you consider renting it for shoot days? We handle all coordination with the crew, and you are paid a day rate.\n\nOur company profile: {profile}\n\nBest regards,\n{staff}",
      follow_up_days: 4, active: true, approved_by: "ST-abdullah", approved_at: "2026-10-12T09:00:00Z", created_at: "2026-10-10T09:00:00Z", updated_at: "2026-10-12T09:00:00Z" },
    { id: "TPL-3", name: "Follow-up (Arabic)", purpose: "follow_up", channel: "whatsapp", lang: "ar", subject: null,
      body: "السلام عليكم {name}، أذكّرك برسالتنا عن تصوير {location}. إذا عندك أي سؤال أنا حاضر، ويسعدنا نرتّب زيارة قصيرة بالوقت اللي يناسبك.",
      follow_up_days: 5, active: true, approved_by: "ST-abdullah", approved_at: "2026-10-12T09:00:00Z", created_at: "2026-10-10T09:00:00Z", updated_at: "2026-10-12T09:00:00Z" },
    { id: "TPL-4", name: "Photo request with guide (Arabic)", purpose: "photo_request", channel: "whatsapp", lang: "ar", subject: null,
      body: "شكراً {name}! عشان نعرض {location} بأفضل شكل نحتاج صور جديدة بالجوال، والجوال بالوضع العرضي. الخطوات والزوايا المطلوبة هنا: {guide}",
      follow_up_days: 4, active: true, approved_by: "ST-abdullah", approved_at: "2026-10-12T09:00:00Z", created_at: "2026-10-10T09:00:00Z", updated_at: "2026-10-12T09:00:00Z" },
    { id: "TPL-5", name: "Counter-offer (Arabic)", purpose: "negotiation", channel: "whatsapp", lang: "ar", subject: null,
      body: "أهلاً {name}، شكراً على ردّك. بعد مراجعة الأسعار في المنطقة نقدر نقدّم عرض يومي مناسب لـ {location}، ونضمن لك حجوزات منتظمة. متى يناسبك نتكلم؟",
      follow_up_days: 2, active: true, approved_by: null, approved_at: null, created_at: "2026-11-01T09:00:00Z", updated_at: "2026-11-01T09:00:00Z" }
  ],
  outreach_messages: [
    { id: "MSG-1", location_id: "LOC-5003", contact_id: "CT-4", template_id: "TPL-2", channel: "email", status: "sent", send_on: "2026-10-27",
      body: "Hello Building management office,\n\nI'm Noura from One Click, a production company in Riyadh. We arrange filming for commercials and films and are looking for places like Rooftop, King Fahd Rd tower. Would you consider renting it for shoot days? We handle all coordination with the crew, and you are paid a day rate.\n\nOur company profile: \n\nBest regards,\nNoura",
      created_by: "ST-noura", approved_by: null, sent_at: "2026-10-27T10:00:00Z", reply: null, replied_at: null, created_at: "2026-10-27T09:40:00Z" },
    { id: "MSG-2", location_id: "LOC-5002", contact_id: "CT-3", template_id: null, channel: "whatsapp", status: "pending_approval", send_on: "2026-11-03",
      body: "أهلاً أبو محمد، بعد مراجعة أسعار المستودعات في المنطقة نقدر نعرض ٦٥٠٠ ريال لليوم، مع حجوزات منتظمة كل شهر. وش رأيك؟",
      created_by: "ST-majed", approved_by: null, sent_at: null, reply: null, replied_at: null, created_at: "2026-11-02T15:20:00Z" },
    { id: "MSG-3", location_id: "LOC-5001", contact_id: "CT-1", template_id: "TPL-1", channel: "whatsapp", status: "replied", send_on: "2026-10-21",
      body: "السلام عليكم Abu Fahad (owner)، معك Noura من ون كليك. نحن شركة إنتاج في الرياض ننسّق تصوير الإعلانات والأفلام، ونبحث عن أماكن مميزة مثل Al Rawdah Courtyard Café. ودّنا نعرف إذا يناسبك تأجير المكان للتصوير بمقابل يومي، وكل التنسيق مع فريق التصوير علينا. هذا ملفنا التعريفي: ",
      created_by: "ST-noura", approved_by: null, sent_at: "2026-10-21T11:00:00Z", reply: "وعليكم السلام، ممكن الصباح قبل الافتتاح ويوم الجمعة. كم تدفعون باليوم؟", replied_at: "2026-10-21T13:00:00Z", created_at: "2026-10-21T10:50:00Z" }
  ],
  company_documents: () => [
    { code: "company_profile", title: "One Click company profile", url: null, updated_at: "2026-10-10T09:00:00Z" },
    { code: "photo_guide", title: "Photo guide for owners", url: location.origin + location.pathname + "#/photo-guide", updated_at: "2026-10-10T09:00:00Z" }
  ]
};
