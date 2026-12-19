/* OpenLab – KI über einen eigenen API-Schlüssel (freiwillig).
   Anbieter: Claude (Anthropic), OpenAI, Gemini (Google), DeepSeek. Anfragen gehen direkt vom Gerät zum Anbieter.
   Der Schlüssel liegt nur auf diesem Gerät (localStorage) oder nur bis zum Schließen (sessionStorage),
   nie in der Datensicherung (die sichert nur die Lerndaten aus IndexedDB) und nie im Code.
   Kostenschätzung vor größeren Anfragen, Verbrauchszähler pro Monat und eigenes Limit.
   Preise: offizielle Preisseiten der Anbieter, Stand 18.12.2026 (US-Dollar je 1 Mio. Tokens). Sie können sich ändern. */
'use strict';
{
  const LL = window.LL, {esc, $, $$, mehrzahl} = LL.u;
  const EINST = 'openlab-ki', SCHL = a => 'openlab-ki-schluessel-' + a;

  const ANBIETER = {
    claude: {name: 'Claude', firma: 'Anthropic', schluesselSeite: 'https://platform.claude.com/keys/api-keys', limitSeite: 'https://platform.claude.com/spending/spend-limits', preisSeite: 'https://platform.claude.com/docs/en/about-claude/pricing',
      modelle: [{id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5 (günstig)', ein: 0.10, aus: 0.50}, {id: 'claude-opus-5-5', name: 'Claude Opus 5.5 (stark, teurer)', ein: 4, aus: 20}],
      alter: 'Die Verbraucherbedingungen von Anthropic setzen 18 Jahre voraus. Die API ist für Entwickler und Firmen gedacht.', limit: true, schule: true, anfang: 'sk-ant-', konto: 'platform.claude.com',
      schritte: ['Öffne die Seite von Anthropic und melde dich an (Google-Konto geht auch).', 'Unter <b>Billing</b> eine Zahlungsart hinterlegen und etwas Guthaben kaufen, zum Beispiel 5 $.', 'Links auf <b>API keys</b> und dann <b>Create key</b>. Als Namen zum Beispiel „OpenLab“.', 'Den Schlüssel kopieren. Er beginnt mit <code>sk-ant-</code> und wird nur einmal angezeigt.']},
    openai: {name: 'ChatGPT', firma: 'OpenAI', schluesselSeite: 'https://platform.openai.com/settings/organization/api-keys', limitSeite: 'https://platform.openai.com/settings/organization/limits', guthabenSeite: 'https://platform.openai.com/settings/organization/billing', preisSeite: 'https://developers.openai.com/api/docs/pricing',
      modelle: [{id: 'gpt-6-luna', name: 'GPT-6 Luna (günstig)', ein: 0.10, aus: 0.50}, {id: 'gpt-6.2-sol', name: 'GPT-6.2 Sol (mittel)', ein: 2, aus: 10}, {id: 'gpt-6.3-astra', name: 'GPT-6.3 Astra (stark, teuer)', ein: 8, aus: 40}],
      alter: 'Laut OpenAI brauchen Minderjährige die Zustimmung der Eltern.', limit: true, schule: true, anfang: 'sk-', konto: 'platform.openai.com',
      schritte: ['Öffne die Seite von OpenAI und melde dich an. Ein ChatGPT-Konto geht, die API wird aber extra bezahlt.', 'Unter <b>Billing</b> eine Zahlungsart hinterlegen und Guthaben kaufen, zum Beispiel 5 $.', 'Auf <b>API keys</b> und dann <b>Create new secret key</b>. Als Namen zum Beispiel „OpenLab“.', 'Den Schlüssel kopieren. Er beginnt mit <code>sk-</code> und wird nur einmal angezeigt.']},
    gemini: {name: 'Gemini', firma: 'Google', schluesselSeite: 'https://aistudio.google.com/apikey', guthabenSeite: 'https://aistudio.google.com/billing', preisSeite: 'https://ai.google.dev/gemini-api/docs/pricing',
      modelle: [{id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite (günstig)', ein: 0.30, aus: 2.50}, {id: 'gemini-4-carbon', name: 'Gemini 4 Carbon (stark, teurer)', ein: 4, aus: 20}],
      alter: 'Laut Google ab 18 Jahren. Ob du die API nutzt, entscheidest du – unter 18 bitte zusammen mit deinen Eltern.', limit: false, schule: true, anfang: 'AIza', konto: 'aistudio.google.com',
      schritte: ['Öffne Google AI Studio und melde dich mit deinem Google-Konto an.', 'Auf <b>Get API key</b> und dann <b>Create API key</b> tippen.', 'Für mehr Anfragen unter <b>Billing</b> eine Zahlungsart einrichten. Ohne sie gibt es oft nur wenige Anfragen.', 'Den Schlüssel kopieren. Er beginnt mit <code>AIza</code>.']},
    deepseek: {name: 'DeepSeek', firma: 'DeepSeek', schluesselSeite: 'https://platform.deepseek.com/api_keys', guthabenSeite: 'https://platform.deepseek.com/top_up', preisSeite: 'https://api-docs.deepseek.com/quick_start/pricing',
      modelle: [{id: 'deepseek-flash', name: 'DeepSeek Flash (günstig)', ein: 0.30, aus: 1.20}, {id: 'deepseek-v4-pro', name: 'DeepSeek V4 Pro (stärker)', ein: 1.32, aus: 3.96}],
      alter: 'Laut DeepSeek unter 18 nur mit Zustimmung der Eltern. Die Server stehen in China.', limit: false, schule: true, anfang: 'sk-', konto: 'platform.deepseek.com',
      schritte: ['Öffne die Seite von DeepSeek und melde dich an.', 'Unter <b>Top up</b> etwas Guthaben aufladen, zum Beispiel 2 $. Mehr ist nicht nötig.', 'Auf <b>API keys</b> und dann <b>Create new API key</b>. Als Namen zum Beispiel „OpenLab“.', 'Den Schlüssel kopieren. Er beginnt mit <code>sk-</code> und wird nur einmal angezeigt.']}
  };

  const einst = () => { try { return Object.assign({anbieter: 'claude', modell: '', limit: LL.schule() ? 2 : 5, verbrauch: {}, zugestimmt: {}}, JSON.parse(localStorage.getItem(EINST) || '{}')); } catch (e) { return {anbieter: 'claude', modell: '', limit: 2, verbrauch: {}, zugestimmt: {}}; } };
  const sichern = e => { try { localStorage.setItem(EINST, JSON.stringify(e)); } catch (x) { /* voll */ } };
  const schluessel = a => { try { return sessionStorage.getItem(SCHL(a)) || localStorage.getItem(SCHL(a)) || ''; } catch (e) { return ''; } };
  const schluesselMerken = (a, k, dauerhaft) => { try { localStorage.removeItem(SCHL(a)); sessionStorage.removeItem(SCHL(a)); if (k) (dauerhaft ? localStorage : sessionStorage).setItem(SCHL(a), k); } catch (e) { LL.meldung('Der Schlüssel konnte nicht gespeichert werden.', 'warn'); } };
  const dauerhaft = a => { try { return !!localStorage.getItem(SCHL(a)); } catch (e) { return false; } };
  const erlaubt = a => !!ANBIETER[a] && (!LL.schule() || ANBIETER[a].schule);
  const modellVon = e => { const an = ANBIETER[e.anbieter]; return an.modelle.find(m => m.id === e.modell) || (e.modell && e.eigenesModell ? {id: e.modell, name: e.modell, ein: Math.max(...an.modelle.map(m => m.ein)), aus: Math.max(...an.modelle.map(m => m.aus)), unbekannt: true} : an.modelle[0]); };
  const monat = () => new Date().toISOString().slice(0, 7);
  const verbrauch = e => e.verbrauch[monat()] || {kosten: 0, anfragen: 0, ein: 0, aus: 0};
  const geld = x => !x ? '0 $' : x < 0.01 ? 'unter 1 Cent' : x.toLocaleString(LL.loc(), {style: 'currency', currency: 'USD', minimumFractionDigits: x < 1 ? 3 : 2});
  /* Grobe Schätzung: etwa 3,5 Zeichen je Token bei deutschem Text */
  const tokens = text => Math.ceil(String(text).length / 3.5);
  const kosten = (m, ein, aus) => (ein * m.ein + aus * m.aus) / 1e6;

  LL.ki = {ANBIETER, geld, tokens, kosten};
  /* In der Claude-Version fragt OpenLab Claude über das Konto der Person (Fähigkeit „sample“), ohne Schlüssel */
  let claudeKi = null, claudeKiP = null;
  const claudeKiHolen = () => claudeKi ? Promise.resolve(claudeKi) : (claudeKiP = claudeKiP || LL.claudeNutzen('sample').then(s => { claudeKi = s; if (!s) claudeKiP = null; return s; }));
  setTimeout(() => { if (LL.claude) claudeKiHolen(); }, 0);
  LL.ki.claudeKonto = () => LL.claude && !!claudeKi;
  LL.ki.bereit = () => { if (LL.claude) { claudeKiHolen(); return !!claudeKi; } const e = einst(); return erlaubt(e.anbieter) && !!schluessel(e.anbieter); };
  LL.ki.name = () => { if (LL.claude) return 'Claude'; const e = einst(); return ANBIETER[e.anbieter].name; };

  /* ---------- Anfrage an den Anbieter ---------- */
  const anfrage = async (a, key, modell, prompt, maxAus, signal) => {
    let url, kopf, body, lies;
    if (a === 'claude') {
      url = 'https://api.anthropic.com/v1/messages';
      kopf = {'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true'};
      body = {model: modell, max_tokens: maxAus, messages: [{role: 'user', content: prompt}]};
      lies = j => ({text: (j.content || []).filter(b => b.type === 'text').map(b => b.text).join(''), ein: (j.usage || {}).input_tokens || 0, aus: (j.usage || {}).output_tokens || 0, abgeschnitten: j.stop_reason === 'max_tokens'});
    } else if (a === 'openai' || a === 'deepseek') {
      url = a === 'openai' ? 'https://api.openai.com/v1/chat/completions' : 'https://api.deepseek.com/chat/completions';
      kopf = {'content-type': 'application/json', authorization: 'Bearer ' + key};
      body = {model: modell, messages: [{role: 'user', content: prompt}]}; body[a === 'openai' ? 'max_completion_tokens' : 'max_tokens'] = a === 'deepseek' ? Math.min(maxAus, 8000) : maxAus;
      lies = j => ({text: ((j.choices || [])[0] || {}).message ? j.choices[0].message.content || '' : '', ein: (j.usage || {}).prompt_tokens || 0, aus: (j.usage || {}).completion_tokens || 0, abgeschnitten: ((j.choices || [])[0] || {}).finish_reason === 'length'});
    } else if (a === 'gemini') {
      url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modell)}:generateContent`;
      kopf = {'content-type': 'application/json', 'x-goog-api-key': key}; /* mehr Kopfzeilen lässt Google im Browser nicht zu */
      body = {contents: [{parts: [{text: prompt}]}], generationConfig: {maxOutputTokens: maxAus}};
      lies = j => { const c = (j.candidates || [])[0] || {}; return {text: ((c.content || {}).parts || []).map(p => p.text || '').join(''), ein: (j.usageMetadata || {}).promptTokenCount || 0, aus: (j.usageMetadata || {}).candidatesTokenCount || 0, abgeschnitten: c.finishReason === 'MAX_TOKENS'}; };
    }
    const r = await fetch(url, {method: 'POST', headers: kopf, body: JSON.stringify(body), signal});
    let j = null; try { j = await r.json(); } catch (e) { /* keine JSON-Antwort */ }
    if (!r.ok) throw fehler(a, r.status, j);
    return lies(j || {});
  };
  const pruefAnfrage = async (a, key) => {
    const url = {claude: 'https://api.anthropic.com/v1/models', openai: 'https://api.openai.com/v1/models', gemini: 'https://generativelanguage.googleapis.com/v1beta/models', deepseek: 'https://api.deepseek.com/models'}[a];
    const kopf = a === 'claude' ? {'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true'} : a === 'gemini' ? {'x-goog-api-key': key} : {authorization: 'Bearer ' + key};
    const r = await fetch(url, {headers: kopf}); let j = null; try { j = await r.json(); } catch (e) { /* egal */ }
    if (!r.ok) throw fehler(a, r.status, j);
    return true;
  };
  /* Verständliche Fehlermeldungen */
  const fehler = (a, status, j) => {
    const roh = JSON.stringify(j || {}).toLowerCase(); const an = ANBIETER[a];
    const e = new Error(); e.status = status;
    if (/api_key_invalid|invalid_api_key|invalid x-api-key|authentication|incorrect api key/.test(roh) || status === 401) e.message = 'Der Schlüssel stimmt nicht oder wurde gelöscht. Prüf, ob du ihn ganz kopiert hast.';
    else if (status === 402 || /insufficient_quota|credit_balance|insufficient balance|billing|credit balance is too low/.test(roh)) e.message = `Kein Guthaben mehr bei ${an.firma}. Lade dort Guthaben auf oder hinterlege eine Zahlungsart.`;
    else if (/spend_limit|spending limit|usage limits|enforced_spend_limit/.test(roh)) e.message = `Dein Ausgabenlimit bei ${an.firma} ist erreicht. Du kannst es dort ändern oder bis zum nächsten Monat warten.`;
    else if (status === 429) e.message = 'Gerade zu viele Anfragen. Warte eine Minute und versuch es noch einmal.';
    else if (status === 403) e.message = a === 'gemini' ? 'Der Schlüssel hat keine Berechtigung für die Gemini-API, oder sie ist in deinem Land nicht verfügbar.' : 'Kein Zugriff. Vielleicht ist der Dienst in deinem Land nicht verfügbar oder der Schlüssel hat zu wenig Rechte.';
    else if (status === 404 || /model_not_found|not found/.test(roh)) e.message = 'Dieses Modell gibt es bei dem Anbieter nicht (mehr). Wähl ein anderes Modell.';
    else if (status === 529 || status === 503 || status === 500 || status === 502) e.message = `${an.firma} ist gerade überlastet. Versuch es später noch einmal.`;
    else if (status === 400) e.message = 'Der Anbieter hat die Anfrage abgelehnt' + (/too long|context|maximum/.test(roh) ? ': Der Text ist zu lang. Nimm weniger Material auf einmal.' : '.');
    else e.message = `Unerwarteter Fehler (${status}).`;
    return e;
  };

  /* ---------- Senden mit Zustimmung, Kostenschätzung und Limit ---------- */
  let laeuft = null;
  const claudeZustimmung = async () => {
    const e = einst(); if (e.zugestimmt.konto) return true;
    const ok = await LL.dialog({titel: 'Text geht an Claude', html: `<div class="ki-fluss">${LL.icon('datei')}<span>→</span><b>Claude</b></div>
      <p>Der Text deiner Anfrage (Aufgabe, Material oder Foto) geht an Claude in <b>deinem eigenen Claude-Konto</b>. Das zählt zu deinem Claude-Kontingent. OpenLab bekommt nichts und kostet nichts.</p>
      <p><b>Schick keine Namen und keine privaten Daten</b> – auch nicht von anderen, z. B. aus Mitschriften.</p><p class="leise klein">Beim ersten Mal fragt Claude selbst noch, ob OpenLab Claude benutzen darf. Claude ist laut Anthropic ab 18 Jahren.</p>`, knoepfe: [{text: 'Abbrechen', wert: false}, {text: 'Verstanden, senden', art: 'haupt', wert: true}]});
    if (!ok) return false; e.zugestimmt.konto = Date.now(); sichern(e); return true;
  };
  /* Claude-Version: Fotos und Scans liest Claude selbst (statt der Texterkennung auf dem Gerät) */
  LL.ki.bildText = async blob => {
    const s = await claudeKiHolen();
    if (!s) throw new Error('Claude antwortet gerade nicht. Lade die Seite neu und prüf, ob du bei Claude angemeldet bist.');
    let lim = {}; try { lim = (await s.limits()) || {}; } catch (x) { /* unbekannt */ }
    if (!lim.images) throw new Error('Fotos kann Claude hier gerade nicht lesen. Tipp den Text ab oder nimm eine PDF- oder Word-Datei.');
    if (!await claudeZustimmung()) throw new Error('Abgebrochen.');
    try {
      const r = await s('Schreib den gesamten Text auf diesem Bild genau ab, Zeile für Zeile, in der Originalsprache. Tabellenspalten trennst du mit „ – “. Keine Erklärungen, keine Überschrift, nichts hinzufügen. Wenn kein Text zu sehen ist, antworte nur: KEIN TEXT', {images: [blob], modelTier: 'default', cache: false});
      const t = String((r && r.text) || '').trim(); return /^KEIN TEXT$/i.test(t) ? '' : t;
    } catch (x) { throw new Error(x && x.code === 'rate_limited' ? 'Dein Claude-Kontingent ist gerade ausgeschöpft. Versuch es später noch einmal.' : x && x.code === 'not_granted' ? 'Claude darf für OpenLab gerade nicht antworten. Versuch es noch einmal und erlaube es, wenn Claude fragt.' : 'Claude konnte das Foto nicht lesen. Versuch es noch einmal.'); }
  };
  const claudeSenden = async (prompt, leise) => {
    const s = await claudeKiHolen();
    if (!s) { LL.dialog({titel: 'Claude antwortet gerade nicht', text: 'Lade die Seite neu und prüf, ob du bei Claude angemeldet bist. Ohne KI geht alles andere genauso, zum Beispiel mit dem Lerncode.'}); return null; }
    if (!await claudeZustimmung()) return null;
    if (laeuft) { LL.meldung('Es läuft schon eine Anfrage.'); return null; }
    const ctrl = new AbortController(); laeuft = ctrl;
    const warte = leise ? new Promise(() => {}) : LL.dialog({titel: 'Claude arbeitet …', html: '<p class="leise">Über dein Claude-Konto</p><div class="lade-balken"><span></span></div><p class="leise klein">Das kann bei viel Material eine Minute dauern.</p>', knoepfe: [{text: 'Abbrechen', wert: 'abbruch'}]});
    warte.then(w => { if (w === 'abbruch') ctrl.abort(); });
    try {
      const r = await s(prompt, {signal: ctrl.signal, modelTier: 'default', cache: false});
      const text = r && typeof r.text === 'string' ? r.text : '';
      if (!text.trim()) throw new Error('Claude hat eine leere Antwort geschickt. Versuch es noch einmal.');
      if (r.truncated) LL.meldung('Die Antwort wurde wegen der Länge abgeschnitten.', 'warn');
      return text;
    } catch (x) {
      if (ctrl.signal.aborted || (x && (x.name === 'AbortError' || x.code === 'aborted'))) { LL.meldung('Abgebrochen.'); return null; }
      const c = x && x.code;
      LL.dialog({titel: 'Das hat nicht geklappt', text: c === 'not_granted' ? 'Claude darf für OpenLab gerade nicht antworten. Tipp den Knopf noch einmal an und erlaube es, wenn Claude fragt.' : c === 'rate_limited' ? 'Dein Claude-Kontingent ist gerade ausgeschöpft. Versuch es später noch einmal oder nimm weniger Material auf einmal.' : (x && x.message) || 'Unerwarteter Fehler.'});
      return null;
    } finally { laeuft = null; document.querySelectorAll('.dialog-hg').forEach(d => { if (d.querySelector('.lade-balken')) d.remove(); }); }
  };
  LL.ki.senden = async (prompt, {zweck = 'Anfrage', ausgabe = 4000, leise = false} = {}) => {
    if (LL.claude) return claudeSenden(prompt, leise);
    const e = einst(); const a = e.anbieter; const an = ANBIETER[a];
    if (!erlaubt(a)) { LL.dialog({titel: 'Nicht verfügbar', text: an.alter}); return null; }
    const key = schluessel(a); if (!key) { if (await LL.bestaetigen('Keine KI eingerichtet', 'Dafür brauchst du einen API-Schlüssel. Ohne KI geht alles andere genauso, zum Beispiel mit dem Lerncode.', 'Einrichten')) LL.gehe('ki'); return null; }
    const m = modellVon(e); const ein = tokens(prompt) + 50; const max = kosten(m, ein, ausgabe); const v = verbrauch(e);
    if (e.limit && v.kosten + max > e.limit) { LL.dialog({titel: 'Das wäre über deinem Limit', text: `Diesen Monat: ${geld(v.kosten)} von ${geld(e.limit)}. Diese Anfrage könnte bis zu ${geld(max)} kosten. Du kannst das Limit unter „KI über API“ ändern.`}); return null; }
    /* Vor dem ersten Senden an diesen Anbieter: was geht wohin */
    if (!e.zugestimmt[a]) {
      const ok = await LL.dialog({titel: `Text geht an ${an.firma}`, html: `<div class="ki-fluss">${LL.icon('datei')}<span>→</span><b>${esc(an.firma)}</b></div>
        <p>Der Text deiner Anfrage (Aufgabe und Material) geht direkt von diesem Gerät an ${esc(an.firma)}. OpenLab selbst bekommt nichts.</p>
        <p><b>Schick keine Namen und keine privaten Daten</b> – auch nicht von anderen, z. B. aus Mitschriften.</p><p class="leise klein">${esc(an.alter)}</p>`, knoepfe: [{text: 'Abbrechen', wert: false}, {text: 'Verstanden, senden', art: 'haupt', wert: true}]});
      if (!ok) return null; e.zugestimmt[a] = Date.now(); sichern(e);
    }
    /* Kostenschätzung vor größeren Anfragen */
    if (max >= 0.01 || m.unbekannt) {
      const ok = await LL.bestaetigen(`${zweck}: Kosten`, `${m.unbekannt ? 'Für dieses Modell kennt OpenLab den Preis nicht. Höchstens etwa' : 'Geschätzt höchstens'} ${geld(max)} (etwa ${ein.toLocaleString(LL.loc())} Tokens hin, bis zu ${ausgabe.toLocaleString(LL.loc())} zurück, ${m.name}). Diesen Monat bisher: ${geld(v.kosten)}${e.limit ? ` von ${geld(e.limit)}` : ''}.`, 'Senden');
      if (!ok) return null;
    }
    if (laeuft) { LL.meldung('Es läuft schon eine Anfrage.'); return null; }
    const ctrl = new AbortController(); laeuft = ctrl;
    const warte = leise ? new Promise(() => {}) : LL.dialog({titel: 'Die KI arbeitet …', html: `<p class="leise">${esc(an.name)} · ${esc(m.name)}</p><div class="lade-balken"><span></span></div><p class="leise klein">Das kann bei viel Material eine Minute dauern.</p>`, knoepfe: [{text: 'Abbrechen', wert: 'abbruch'}], schliessbar: false});
    warte.then(w => { if (w === 'abbruch') ctrl.abort(); });
    try {
      const r = await anfrage(a, key, m.id, prompt, ausgabe, ctrl.signal);
      const k = kosten(m, r.ein || ein, r.aus); const e2 = einst(); const v2 = verbrauch(e2);
      e2.verbrauch[monat()] = {kosten: v2.kosten + k, anfragen: v2.anfragen + 1, ein: v2.ein + (r.ein || ein), aus: v2.aus + r.aus}; sichern(e2);
      if (!r.text.trim()) throw Object.assign(new Error('Die KI hat eine leere Antwort geschickt. Versuch es noch einmal.'), {status: 0});
      if (r.abgeschnitten) LL.meldung('Die Antwort wurde wegen der Länge abgeschnitten.', 'warn');
      return r.text;
    } catch (x) {
      if (x.name === 'AbortError') { LL.meldung('Abgebrochen.'); return null; }
      const offline = x instanceof TypeError; LL.dialog({titel: 'Das hat nicht geklappt', text: offline ? (navigator.onLine ? `Keine Verbindung zu ${an.firma}. Vielleicht blockiert ein Netzwerk (z. B. im Schul-WLAN) die Verbindung.` : 'Du bist offline. Für die KI brauchst du Internet.') : x.message});
      return null;
    } finally { laeuft = null; document.querySelectorAll('.dialog-hg').forEach(d => { if (d.querySelector('.lade-balken')) d.remove(); }); }
  };

  /* ---------- Material als Text ---------- */
  const MAX_TEXT = 60000;
  const materialText = (matIds, seitenFilter) => {
    let t = LL.lc.pakete(matIds, 1e9).map(p => p.text).join('\n\n');
    if (seitenFilter) t = seitenFilter(t);
    return t.length > MAX_TEXT ? {text: t.slice(0, MAX_TEXT), gekuerzt: true} : {text: t, gekuerzt: false};
  };

  /* Lerncode-Auftrag direkt über die API (ein Teil) */
  LL.ki.lerncode = async (a, t) => {
    let teil = t;
    if (!t.text && a.matIds && a.matIds.length) {
      const ids = a.matIds.filter(id => { const m = LL.d.material.find(x => x.id === id); return m && (!t.dateien || !t.dateien.length || t.dateien.includes(m.name)); });
      const mt = materialText(ids.length ? ids : a.matIds); if (!mt.text) { LL.dialog({titel: 'Kein Text im Material', text: 'Aus diesen Dateien konnte die App keinen Text lesen (z. B. Fotos ohne Texterkennung). Nutz den Prompt und hänge die Dateien in der KI-App an.'}); return null; }
      if (mt.gekuerzt) LL.meldung('Das Material ist sehr lang. Nur der Anfang wird gesendet – teil es besser in mehrere Teile.', 'warn');
      teil = Object.assign({}, t, {text: mt.text});
    } else if (!t.text) { LL.dialog({titel: 'Material fehlt', text: 'Für die direkte KI-Anfrage braucht die App das Material als Text. Leg die Dateien zuerst unter „Material“ ab und wähl sie im Auftrag aus – oder nutz den Prompt in deiner KI-App.'}); return null; }
    let prompt = LL.lc.promptFuer(a, teil);
    if (t.status === 'weiter' && t.letzter) prompt += '\n\n' + LL.lc.fortsetzen(t.letzter, t.verworfen);
    return LL.ki.senden(prompt, {zweck: 'Lerncode', ausgabe: a.art === 'klausur' ? 12000 : 8000});
  };

  /* Rückmeldung zu einer freien Antwort: keine Note */
  LL.ki.rueckmeldung = (a, antwort) => LL.ki.senden(`Du gibst einer lernenden Person eine kurze, freundliche Rückmeldung zu ihrer Antwort. ${LL.schule() ? 'Sie geht zur Schule. Schreib einfach.' : 'Sie studiert.'}
Regeln: Keine Note, keine Punktzahl. Nenne zuerst, was gut ist, dann was fehlt oder falsch ist, und einen Tipp. Höchstens 6 Sätze. Stütze dich nur auf die Musterlösung und die Stichpunkte unten. Wenn die Antwort etwas behauptet, das dort nicht steht, sag, dass du es damit nicht prüfen kannst.

FRAGE: ${a.frage}
STICHPUNKTE: ${(a.stichpunkte || []).join(' | ') || '(keine)'}
MUSTERLÖSUNG: ${a.loesung || '(keine)'}
ANTWORT DER PERSON: ${antwort}`, {zweck: 'Rückmeldung', ausgabe: 600});

  /* ---------- Einstellungen und Anleitung ---------- */
  /* KI-Seite in der Claude-Version: kein Schlüssel, keine Kosten bei OpenLab */
  const claudeSeite = () => `
          <section class="ki-kopf">
            <span class="ki-kopf-ic">${LL.icon('gluehbirne')}</span>
            <div><h2>KI über dein Claude-Konto</h2><p>Du nutzt OpenLab in Claude. Die KI-Knöpfe fragen Claude direkt – ohne Schlüssel und ohne Kopieren. OpenLab kostet nichts, die Anfragen zählen zu deinem Claude-Kontingent.</p></div>
          </section>
          ${claudeKi ? `<p class="ki-ok">${LL.icon('haken')} Claude ist bereit. Du kannst loslegen.</p>` : `<p class="warn-box klein">${LL.icon('gluehbirne')} <span>Claude meldet sich noch nicht. Lade die Seite neu und prüf, ob du bei Claude angemeldet bist. Ohne KI geht alles andere genauso.</span></p>`}
          <section class="karte"><h2>Was die KI für dich macht</h2>
            <ul class="ki-kann">
              <li>${LL.icon('karte')}<span><b>Lernstoff aus deinen Dateien</b> – Karteikarten, Fragen und Vokabeln, ohne Kopieren.</span></li>
              <li>${LL.icon('pruefung')}<span><b>Übungs${LL.t('arbeiten', 'klausuren')}</b> schreiben und ein zweites Mal prüfen lassen.</span></li>
              <li>${LL.icon('lupe')}<span><b>Fragen an dein Material</b> – die Antwort kommt nur aus deinen Dateien.</span></li>
              <li>${LL.icon('stift')}<span><b>Rückmeldung</b> zu deinen eigenen Antworten – ohne Note.</span></li>
            </ul></section>
          <section class="karte"><h2>Gut zu wissen</h2>
            <ul class="anl-liste">
              <li>Beim ersten KI-Knopf fragt Claude, ob OpenLab Claude benutzen darf.</li>
              <li>Im kostenlosen Claude-Plan gibt es nur wenige Anfragen. Nimm viel Material lieber in Teilen.</li>
              <li>Deine Lerndaten bleiben in diesem Browser. An Claude geht nur der Text einer KI-Anfrage. Keine Namen, nichts Privates.</li>
              <li>Die Claude-Version hat eigene Daten, getrennt von der OpenLab-Webseite und der App.</li>
              <li>Claude ist laut Anthropic ab 18 Jahren.</li>
            </ul></section>
          <section class="karte"><h2>${LL.icon('gluehbirne')} KI-Helfer im Chat</h2><p class="leise">In VocabLab, ExamLab und Material gibt es unten rechts den Knopf <b>KI-Helfer</b>: Material rein, fragen, Karten übernehmen.</p>
            <label class="schalter"><input type="checkbox" data-kichat ${LL.d.profil.kiChat !== false ? 'checked' : ''}><span>Knopf „KI-Helfer“ zeigen</span></label></section>
          <a class="kn breit" href="#/anleitung/mitohne">${LL.icon('gluehbirne')} Mit KI oder ohne? So läuft das</a>`;

  LL.seite('ki', {
    titel: () => LL.claude ? 'KI über Claude' : 'KI über API', bereich: 'mehr', zurueck: 'mehr', hilfe: 'ki', hilfeLeise: true,
    zeige: el => {
      let zeigen = false;
      if (LL.claude && !claudeKi) claudeKiHolen().then(() => { if (el.isConnected) zeichne(); });
      const zeichne = () => {
        if (LL.claude) { el.innerHTML = claudeSeite(); return; }
        const e = einst(); const a = e.anbieter; const an = ANBIETER[a]; const k = schluessel(a); const v = verbrauch(e); const m = modellVon(e);
        const ok = !!(e.getestet || {})[a] && !!k;
        const bsp = kosten(m, tokens('x'.repeat(30000)), tokens('x'.repeat(10000)));
        const schritt = (nr, fertig, titel, inhalt) => `<li class="ki-schritt ${fertig ? 'fertig' : ''}"><span class="ki-nr" aria-hidden="true">${fertig ? LL.icon('haken') : nr}</span><div class="ki-schritt-inhalt"><h3>${titel}</h3>${inhalt}</div></li>`;
        el.innerHTML = `
          <section class="ki-kopf">
            <span class="ki-kopf-ic">${LL.icon('gluehbirne')}</span>
            <div><h2>KI ist freiwillig</h2><p>OpenLab geht komplett ohne KI. Wenn du willst, nimmt sie dir Arbeit ab. Du hast diese Wege:</p></div>
          </section>
          <div class="ki-wege">
            <a class="ki-weg" href="#/pruefungen">${LL.icon('hand')}<b>Ohne KI</b><span>Karten und Fragen legst du selbst an.</span><em>kostenlos</em></a>
            <a class="ki-weg" href="#/lerncode">${LL.icon('einfuegen')}<b>Lerncode</b><span>Prompt kopieren, in ChatGPT, Gemini oder Claude einfügen, Antwort zurück in die App.</span><em>kostenlos mit deiner KI-App</em></a>
            <div class="ki-weg an">${LL.icon('schloss')}<b>Eigener Schlüssel</b><span>OpenLab fragt die KI direkt. Kein Kopieren mehr.</span><em>kostet pro Anfrage etwas</em></div>
            ${LL.CLAUDE_LINK ? `<a class="ki-weg" href="${LL.CLAUDE_LINK}" target="_blank" rel="noopener">${LL.icon('link')}<b>In Claude öffnen</b><span>Mit deinem Claude-Konto: Die KI-Knöpfe laufen dort direkt, ohne Schlüssel und ohne Kopieren.</span><em>ab 18 · zählt zu deinem Claude-Plan</em></a>` : ''}
          </div>
          <section class="karte"><h2>Was die KI dann für dich macht</h2>
            <ul class="ki-kann">
              <li>${LL.icon('karte')}<span><b>Lernstoff aus deinen Dateien</b> – Karteikarten, Fragen und Vokabeln, ohne Kopieren.</span></li>
              <li>${LL.icon('pruefung')}<span><b>Übungs${LL.t('arbeiten', 'klausuren')}</b> schreiben und ein zweites Mal prüfen lassen.</span></li>
              <li>${LL.icon('lupe')}<span><b>Fragen an dein Material</b> – die Antwort kommt nur aus deinen Dateien.</span></li>
              <li>${LL.icon('stift')}<span><b>Rückmeldung</b> zu deinen eigenen Antworten – ohne Note.</span></li>
            </ul>
            <p class="leise klein">Die Knöpfe dafür erscheinen an den passenden Stellen, sobald dein Schlüssel funktioniert.</p>
          </section>
          <section class="karte"><h2>In 3 Schritten einrichten</h2>
            <ol class="ki-schritte">
              ${schritt(1, true, 'Anbieter wählen', `<div class="chips" role="radiogroup">${Object.entries(ANBIETER).map(([id, x]) => `<button class="chip" role="radio" data-anbieter="${id}" aria-checked="${a === id}" aria-pressed="${a === id}">${esc(x.name)}</button>`).join('')}</div>
                <p class="leise klein">${esc(an.alter)}</p>
                <details class="ki-mehr"><summary><span>Modell ändern</span><small class="leise">${esc(m.name)}</small></summary>
                  <label class="feld"><span>Modell</span><select data-modell>${an.modelle.map(x => `<option value="${x.id}" ${m.id === x.id ? 'selected' : ''}>${esc(x.name)} – ${x.ein.toLocaleString(LL.loc())} $ / ${x.aus.toLocaleString(LL.loc())} $ je 1 Mio. Tokens</option>`).join('')}<option value="__eigen" ${m.unbekannt ? 'selected' : ''}>Anderes Modell (Name eingeben)</option></select></label>
                  ${m.unbekannt || e.eigenesModell ? `<label class="feld"><span>Name des Modells</span><input data-eigen value="${esc(e.modell)}" placeholder="genau wie beim Anbieter" autocapitalize="off" spellcheck="false"></label>` : ''}
                  <p class="leise klein">Für den Anfang reicht das günstige Modell. Preise laut ${esc(an.firma)}, Stand 18.12.2026. <a href="${an.preisSeite}" target="_blank" rel="noopener">Aktuelle Preise</a></p>
                </details>`)}
              ${schritt(2, !!k, `Schlüssel bei ${esc(an.firma)} holen`, `<ol class="ki-mini">${an.schritte.map(x => `<li>${x}</li>`).join('')}</ol>
                <a class="kn" href="${an.schluesselSeite}" target="_blank" rel="noopener">${LL.icon('link')} Seite von ${esc(an.firma)} öffnen</a>
                <p class="leise klein">Die Seite ist auf Englisch und sieht manchmal etwas anders aus. Such dort nach „API keys“.</p>`)}
              ${schritt(3, ok, 'Einfügen und testen', k ? `<p>${LL.icon('haken')} Gespeichert ${dauerhaft(a) ? 'auf diesem Gerät' : 'bis du die App schließt'}: <code>${zeigen ? esc(k) : esc(k.slice(0, 7)) + '…' + esc(k.slice(-4))}</code> <button class="kn-text" data-zeigen>${zeigen ? 'verbergen' : 'zeigen'}</button></p>
                ${ok ? `<p class="ki-ok">${LL.icon('haken')} Verbindung klappt. Du kannst loslegen.</p>` : ''}
                <div class="kn-reihe"><button class="kn ${ok ? '' : 'haupt'}" data-test>${LL.icon('blitz')} Verbindung testen</button><button class="kn gefahr" data-loeschen>${LL.icon('muell')} Schlüssel löschen</button></div>`
                : `<label class="feld"><span>API-Schlüssel von ${esc(an.firma)}</span><input type="password" data-key autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="hier einfügen"></label>
                <label class="haken-zeile"><input type="checkbox" data-merken checked><span>Auf diesem Gerät merken (sonst nur bis die App geschlossen wird)</span></label>
                <button class="kn haupt" data-speichern>Speichern und testen</button>`)}
            </ol>
            <p class="leise klein">${LL.icon('schloss')} Der Schlüssel bleibt auf diesem Gerät, geht nur an ${esc(an.firma)} und ist nie in der Datensicherung. Wer dein Gerät benutzt, kann ihn verwenden.</p>
          </section>
          <section class="karte"><h2>Was kostet das?</h2>
            <p class="anl-geld"><b>Das Geld geht direkt an ${esc(an.firma)}.</b> OpenLab ist kostenlos und verdient nichts daran.</p>
            <p>Du zahlst beim Anbieter nur, was du wirklich nutzt. Ein Beispiel: 10 Seiten Material zu Lernkarten machen kostet mit ${esc(m.name.replace(/ \(.*\)$/, ''))} etwa <b>${geld(bsp)}</b>.</p>
            <p class="leise klein">Geschätzt mit den Preisen oben: etwa 30.000 Zeichen hinein, 10.000 heraus. Vor größeren Anfragen zeigt OpenLab dir die Kosten und fragt nach.</p>
            <p>Diesen Monat: <b>${geld(v.kosten)}</b> · ${mehrzahl(v.anfragen, 'Anfrage', 'Anfragen')}</p>
            <label class="feld"><span>Mein Limit pro Monat in US-Dollar (0 = keins)</span><input type="number" min="0" step="0.5" data-limit value="${e.limit || 0}"></label>
            ${an.limit ? `<p class="leise klein">Sicherer: auch beim Anbieter ein Limit setzen. <a href="${an.limitSeite}" target="_blank" rel="noopener">Limit bei ${esc(an.firma)}</a></p>` : `<p class="leise klein">${a === 'deepseek' ? `${esc(an.firma)} hat kein Ausgabenlimit. Lad nur wenig Guthaben auf.` : `${esc(an.firma)} hat kein festes Ausgabenlimit für Einzelne. Setz dort ein Budget mit Warnung.`}${an.guthabenSeite ? ` <a href="${an.guthabenSeite}" target="_blank" rel="noopener">Abrechnung</a>` : ''}</p>`}
            <button class="kn klein" data-zaehler>Zähler zurücksetzen</button>
          </section>
          <section class="karte"><h2>${LL.icon('gluehbirne')} KI-Helfer im Chat</h2><p class="leise">In VocabLab, ExamLab und Material gibt es unten rechts den Knopf <b>KI-Helfer</b>: Material rein, fragen, Karten übernehmen. Ohne Schlüssel geht er über Kopieren und Einfügen.</p>
            <label class="schalter"><input type="checkbox" data-kichat ${LL.d.profil.kiChat !== false ? 'checked' : ''}><span>Knopf „KI-Helfer“ zeigen</span></label></section>
          <section class="karte ki-fragen"><h2>Kurz erklärt</h2>
            <details><summary>Was ist eine API?</summary><p>Eine Tür, durch die eine App direkt mit einer KI sprechen kann – ohne Chat-Fenster. OpenLab schickt deine Anfrage dorthin und bekommt die Antwort zurück.</p></details>
            <details><summary>Was ist ein API-Schlüssel?</summary><p>Eine lange Zeichenkette, die wie ein Passwort funktioniert. Damit weiß der Anbieter, über welches Konto er abrechnet. Gib ihn niemandem weiter.</p></details>
            <details><summary>Was ist ein Token?</summary><p>Die KI rechnet in Textstückchen, den Tokens. Ein Token ist ungefähr ein kurzes Wort oder ein Teil eines Wortes. Die Preise gelten je 1 Million Tokens.</p></details>
            <details><summary>Was passiert mit meinen Daten?</summary><p>Nur der Text der Anfrage (Aufgabe und Material) geht direkt an ${esc(an.firma)}. OpenLab selbst bekommt nichts. Schick keine Namen und keine privaten Daten an die KI.</p></details>
            <details><summary>Muss ich 18 sein?</summary><p>Die Anbieter verlangen meist 18 Jahre oder die Zustimmung der Eltern. Ob du die KI nutzt, entscheidest du – unter 18 zusammen mit deinen Eltern.</p></details>
            <details><summary>Es klappt nicht. Was jetzt?</summary><p>Prüf, ob du den ganzen Schlüssel kopiert hast und ob beim Anbieter Guthaben da ist. OpenLab sagt dir bei jedem Fehler in einfachen Worten, woran es liegt.</p></details>
            <a class="kn breit" href="#/anleitung/mitohne">${LL.icon('gluehbirne')} Mit KI oder ohne? So läuft das</a>
            <a class="kn breit" href="#/anleitung/api">${LL.icon('frage')} Ausführliche Anleitung mit Bildern</a>
          </section>`;
      };
      el.addEventListener('click', async ev => {
        const b = ev.target.closest('button'); if (!b) return; const e = einst();
        if (b.dataset.anbieter) { e.anbieter = b.dataset.anbieter; e.modell = ''; e.eigenesModell = false; sichern(e); zeigen = false; zeichne(); }
        if (b.hasAttribute('data-zeigen')) { zeigen = !zeigen; zeichne(); }
        if (b.hasAttribute('data-speichern')) {
          const k = $('[data-key]', el).value.trim().replace(/\s/g, ''); if (k.length < 20) { LL.meldung('Der Schlüssel ist zu kurz. Hast du ihn ganz kopiert?', 'warn'); return; }
          const an = ANBIETER[e.anbieter];
          if (an.anfang && !k.startsWith(an.anfang) && !await LL.bestaetigen('Richtiger Schlüssel?', `Schlüssel von ${an.firma} beginnen meist mit „${an.anfang}“. Dieser beginnt anders. Trotzdem speichern?`, 'Trotzdem speichern')) return;
          schluesselMerken(e.anbieter, k, $('[data-merken]', el).checked); zeichne(); testen();
        }
        if (b.hasAttribute('data-test')) testen();
        if (b.hasAttribute('data-loeschen') && await LL.bestaetigen('Schlüssel löschen?', 'Er wird von diesem Gerät entfernt. Beim Anbieter bleibt er gültig – lösch ihn dort, wenn du ihn nicht mehr brauchst.', 'Löschen', 'gefahr')) { schluesselMerken(e.anbieter, ''); if (e.getestet) { delete e.getestet[e.anbieter]; sichern(e); } zeichne(); LL.meldung('Schlüssel gelöscht.'); }
        if (b.hasAttribute('data-zaehler') && await LL.bestaetigen('Zähler zurücksetzen?', 'Der geschätzte Verbrauch dieses Monats wird auf 0 gesetzt.', 'Zurücksetzen')) { delete e.verbrauch[monat()]; sichern(e); zeichne(); }
      });
      el.addEventListener('change', ev => {
        const e = einst();
        if (ev.target.matches('[data-modell]')) { if (ev.target.value === '__eigen') { e.eigenesModell = true; e.modell = ''; } else { e.eigenesModell = false; e.modell = ev.target.value; } sichern(e); zeichne(); }
        if (ev.target.matches('[data-eigen]')) { e.modell = ev.target.value.trim(); e.eigenesModell = true; sichern(e); }
        if (ev.target.matches('[data-kichat]')) { LL.d.profil.kiChat = ev.target.checked; LL.merke('profil'); LL.meldung(ev.target.checked ? 'Der Knopf ist wieder da.' : 'Der Knopf ist ausgeblendet.'); }
        if (ev.target.matches('[data-limit]')) { e.limit = Math.max(0, +ev.target.value || 0); sichern(e); LL.meldung('Limit gespeichert.'); }
      });
      const testen = async () => {
        const e = einst(); const b = $('[data-test]', el); if (b) { b.disabled = true; b.textContent = 'Teste …'; }
        try { await pruefAnfrage(e.anbieter, schluessel(e.anbieter)); const e2 = einst(); e2.getestet = Object.assign({}, e2.getestet, {[e.anbieter]: true}); sichern(e2); LL.dialog({titel: 'Verbindung klappt', text: `Der Schlüssel funktioniert. Ob noch Guthaben da ist, zeigt sich erst bei der ersten richtigen Anfrage.`}); }
        catch (x) { const e2 = einst(); if (e2.getestet) { delete e2.getestet[e.anbieter]; sichern(e2); } LL.dialog({titel: 'Verbindung klappt nicht', text: x instanceof TypeError ? (navigator.onLine ? `Keine Verbindung zu ${ANBIETER[e.anbieter].firma}. Vielleicht blockiert das Netzwerk die Verbindung.` : 'Du bist offline.') : x.message}); }
        finally { zeichne(); }
      };
      zeichne();
    }
  });

  /* ---------- Fragen an das eigene Material, Zusammenfassungen ---------- */
  LL.seite('ki-fragen/', {
    titel: 'Frag dein Material', bereich: 'pruefungen', zurueck: a => a[1] ? `thema/${a[0]}/${a[1]}` : 'pruefung/' + a[0], hilfe: 'kiFragen',
    zeige: (el, [pid, tid]) => {
      const p = LL.ex.von(pid); if (!p) { LL.gehe('pruefungen', true); return; } const th = tid ? LL.ex.thema(p, tid) : null;
      const ids = (p.material || []).filter(id => LL.d.material.some(m => m.id === id));
      const antworten = [];
      const zeichne = () => {
        el.innerHTML = `<section class="karte"><p class="leise klein">Die KI antwortet nur aus deinem Material${th ? ` zum Thema „${esc(th.titel)}“` : ''}. Steht etwas nicht darin, sagt sie das. ${LL.icon('auge')} KI kann sich irren – prüf mit dem Material.</p>
          ${ids.length ? '' : `<p class="warn-box klein">Diese ${LL.t('Arbeit', 'Prüfung')} hat noch kein Material. Leg Dateien unter „Material“ ab und verbinde sie mit der ${LL.t('Arbeit', 'Prüfung')}.</p>`}
          <label class="feld"><span>Deine Frage</span><textarea rows="3" data-frage placeholder="${LL.t('Was ist der Unterschied zwischen …?', 'Erklär mir …')}"></textarea></label>
          <div class="kn-reihe"><button class="kn haupt" data-fragen ${ids.length ? '' : 'disabled'}>${LL.icon('blitz')} Fragen</button>${th ? `<button class="kn" data-zusammen ${ids.length ? '' : 'disabled'}>Zusammenfassung erstellen</button>` : ''}
          ${LL.schule() ? `<button class="kn" data-stufen ${ids.length ? '' : 'disabled'}>In drei Stufen erklären</button>` : ''}</div></section>
          ${antworten.slice().reverse().map(x => `<section class="karte"><p class="feld-titel">${esc(x.f)}</p><div class="fliess">${LL.reich(x.a)}</div>${x.speichern ? `<button class="kn klein" data-als-zf>Als Zusammenfassung des Themas speichern</button>` : ''}</section>`).join('')}`;
      };
      const quelle = () => { const mt = materialText(ids); if (mt.gekuerzt) LL.meldung('Das Material ist sehr lang. Nur der Anfang wird mitgeschickt.', 'warn'); return mt.text; };
      const regel = `Antworte nur mit Hilfe des MATERIALS unten. Wenn die Antwort nicht darin steht, schreib genau: „Das steht nicht in deinem Material.“ und sonst nichts dazu. Nenne am Ende die Fundstelle(n) in Klammern, z. B. (skript.pdf, Seite 3). ${LL.schule() ? 'Die Person geht zur Schule. Schreib einfach und kurz.' : 'Die Person studiert. Schreib fachlich genau und knapp.'} Keine Namen von Personen.`;
      el.addEventListener('click', async ev => {
        const b = ev.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-fragen')) { const f = $('[data-frage]', el).value.trim(); if (!f) { LL.meldung('Schreib zuerst eine Frage.'); return; } const t = quelle(); if (!t) { LL.meldung('Im Material ist kein lesbarer Text.', 'warn'); return; }
          const r = await LL.ki.senden(`${regel}\n${th ? `THEMA: ${th.titel}\n` : ''}FRAGE: ${f}\n\nMATERIAL-ANFANG\n${t}\nMATERIAL-ENDE`, {zweck: 'Frage', ausgabe: 1200}); if (r) { antworten.push({f, a: r}); zeichne(); } }
        if (b.hasAttribute('data-zusammen')) { const t = quelle(); if (!t) return;
          const r = await LL.ki.senden(`${regel}\nAUFGABE: Fasse das Thema „${th.titel}“ in 4 bis 8 Sätzen zusammen. Nur was im Material steht. Danach die wichtigsten Begriffe als kurze Liste mit Erklärung.\n\nMATERIAL-ANFANG\n${t}\nMATERIAL-ENDE`, {zweck: 'Zusammenfassung', ausgabe: 1500}); if (r) { antworten.push({f: 'Zusammenfassung: ' + th.titel, a: r, speichern: true}); zeichne(); } }
        if (b.hasAttribute('data-stufen')) { const f = $('[data-frage]', el).value.trim() || (th ? th.titel : ''); if (!f) { LL.meldung('Schreib, was erklärt werden soll.'); return; } const t = quelle(); if (!t) return;
          const r = await LL.ki.senden(`${regel}\nAUFGABE: Erkläre „${f}“ in drei Stufen. Stufe 1: ganz einfach, wie für ein jüngeres Kind, 2 Sätze. Stufe 2: normal für die Klassenstufe, 3 bis 4 Sätze. Stufe 3: genauer, mit Fachbegriffen aus dem Material. Schreib vor jede Stufe „Stufe 1:“, „Stufe 2:“, „Stufe 3:“.\n\nMATERIAL-ANFANG\n${t}\nMATERIAL-ENDE`, {zweck: 'Erklärung', ausgabe: 1200}); if (r) { antworten.push({f: 'Erklärung in drei Stufen: ' + f, a: r}); zeichne(); } }
        if (b.hasAttribute('data-als-zf')) { const x = antworten.filter(y => y.speichern).pop(); th.zusammenfassung = x.a + '\n\n(Mit KI erstellt – bitte mit dem Material prüfen.)'; LL.merke('pruefungen'); LL.meldung('Als Zusammenfassung gespeichert.', 'gut'); b.remove(); }
      });
      zeichne();
    }
  });
  /* Knopf auf der Prüfungsseite, nur wenn eine KI eingerichtet ist */
  if (LL.PRUEFUNG_EXTRAS) LL.PRUEFUNG_EXTRAS.push(p => LL.ki.bereit() ? `<a class="kn" href="#/ki-fragen/${p.id}">${LL.icon('blitz')} Frag dein Material</a>` : '');
}
