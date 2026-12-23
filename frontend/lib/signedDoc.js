/**
 * The signed-document request (Sign tab → Submit). eMachine's service builds the document and does everything
 * downstream (Autodesk Cost change order, emails); the app only has to send it the tag's data in this shape.
 */
import { apexConfig } from './apexConfig';
import { ApiError, WritesDisabledError } from './apexHttp';
import { log } from './logger';

const str = (v) => (v == null ? '' : String(v));

/**
 * The signature as a small PNG data URL for tag_signature.signature (a TEXT column, at most 64 KB):
 * redrawn at most `maxWidth` wide, and smaller again until it fits. Resolves to '' if it can't be made to fit.
 */
export async function compactSignature(dataUrl, { maxWidth = 600, limit = 60000 } = {}) {
  if (!dataUrl) return '';
  const img = await new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = dataUrl;
  });
  for (let w = Math.min(maxWidth, img.naturalWidth || maxWidth); w >= 150; w = Math.round(w * 0.75)) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * w));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const out = canvas.toDataURL('image/png');
    if (out.length <= limit) return out;
  }
  return dataUrl.length <= limit ? dataUrl : '';
}

/** A data URL (or bare base64) of a PNG → bare base64, which is what the service expects. */
export const pngBase64 = (v) => str(v).replace(/^data:image\/[a-z+.-]+;base64,/i, '').replace(/\s+/g, '');

/**
 * Labor rates from tag_labor_rates (LaborType → Amount) as numbers. NC = non-contract, PT = premium time;
 * REG / OT / DT = regular, overtime, double time.
 */
export function rateTable(rows) {
  const rates = {};
  for (const r of rows || []) {
    const amount = Number(r.Amount);
    if (r.LaborType && r.Amount != null && r.Amount !== '' && Number.isFinite(amount)) rates[String(r.LaborType).trim()] = amount;
  }
  return rates;
}

const CODE_KINDS = { 1: 'Labor', 2: 'Materials', 4: 'Owned Equipment', 5: 'Rented Equipment' };

/**
 * The name for a budget line if Autodesk doesn't have its cost code yet (the old Blockly GetTradeCodeName): the trade's display name for
 * the code without its last digit, plus what the last digit means ("Drywall-Labor"). `trades` maps a trade code to its display name.
 */
export function budgetName(code, trades) {
  const display = trades[code.slice(0, -1)];
  if (display) return `${display}-${CODE_KINDS[code.slice(-1)] || 'Other'}`;
  if (code === '915') return 'EQUIPMENT: Rented Equipment';
  if (code === '897') return 'SMALL TOOLS: Other';
  return 'Unknown Code';
}

/** { TradeCode: display name } from the tradeNames rows. */
export function tradeNameTable(rows) {
  const trades = {};
  for (const r of rows || []) if (r.TradeCode && r.display_name) trades[String(r.TradeCode).trim()] = String(r.display_name).trim();
  return trades;
}

/**
 * The Autodesk cost items (the old Blockly app's LoadCostItems): each grouped line from the tag with its estimated cost.
 *   Extra Work (not premium): "... Regular (Labor)" = qty × NC_REG, "... Overtime (Labor)" = qty × NC_OT, "... Doubletime (Labor)" = qty × NC_DT
 *   OT - Premium Time Only:   "... Overtime (Labor)" = qty × PT_OT, "... Doubletime (Labor)" = qty × PT_DT, anything else 0
 *   Other expenses: quantity 1, estimated = the expense's dollar amount (`amount`).
 *   Materials and equipment: estimated 0 (only the quantity goes to Autodesk).
 * `rows` are { code, name, quantity, amount? }; a labor rate that is needed but missing throws, so nothing is sent with a made-up cost.
 */
export function buildCostItems(rows, isPremium, rates, trades = {}) {
  const rateFor = (name) => {
    const kind = /Doubletime \(Labor\)/.test(name) ? 'DT' : /Overtime \(Labor\)/.test(name) ? 'OT' : /Regular \(Labor\)/.test(name) ? 'REG' : '';
    if (!kind || (isPremium && kind === 'REG')) return 0;
    const key = `${isPremium ? 'PT' : 'NC'}_${kind}`;
    if (!(key in rates)) throw new ApiError(`The labor rate ${key} is missing in tag_labor_rates, so the cost can't be worked out.`);
    return rates[key];
  };
  return (rows || []).map((r) => {
    const quantity = Number(r.quantity) || 0;
    const amount = r.amount == null || r.amount === '' ? null : Number(r.amount) || 0;
    return {
      code: str(r.code), name: str(r.name), quantity,
      estimated: Math.round((amount ?? quantity * rateFor(str(r.name))) * 100) / 100,
      budget_name: budgetName(str(r.code), trades),
    };
  });
}

const rows = (list, fields) => (list || []).map((r) => Object.fromEntries(fields.map((f) => [f, str(r[f])])));

/**
 * Build the JSON body. Field names, order and string-valued numbers follow the captured request.
 * "Send for signature" sends the same document without the signature image and with `unsign_reason` (why the approver isn't signing now).
 * `data` is what Submit gathered: { job, labor, materials, equipment, expenses, photos } (database rows)
 * plus `issues` (labels like "5 : Room has been dropped").
 */
