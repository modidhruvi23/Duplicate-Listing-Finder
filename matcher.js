const fs = require('node:fs');
const path = require('node:path');

const DATA_PATH = path.join(__dirname, 'listings.csv');

function parseCsv(text) {
  const rows = [];
  let row = [];
  let value = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { value += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else value += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(value); value = ''; }
    else if (char === '\n') { row.push(value.replace(/\r$/, '')); rows.push(row); row = []; value = ''; }
    else value += char;
  }
  if (value.length || row.length) { row.push(value.replace(/\r$/, '')); rows.push(row); }
  if (rows.length < 2) throw new Error('The listings CSV is empty or missing its header.');
  const headers = rows.shift().map((header) => header.trim());
  return rows.filter((cells) => cells.some(Boolean)).map((cells) => Object.fromEntries(headers.map((header, index) => [header, (cells[index] || '').trim()])));
}

const normalized = (value) => String(value || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9.]+/g, ' ').trim().replace(/\s+/g, ' ');
const compact = (value) => normalized(value).replace(/\s/g, '');

function productModel(listing) {
  const text = normalized(`${listing.brand} ${listing.title} ${listing.details}`);
  const brand = normalized(listing.brand);
  const match = (pattern) => text.match(pattern)?.[0].replace(/\s+/g, '') || null;
  const models = {
    auralis: () => match(/\bbuds\s*\d+\s*lite\b/) || match(/\bbuds\s*\d+\b/) || match(/\bbass\s*\d+\b/),
    lumio: () => /\bsmartbulb\b/.test(text) ? 'smartbulb' : match(/\bvision\s*\d+\b/),
    nexa: () => match(/\bnote\s*11\s*pro\b/) || match(/\bnote\s*11\b/) || match(/\bp\s*7\s*pro\b/) || match(/\bp\s*7\b/) || match(/\bp\s*8\b/),
    zentro: () => match(/\bz\s*5\s*s\b/) || match(/\bz\s*6\b/) || match(/\bz\s*5\b/),
    clickr: () => match(/\bm\s*\d{3}\b/),
    kairo: () => match(/\bfit\s*2\s*max\b/) || match(/\bband\s*5\b/) || match(/\bfit\s*2\b/) || match(/\bfit\s*3\b/),
    volta: () => /\bpowergo\b/.test(text) ? `powergo${/\bslim\b/.test(text) ? 'slim' : ''}` : null,
    trekline: () => match(/\bvoyager\s*45\b/) || match(/\brunner\s*4\b/) || match(/\brunner\s*5\b/),
    shieldz: () => {
      const compatible = text.match(/\b(?:nexa|zentro)\s+p?\s*\d+\s*(?:pro|s)?\b/)?.[0];
      return compatible ? `case${compact(compatible)}` : null;
    },
    hydra: () => /\bwater\s*bottle\b/.test(text) || /\binsulated\s*bottle\b/.test(text) ? 'steelbottle' : null,
    snuggle: () => /\bbedsheet\b/.test(text) ? 'cottonclassic' : null,
    zest: () => /\bair\s*fryer\b/.test(text) ? 'crisp' : null,
    pristine: () => match(/\bmixie\s*pro\b/) || match(/\bmixie\s*lite\b/) || match(/\binducook\b/) || match(/\bquickboil\b/),
  };
  return models[brand]?.() || null;
}

