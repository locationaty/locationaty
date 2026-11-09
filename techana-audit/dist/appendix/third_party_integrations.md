# Third-party services used by Techana Sales OS (from Edge Function sources, cron jobs, DB functions and the production Worker bundle)

| Service | Used for | Where (Edge Functions) |
|---|---|---|
| Anthropic Claude API | AI agents, assistants, OCR/vision, research | `ads-studio`, `agent-chat`, `ai-designer`, `ai-order`, `brand-kit`, `collection-receipt-read`, `creative-ai`, `customer-identity`, `expense-ocr`, `finance-ai`, `fv-photo`, `headhunter`, `hs-order-read`, `launch-ai`, `market-intel`, `opp-message`, `order-read`, `partner-counts`, `partner-display`, `partner-insights`, `partner-rewards`, `portal-media`, `portal-transfer-read`, `price-watch`, `product-assistant`, `product-expert`, `promote-earn`, `purchasing-ai`, `reels-drive`, `reels-worker`, `season-radar`, `secretary`, `video-agent`, `voice-order` |
| OpenAI | speech-to-text for voice orders | `voice-order` |
| Meta Graph API | WhatsApp Business messaging, OTP, Meta ads | `ads-studio`, `otp-send`, `wa-ai-connect`, `wa-ai-send`, `wa-ai-webhook` |
| Google Places API | lead discovery, customer locations, where-to-buy | `coverage-locate`, `headhunter`, `wtb-google-info` |
| Google Drive API | marketing assets / reels import | `mkt`, `reels-drive` |
| Google OAuth | service-account tokens for Drive | `mkt`, `reels-drive` |
| Gmail SMTP | stock sheets, transfer recommendations, price-check mails | `price-check`, `stock-mail`, `transfer-reco` |
| SMSA Express | airway bills and tracking | `couriers`, `smsa` |
| Aramex | shipments, bills, tracking | `couriers` |
| Salla | partner store stock sync (OAuth) | `salla` |
| Snapchat Ads | ad campaigns | `ads-studio` |
| TikTok Ads / TikTok | ad campaigns; promote-earn link checks | `ads-studio` |
| Unifonic | SMS OTP | `otp-send` |
| Taqnyat | SMS OTP | `otp-send` |
| Msegat | SMS OTP | `otp-send` |
| Twilio | SMS OTP (also Supabase Auth sms_provider) | `otp-send` |
| unpkg CDN | runtime WASM download (resvg) in two functions | `ai-designer`, `hf-designs` |
| Wikipedia / Commons / Wayback | brand-kit asset discovery | `brand-kit` |
| Yango Maps | lead scraping | `headhunter` |
| Instagram | lead scraping | `headhunter` |
| GitHub Actions OIDC | catalog publishing workflow | `stock-catalog` |
| Frappe / ERPNext (Vault URL) | invoice mirror, official PDFs, audit docs | `erp-audit`, `frappe-invoice` |
| Brains ERP export (Vault URL) | sales/receivables/stock loads | `brains-sync` |

Also: web-push (FCM/Mozilla/APNs endpoints) from `send-push`; Supabase Auth uses provider `twilio` for SMS; Cloudflare Workers serve the app; Vercel serves techana.net.sa; R2 bucket `techana-backups` receives offsite backups (30 runs logged in `private.offsite_backups`).
