import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
const config = await readFile(new URL("../src/supabase.js", import.meta.url), "utf8");
const consentMigration = await readFile(new URL("../supabase/migrations/20261212213732_consent_audit_and_eligible_campaign_recipients.sql", import.meta.url), "utf8");
const indexMigration = await readFile(new URL("../supabase/migrations/20261212214052_index_message_event_recipient_owner.sql", import.meta.url), "utf8");
const aiFunction = await readFile(new URL("../supabase/functions/ai-assistant/index.ts", import.meta.url), "utf8");

test("dashboard exposes authentication and all core sections", () => {
  for (const label of ["Connexion à votre espace", "Contacts", "Groupes", "Campagnes", "Assistant IA", "Configuration"]) {
    assert.ok(html.includes(label), `Missing UI section: ${label}`);
  }
  assert.match(app, /signInWithPassword/);
  assert.match(app, /signUp/);
  assert.match(app, /signOut/);
});

test("contacts are stored remotely and require international phone format", () => {
  assert.match(app, /from\("contacts"\)/);
  assert.match(app, /\^\\\+\[1-9\]\[0-9\]\{7,14\}\$/);
  assert.match(app, /suppressions/);
  assert.match(app, /campaign_recipients/);
  assert.match(app, /campaignRecipient/);
  assert.match(app, /recipientEligibleCount/);
  assert.match(app, /from\("group_members"\)/);
  assert.match(app, /groupMemberForm/);
  assert.match(html, /id="groupMemberForm"/);
  assert.match(consentMigration, /audit_contact_consent_changes/);
  assert.match(indexMigration, /message_events_recipient_user_idx/);
});

test("campaigns are persisted as drafts and no send operation is exposed", () => {
  assert.match(app, /status: "draft"/);
  assert.match(html, /Aucun bouton d'envoi n'est disponible/);
  assert.doesNotMatch(html + app, /graph\.facebook\.com|messages\s*:\s*\[/i);
  assert.doesNotMatch(html + app, /envoyer maintenant|lancer la diffusion/i);
});

test("only the publishable Supabase key is configured in the browser", () => {
  assert.match(config, /sb_publishable_/);
  assert.doesNotMatch(config, /service_role|sb_secret_/i);
  assert.doesNotMatch(config, /META_ACCESS_TOKEN|EAA[A-Za-z0-9]{20,}/);
});

test("AI assistant is authenticated and never sends WhatsApp messages", () => {
  assert.match(html, /data-view="assistant"/);
  assert.match(app, /functions\.invoke\("ai-assistant"/);
  assert.match(aiFunction, /auth\.getUser\(\)/);
  assert.match(aiFunction, /OPENAI_API_KEY/);
  assert.match(aiFunction, /store: false/);
  assert.doesNotMatch(aiFunction, /graph\.facebook\.com/);
});
