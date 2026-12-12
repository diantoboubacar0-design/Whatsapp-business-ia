import { supabase } from "./supabase.js";

const $ = (id) => document.getElementById(id);
const state = { user: null, contacts: [], groups: [], campaigns: [], suppressions: [] };

function notify(message, isError = false) {
  const toast = $("toast");
  toast.textContent = message;
  toast.dataset.error = String(isError);
  toast.classList.add("visible");
  window.setTimeout(() => toast.classList.remove("visible"), 3200);
}
function setBusy(button, busy, label = "Patientez…") {
  if (!button) return;
  if (busy) { button.dataset.original = button.textContent; button.disabled = true; button.textContent = label; }
  else { button.disabled = false; button.textContent = button.dataset.original || button.textContent; }
}
function e164(value) { return /^\+[1-9][0-9]{7,14}$/.test(value.replace(/[\s().-]/g, "")); }
function normalizePhone(value) { return value.replace(/[\s().-]/g, ""); }
function escapeCsv(value) { return '"' + String(value ?? "").replace(/"/g, '""') + '"'; }
function downloadCsv(rows, filename) {
  const blob = new Blob([rows.map(row => row.map(escapeCsv).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = filename; link.click();
  URL.revokeObjectURL(url);
}
function addCell(row, value) { const cell = document.createElement("td"); cell.textContent = value ?? ""; row.append(cell); return cell; }
function showView(view) {
  document.querySelectorAll("[data-view-panel]").forEach(panel => panel.hidden = panel.dataset.viewPanel !== view);
  document.querySelectorAll("[data-view]").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  $("pageTitle").textContent = ({ overview: "Vue d'ensemble", contacts: "Contacts", groups: "Groupes", campaigns: "Campagnes", settings: "Configuration" })[view];
}
function setAuthenticated(session) {
  state.user = session?.user ?? null;
  $("authScreen").hidden = Boolean(state.user);
  $("appShell").hidden = !state.user;
  if (state.user) {
    $("accountEmail").textContent = state.user.email || "Compte connecté";
    $("accountInitial").textContent = (state.user.email || "U").slice(0, 1).toUpperCase();
  }
}
async function loadData() {
  const [contacts, groups, campaigns, suppressions] = await Promise.all([
    supabase.from("contacts").select("id,display_name,phone_e164,consent_status,consent_at,created_at").order("created_at", { ascending: false }),
    supabase.from("contact_groups").select("id,name,description,created_at").order("created_at", { ascending: false }),
    supabase.from("campaigns").select("id,name,message_body,status,created_at").order("created_at", { ascending: false }),
    supabase.from("suppressions").select("phone_e164,reason,created_at"),
  ]);
  for (const result of [contacts, groups, campaigns, suppressions]) if (result.error) throw result.error;
  state.contacts = contacts.data || [];
  state.groups = groups.data || [];
  state.campaigns = campaigns.data || [];
  state.suppressions = suppressions.data || [];
  render();
}
function render() {
  const allowed = state.contacts.filter(contact => contact.consent_status && !state.suppressions.some(s => s.phone_e164 === contact.phone_e164)).length;
  $("metricContacts").textContent = String(state.contacts.length);
  $("metricOptin").textContent = String(allowed);
  $("metricCampaigns").textContent = String(state.campaigns.length);
  $("metricSent").textContent = "0";
  $("contactCount").textContent = String(state.contacts.length);
  $("eligibleCount").textContent = String(allowed);
  renderContacts();
  renderGroups();
  renderCampaigns();
}
function renderContacts() {
  const body = $("contactsBody"); body.replaceChildren();
  const query = $("contactSearch").value.trim().toLocaleLowerCase();
  const filtered = state.contacts.filter(contact => (contact.display_name + " " + contact.phone_e164).toLocaleLowerCase().includes(query));
  for (const contact of filtered) {
    const row = document.createElement("tr");
    addCell(row, contact.display_name || "Sans nom");
    addCell(row, contact.phone_e164);
    const status = addCell(row, contact.consent_status ? "Consentement enregistré" : "Pas de consentement");
    status.className = contact.consent_status ? "good" : "warning";
    const actions = document.createElement("td");
    const optOut = document.createElement("button");
    optOut.className = "button button-small button-light";
    optOut.textContent = "Désinscrire";
    optOut.disabled = !contact.consent_status && state.suppressions.some(s => s.phone_e164 === contact.phone_e164);
    optOut.addEventListener("click", () => optOutContact(contact));
    actions.append(optOut); row.append(actions); body.append(row);
  }
  $("contactsEmpty").hidden = filtered.length > 0;
}
function renderGroups() {
  const list = $("groupList"); list.replaceChildren();
  $("groupCount").textContent = String(state.groups.length);
  if (!state.groups.length) { $("groupsEmpty").hidden = false; return; }
  $("groupsEmpty").hidden = true;
  for (const group of state.groups) {
    const item = document.createElement("article"); item.className = "list-item";
    const name = document.createElement("strong"); name.textContent = group.name;
    const description = document.createElement("p"); description.textContent = group.description || "Aucune description";
    item.append(name, description); list.append(item);
  }
}
function renderCampaigns() {
  const list = $("campaignList"); list.replaceChildren();
  $("campaignCount").textContent = String(state.campaigns.length);
  if (!state.campaigns.length) { $("campaignsEmpty").hidden = false; $("recentCampaigns").textContent = "Aucune campagne préparée."; return; }
  $("campaignsEmpty").hidden = true;
  for (const campaign of state.campaigns) {
    const item = document.createElement("article"); item.className = "list-item";
    const header = document.createElement("div"); header.className = "list-item-head";
    const name = document.createElement("strong"); name.textContent = campaign.name;
    const status = document.createElement("span"); status.className = "tag"; status.textContent = "Brouillon";
    const body = document.createElement("p"); body.textContent = campaign.message_body || "Modèle Meta à sélectionner plus tard.";
    header.append(name, status); item.append(header, body); list.append(item);
  }
  $("recentCampaigns").textContent = state.campaigns.slice(0, 3).map(c => c.name + " — Brouillon").join(" · ");
}
async function optOutContact(contact) {
  if (!window.confirm("Désinscrire " + contact.phone_e164 + " ? Ce numéro sera exclu des prochaines campagnes.")) return;
  const now = new Date().toISOString();
  const [update, suppression, audit] = await Promise.all([
    supabase.from("contacts").update({ consent_status: false }).eq("id", contact.id),
    supabase.from("suppressions").upsert({ user_id: state.user.id, phone_e164: contact.phone_e164, reason: "opt_out" }, { onConflict: "user_id,phone_e164" }),
    supabase.from("consent_events").insert({ user_id: state.user.id, contact_id: contact.id, event_type: "revoked", source: "dashboard_opt_out", occurred_at: now }),
  ]);
  const error = update.error || suppression.error || audit.error;
  if (error) { notify(error.message, true); return; }
  await loadData(); notify("Désinscription enregistrée.");
}
async function handleAuth(event) {
  event.preventDefault();
  const button = event.submitter || $("authSubmit"); setBusy(button, true);
  const email = $("authEmail").value.trim();
  const password = $("authPassword").value;
  try {
    if ($("authMode").value === "signup") {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
      if (error) throw error;
      if (!data.session) notify("Compte créé. Vérifiez votre boîte e-mail pour confirmer l'adresse.");
      else { setAuthenticated(data.session); await loadData(); }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      setAuthenticated(data.session); await loadData(); notify("Connexion réussie.");
    }
  } catch (error) { notify(error.message || "Une erreur est survenue.", true); }
  finally { setBusy(button, false); }
}
$("authForm").addEventListener("submit", handleAuth);
$("toggleAuthMode").addEventListener("click", () => {
  const signup = $("authMode").value !== "signup";
  $("authMode").value = signup ? "signup" : "login";
  $("authSubmit").textContent = signup ? "Créer mon compte" : "Se connecter";
  $("toggleAuthMode").textContent = signup ? "J'ai déjà un compte" : "Créer un compte";
  $("authHeading").textContent = signup ? "Créer votre espace" : "Connexion à votre espace";
  $("authHint").textContent = signup ? "Un e-mail de confirmation sera envoyé." : "Connectez-vous avec votre adresse e-mail.";
});
$("signOut").addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) notify(error.message, true); else { setAuthenticated(null); notify("Déconnexion effectuée."); }
});
$("contactForm").addEventListener("submit", async event => {
  event.preventDefault();
  const button = event.submitter; setBusy(button, true);
  const phone = normalizePhone($("contactPhone").value);
  if (!e164(phone)) { notify("Numéro invalide. Utilisez le format international, par exemple +226…", true); setBusy(button, false); return; }
  const consent = $("contactConsent").checked;
  try {
    const payload = { user_id: state.user.id, display_name: $("contactName").value.trim(), phone_e164: phone, consent_status: consent, consent_at: consent ? new Date().toISOString() : null, consent_source: consent ? "manual_attestation" : null };
    const { data, error } = await supabase.from("contacts").insert(payload).select("id").single();
    if (error) throw error;
    if (consent) {
      const audit = await supabase.from("consent_events").insert({ user_id: state.user.id, contact_id: data.id, event_type: "granted", source: "manual_attestation" });
      if (audit.error) throw audit.error;
    }
    event.target.reset(); await loadData(); notify("Contact enregistré en ligne.");
  } catch (error) { notify(error.message || "Impossible d'ajouter le contact.", true); }
  finally { setBusy(button, false); }
});
$("contactSearch").addEventListener("input", renderContacts);
$("exportCsv").addEventListener("click", () => downloadCsv([["nom","telephone","consentement"], ...state.contacts.map(c => [c.display_name, c.phone_e164, c.consent_status ? "oui" : "non"])], "contacts-whatsapp.csv"));
$("csvFile").addEventListener("change", async event => {
  const file = event.target.files?.[0]; if (!file) return;
  try {
    const rows = file.text ? parseCsv(await file.text()) : [];
    if (rows.length < 2) throw new Error("Le fichier CSV doit contenir un en-tête et au moins une ligne.");
    const headers = rows.shift().map(value => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim());
    const nameIndex = headers.findIndex(value => ["nom","name"].includes(value));
    const phoneIndex = headers.findIndex(value => ["telephone","phone","numero","number"].includes(value));
    const consentIndex = headers.findIndex(value => ["consentement","consent","optin"].includes(value));
    if (phoneIndex < 0) throw new Error("Colonne telephone/phone introuvable.");
    let added = 0;
    for (const row of rows) {
      const phone = normalizePhone(row[phoneIndex] || "");
      if (!e164(phone) || state.contacts.some(contact => contact.phone_e164 === phone)) continue;
      const consent = consentIndex >= 0 && ["oui","yes","true","1"].includes((row[consentIndex] || "").toLowerCase());
      const { data, error } = await supabase.from("contacts").insert({ user_id: state.user.id, display_name: nameIndex >= 0 ? row[nameIndex] || "Contact" : "Contact", phone_e164: phone, consent_status: consent, consent_at: consent ? new Date().toISOString() : null, consent_source: consent ? "csv_attestation" : null }).select("id").single();
      if (error) { if (error.code === "23505") continue; throw error; }
      if (consent) await supabase.from("consent_events").insert({ user_id: state.user.id, contact_id: data.id, event_type: "granted", source: "csv_attestation" });
      added++;
    }
    await loadData(); notify(added + " contact(s) importé(s)."); 
  } catch (error) { notify(error.message || "Import CSV impossible.", true); }
  finally { event.target.value = ""; }
});
function parseCsv(input) {
  const rows = []; let row = [], value = "", quoted = false;
  for (let i = 0; i < input.length; i++) {
    const char = input[i], next = input[i + 1];
    if (char === '"' && quoted && next === '"') { value += '"'; i++; }
    else if (char === '"') quoted = !quoted;
    else if ((char === "," || char === ";") && !quoted) { row.push(value.trim()); value = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) { if (char === "\r" && next === "\n") i++; row.push(value.trim()); if (row.some(Boolean)) rows.push(row); row = []; value = ""; }
    else value += char;
  }
  row.push(value.trim()); if (row.some(Boolean)) rows.push(row); return rows;
}
$("groupForm").addEventListener("submit", async event => {
  event.preventDefault(); const button = event.submitter; setBusy(button, true);
  try {
    const { error } = await supabase.from("contact_groups").insert({ user_id: state.user.id, name: $("groupName").value.trim(), description: $("groupDescription").value.trim() || null });
    if (error) throw error; event.target.reset(); await loadData(); notify("Groupe créé.");
  } catch (error) { notify(error.message || "Impossible de créer le groupe.", true); }
  finally { setBusy(button, false); }
});
$("campaignForm").addEventListener("submit", async event => {
  event.preventDefault(); const button = event.submitter; setBusy(button, true);
  try {
    const { error } = await supabase.from("campaigns").insert({ user_id: state.user.id, name: $("campaignName").value.trim(), message_body: $("campaignMessage").value.trim(), status: "draft" });
    if (error) throw error; event.target.reset(); $("messagePreview").textContent = "Votre message apparaîtra ici."; await loadData(); notify("Brouillon enregistré en ligne. Aucun message envoyé.");
  } catch (error) { notify(error.message || "Impossible d'enregistrer la campagne.", true); }
  finally { setBusy(button, false); }
});
$("campaignMessage").addEventListener("input", () => { $("messagePreview").textContent = $("campaignMessage").value || "Votre message apparaîtra ici."; });
document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click", () => showView(button.dataset.view)));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => showView(button.dataset.go)));

const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
if (sessionError) notify(sessionError.message, true);
setAuthenticated(sessionData?.session);
if (sessionData?.session) {
  try { await loadData(); } catch (error) { notify(error.message || "Chargement impossible.", true); }
}
supabase.auth.onAuthStateChange((_event, session) => {
  queueMicrotask(() => {
    setAuthenticated(session);
    if (session) loadData().catch(error => notify(error.message || "Chargement impossible.", true));
  });
});