export function buildSignedDocBody({ tag, signature, user, data }) {
  const job = data.job || {};
  const send = signature.mode === 'send';
  return {
    description: str(tag.description),
    customer_name: str(tag.customerName || job.CustomerName),
    customer_email: str(signature.email),
    job_name: str(tag.jobName || job.JobName),
    job_address: str(tag.address || job.Address),
    job_city_zip: str(job.City),
    tag_date: str(tag.tagDate),
    job_num: str(tag.jobNo),
    tag_num: str(tag.tagNumber),
    pm_email: str(tag.pmEmail || job.PMEmail),
    originator_email: str(user.email),
    ...(send ? {} : { signature_image_b64: pngBase64(signature.image) }),
    signer_name: str(signature.approver),
    ...(send ? { unsign_reason: str(signature.reason) } : {}),
    pm_name: str(job.PMName),
    issue_table: (data.issues || []).map(str),
    labor_table: rows(data.labor, ['EmployeeName', 'TradeName', 'ST', 'OT', 'DT', 'POT', 'PDT']),
    material_table: rows(data.materials, ['Description', 'Trade', 'Qty', 'Length']),
    equipment_table: rows(data.equipment, ['Description', 'Qty']),
    expense_table: rows(data.expenses, ['Description', 'Amount']),
    files_table: rows(data.photos, ['photo_url']),
    // Only when the cost items were worked out: the service creates the Autodesk change order from them.
    ...(data.costItems ? { is_premium: !!tag.isPremium, cost_items: data.costItems } : {}),
  };
}

const webUrl = (v) => {
  try {
    const u = new URL(String(v));
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
};

/** The links in the service's reply: `pdf_link` is the signed document; only web links are accepted. */
export function signedDocLinks(reply) {
  const r = reply && typeof reply === 'object' ? reply : {};
  const pdf = webUrl(r.pdf_link);
  const expires = Number(new URL(pdf || 'http://x').searchParams.get('Expires')) || 0; // the S3 link's expiry, in seconds
  return { docId: str(r.doc_id), pdf, expiresAt: expires ? expires * 1000 : 0, autodesk: webUrl(r.autodesk?.web_view_url) };
}

const KEY = (tagId) => `stockham.signedDoc.${tagId}`;

/** Keep the links for this browser session so the tag still shows its document after it reloads (it becomes read-only). */
export function rememberSignedDoc(tagId, links) {
  try { sessionStorage.setItem(KEY(tagId), JSON.stringify({ ...links, at: Date.now() })); } catch { /* storage unavailable */ }
}

export function recallSignedDoc(tagId) {
  try {
    const links = JSON.parse(sessionStorage.getItem(KEY(tagId)) || 'null');
    return links?.pdf && !(links.expiresAt && links.expiresAt < Date.now()) ? links : null;
  } catch {
    return null;
  }
}

/** What must be there before the service is called (it would produce a document with holes otherwise). */
export function signedDocProblems(body) {
  const p = [];
  if ('unsign_reason' in body) {
    if (!body.unsign_reason) p.push('Choose a reason for sending the tag for signature');
    if (!body.customer_email) p.push('Enter a valid email to send the tag to');
  } else if (!body.signature_image_b64) p.push('The approver needs to sign above');
  if (!body.signer_name) p.push('Choose an approver');
  if (!body.tag_num) p.push('Enter a tag number on the Details tab');
  if (!body.job_num) p.push('Select a job on the Details tab');
  return p;
}

/**
 * Send it. Resolves to the service's reply (parsed JSON, or text). Refuses to run while saving is turned off.
 * A body with `unsign_reason` goes to the send-for-signature endpoint, the others to the signed-document one.
 */
export async function postSignedDoc(body, userEmail, signal) {
  const cfg = apexConfig.submit;
  const url = 'unsign_reason' in body ? cfg.sendUrl : cfg.url;
  if (!apexConfig.emachine.writesEnabled) {
    console.info('[read-only] signed-document request that would have been sent:', url, { ...body, ...('signature_image_b64' in body ? { signature_image_b64: `(${body.signature_image_b64.length} chars)` } : {}) });
    log.warn('submit', 'Submit blocked: writes are turned off', { tag: body.tag_num });
    throw new WritesDisabledError([{ method: 'POST', url, table: 'signed-document' }]);
  }
  const started = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new DOMException('timeout', 'TimeoutError')), cfg.timeoutMs);
  signal?.addEventListener('abort', () => ctrl.abort(signal.reason), { once: true });
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { Accept: '*/*', 'Content-Type': 'application/json', instantarusername: str(userEmail) },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch (e) {
    if (signal?.aborted) throw e;
    log.error('submit', 'Signed-document service unreachable or timed out', { tag: body.tag_num, ms: Date.now() - started });
    throw new ApiError(ctrl.signal.reason?.name === 'TimeoutError'
      ? 'The signed document is taking too long. Check the tag before trying again.'
      : 'Can’t reach the signed-document service. Check your connection.');
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  let reply = text;
  try { reply = text ? JSON.parse(text) : null; } catch { /* plain text */ }
  if (!res.ok) {
    const detail = typeof reply === 'string' ? reply : reply?.message || reply?.error || reply?.detail;
    log.error('submit', `Signed document failed (${res.status})`, { tag: body.tag_num, status: res.status, detail: detail ? String(detail).slice(0, 300) : undefined });
    throw new ApiError(`The signed document couldn’t be created (${res.status})${detail ? `: ${String(detail).slice(0, 160)}` : ''}`, { status: res.status });
  }
  log.info('submit', 'unsign_reason' in body ? 'Sent for signature' : 'Signed document submitted', { tag: body.tag_num, job: body.job_num, ms: Date.now() - started });
  return reply;
}