function variantKey(listing) {
  const text = normalized(`${listing.title} ${listing.details}`);
  const features = [];
  const memory = [...text.matchAll(/\b(\d{1,3})\s*(?:gb|g\s*b)\b/g)].map((m) => Number(m[1]));
  if (memory.length >= 2) features.push(`memory:${memory[0]}-${memory[1]}`);

  const colorAliases = [
    ['midnight black', 'black'], ['graphite', 'graphite'], ['light blue', 'light-blue'],
    ['sky blue', 'sky-blue'], ['navy', 'navy'], ['mint green', 'mint-green'],
    ['pink gold', 'pink-gold'], ['lavender', 'lavender'], ['maroon', 'maroon'],
    ['teal', 'teal'], ['indigo', 'indigo'], ['olive', 'olive'], ['grey', 'grey'],
    ['gray', 'grey'], ['white', 'white'], ['silver', 'silver'], ['black', 'black'],
    ['blue', 'blue'], ['pink', 'pink'], ['red', 'red'],
  ];
  for (const [needle, canonical] of colorAliases) {
    if (new RegExp(`\\b${needle}\\b`).test(text)) { features.push(`color:${canonical}`); break; }
  }

  const brand = normalized(listing.brand);
  if (brand === 'nexa' || brand === 'zentro') {
    const size = text.match(/\b(\d+)\s*(?:gb\s*ram\s*(?:and|\+)?\s*)?(?:\/|\+|\s)\s*(\d+)\s*gb\s*(?:storage)?\b/);
    if (size && !features.some((feature) => feature.startsWith('memory:'))) features.push(`memory:${size[1]}-${size[2]}`);
  }

  const shoeSize = text.match(/\b(?:size\s*(?:uk\s*)?|uk\s*)(\d{1,2})\b/);
  if (brand === 'trekline' && /runner/.test(text) && shoeSize) features.push(`shoe:${shoeSize[1]}`);

  if (brand === 'snuggle') {
    const bedSize = text.match(/\b(double|king|single|queen)\b/);
    if (bedSize) features.push(`size:${bedSize[1]}`);
  }

  const capacityPatterns = brand === 'lumio'
    ? [/\b(\d{1,2})\s*(?:w|watt)\b/]
    : brand === 'volta' ? [/\b(\d{4,5})\s*mah\b/]
      : brand === 'hydra' ? [/\b(\d+(?:\.\d+)?)\s*(ml|l)\b/]
        : brand === 'zest' ? [/\b(\d+(?:\.\d+)?)\s*l\b/]
          : brand === 'pristine' ? [/\b(\d+(?:\.\d+)?)\s*l\b/, /\b(\d{3,4})\s*(?:w|watt)\b/]
            : brand === 'kairo' ? [/\b(\d{2})\s*mm\b/]
              : brand === 'lumio-tv' ? [/\b(\d{2})\s*(?:inch|inches|\")\b/] : [];
  for (const pattern of capacityPatterns) {
    const found = text.match(pattern);
    if (found) { features.push(`spec:${found[0].replace(/\s+/g, '')}`); break; }
  }
  if (brand === 'lumio' && /\bvision\b/.test(text)) {
    const inches = text.match(/\b(\d{2})\s*(?:inch|inches|in\b|\")/);
    if (inches) features.push(`screen:${inches[1]}`);
  }
  if (brand === 'auralis' && /\bheadphones\b/.test(text)) { /* model already carries headphone series */ }

  const pack = text.match(/\b(?:pack\s*of\s*(\d+)|set\s*of\s*(\d+)|combo\s*set\s*of\s*(\d+))\b/);
  if (pack) features.push(`pack:${pack[1] || pack[2] || pack[3]}`);
  if (brand === 'pristine' && /\bmixie\b/.test(text)) {
    const jars = text.match(/\b(\d+)\s*jars?\b/);
    const watts = text.match(/\b(\d{3,4})\s*(?:w|watt)\b/);
    if (jars) features.push(`jars:${jars[1]}`);
    if (watts) features.push(`power:${watts[1]}`);
  }
  if (brand === 'kairo' && /\bfit\b/.test(text)) {
    const face = text.match(/\b(\d{2})\s*mm\b/);
    if (face && !features.some((feature) => feature.startsWith('spec:'))) features.push(`face:${face[1]}`);
  }
  if (brand === 'lumio' && /\bvision\b/.test(text)) {
    const screen = text.match(/\b(\d{2})\s*(?:inch|inches|in\b|\")/);
    if (screen) features.push(`screen:${screen[1]}`);
  }
  return [...new Set(features)].sort();
}

function analyzeListings(listings) {
  const prepared = listings.map((listing) => {
    const model = productModel(listing);
    const variant = variantKey(listing);
    const brand = normalized(listing.brand);
    const identity = model ? `${brand}|${model}` : `${brand}|unresolved|${compact(listing.title)}`;
    return { ...listing, model, variant, identity };
  });

  // A seller may omit one attribute that another seller supplied. Fill a missing
  // variant only when the available catalog evidence leaves exactly one option.
  const knownVariants = new Map();
  for (const item of prepared) {
    if (!knownVariants.has(item.identity)) knownVariants.set(item.identity, new Map());
    knownVariants.get(item.identity).set(item.variant.join('|'), item.variant);
  }
  const buckets = new Map();
  const enriched = prepared.map((item) => {
    const observed = [...knownVariants.get(item.identity).values()];
    const signatures = observed.filter((signature) => !observed.some((other) =>
      other.length > signature.length && signature.every((feature) => other.includes(feature))));
    const compatible = signatures.filter((candidate) => item.variant.every((feature) => {
      const prefix = feature.slice(0, feature.indexOf(':') + 1);
      const other = candidate.find((value) => value.startsWith(prefix));
      return other === feature;
    }));
    const compatibleKeys = new Set(compatible.map((variant) => variant.join('|')));
    const resolvedVariant = compatibleKeys.size === 1 && compatible[0].length > item.variant.length
      ? compatible[0] : item.variant;
    const key = `${item.identity}|${resolvedVariant.join('|')}`;
    const confidence = !item.model ? 0.42 : resolvedVariant.length >= 2 ? 0.94 : resolvedVariant.length === 1 ? 0.86 : 0.72;
    const enrichedItem = { ...item, variant: resolvedVariant, matchKey: key, confidence };
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(enrichedItem);
    return enrichedItem;
  });

  const groups = [...buckets.values()].map((items) => {
    const sorted = [...items].sort((a, b) => a.id.localeCompare(b.id));
    const duplicate = sorted.length > 1;
    const confidence = Math.round((sorted.reduce((sum, item) => sum + item.confidence, 0) / sorted.length) * 100);
    const groupId = sorted[0].id;
    const title = sorted[0].model
      ? `${sorted[0].brand} ${sorted[0].model.replace(/(buds|bass|vision|note|band|fit|powergo|voyager|runner|case|mixie|quickboil|inducook|crisp|smartbulb)/g, '$1 ' ).trim()}`
      : sorted[0].title;
    return { id: groupId, title, listingCount: sorted.length, confidence, duplicate, listings: sorted, matchKey: sorted[0].matchKey };
  }).sort((a, b) => b.listingCount - a.listingCount || a.title.localeCompare(b.title));

  const groupByKey = new Map(groups.map((group) => [group.matchKey, group]));
  const assignments = enriched.map((listing) => ({ id: listing.id, group_id: groupByKey.get(listing.matchKey).id }));
  const duplicates = groups.filter((group) => group.duplicate);
  const metrics = {
    totalListings: listings.length,
    distinctProducts: groups.length,
    duplicateGroups: duplicates.length,
    duplicateListings: duplicates.reduce((sum, group) => sum + group.listingCount, 0),
    singletonGroups: groups.length - duplicates.length,
    averageConfidence: Math.round(groups.reduce((sum, group) => sum + group.confidence, 0) / Math.max(groups.length, 1)),
    highConfidenceGroups: groups.filter((group) => group.confidence >= 85).length,
  };
  return { metrics, groups, assignments, listings: enriched };
}

function runMatching() {
  const source = fs.readFileSync(DATA_PATH, 'utf8');
  const listings = parseCsv(source);
  const result = analyzeListings(listings);
  const output = ['id,group_id', ...result.assignments.map(({ id, group_id }) => `${id},${group_id}`)].join('\n') + '\n';
  fs.writeFileSync(path.join(__dirname, 'groups.csv'), output, 'utf8');
  return result;
}

module.exports = { analyzeListings, parseCsv, runMatching };
