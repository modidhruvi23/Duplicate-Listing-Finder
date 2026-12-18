# Duplicate Listing Finder

A small, dependency-free matching service and review dashboard for the 500 marketplace listings in `listings.csv`.

## The problem

Sellers describe the same product in different ways: they reorder words, add promotional copy, make typos, and move attributes between the title and details. At the same time, two listings can look alike and still refer to different products. A phone with different storage, a shoe in a different size, or a two-pack instead of a single item must not be silently collapsed into one product.

This project therefore treats duplicate detection as **product identity plus variant resolution**. Text similarity helps a human recognize a listing, but the matching key is based on the brand, an extracted model, and the attributes that distinguish a sellable variant.

## Run it

Requires Node.js 18 or newer. There are no package installs or external services.

```powershell
node server.js
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The service reads `listings.csv` on each analysis run and generates `groups.csv`. The dashboard lets you inspect matched seller listings, search and filter groups, review confidence, see category coverage, re-run matching, and download the required CSV.

To generate the CSV without starting the dashboard:

```powershell
node -e "require('./matcher').runMatching()"
```

## Deliverables

- `matcher.js` parses the input CSV, extracts product models and variant attributes, groups listings, computes summary metrics, and writes the output.
- `server.js` exposes the matcher to the dashboard using Node's built-in HTTP server.
- `index.html`, `styles.css`, and `client.js` provide a responsive catalog review interface with expandable evidence for each group.
- `groups.csv` contains exactly one `id,group_id` row per source listing. Every group uses the lexicographically smallest listing ID in that group as its stable identifier; singletons keep their own ID.
- `listings.csv` is the supplied input dataset.

## Matching approach

1. Parse standard quoted CSV fields, including commas inside listing titles.
2. Normalize case, punctuation, diacritics and whitespace for matching while preserving the original title and seller data for review.
3. Extract a brand-aware model identity (for example, `Nexa P7 Pro`, `Trekline Runner 4`, or `Pristine QuickBoil`). Model patterns prioritize longer names, so `P7 Pro` is not interpreted as `P7` and `Z5s` is not interpreted as `Z5`.
4. Build a variant signature from available evidence such as RAM and storage, color, shoe size, bedsheet size, wattage, bottle volume, appliance capacity, watch face size and pack count. Conflicting known values naturally produce separate groups.
5. If a listing omits a variant attribute, fill it from the rest of the file only when its known attributes are compatible with exactly one observed variant signature. Ambiguous or unidentified products stay separate rather than being forced into a risky merge.
6. Report an evidence score for each group and an average across groups. Known model and variant signals score higher than unresolved titles. These scores are transparent rule-based evidence tiers, **not calibrated probabilities**.

The engine uses explicit brand/model rules for the provided catalog. This is a deliberate precision-first baseline for the exercise. New brands and model formats should be added through reviewed extraction rules or a controlled candidate-review workflow; the code does not pretend that one generic fuzzy-title threshold can safely handle every category.

## Output and metrics

The required `groups.csv` contains only `id` and `group_id`, as specified in the brief. The dashboard also reports:

- **Distinct products:** number of inferred groups, including single-listing groups.
- **Duplicate groups:** groups with at least two listings.
- **Listings clustered:** listings that belong to a duplicate group.
- **Match confidence:** average group evidence score, rounded to a whole percent.

Expanding a group shows the original title, listing ID, seller and price that support the match. This makes both a match and a questionable result reviewable.

## Design note: 20 million listings and 100,000 new listings per day

- **Normalize at ingestion.** Clean casing, punctuation, units and known misspellings. Extract brand, model and category into a canonical product record while retaining the seller's original text.
- **Generate candidates cheaply.** Index brand, model tokens and category to find a small set of likely neighbors. Do not compare every new listing with all 20 million records.
- **Compare identity and variant.** Score title similarity alongside structured attributes such as storage, size, color, capacity and pack count. Treat conflicting variant values as a strong reason to keep products apart.
- **Use confidence gates.** Auto-merge only high-confidence pairs. Send borderline cases to a review queue and track false merges separately from missed duplicates.
- **Scale for daily arrivals.** Process new listings through an idempotent queue in batches, partition candidate search by category or brand, and update only affected product clusters.
- **Keep clusters explainable.** Store evidence, confidence, model version and merge history for each decision. Monitor drift and review samples so matching rules can improve without losing auditability.

## Trade-offs and next steps

This baseline favors avoiding false merges. A title with a new brand/model pattern will be left as a lower-confidence singleton until the model rule is reviewed. The variant dictionary is intentionally compact and tailored to the supplied data; a production service would use category-specific schemas, multilingual aliases, model catalogs, calibrated pair scores, human review, and cluster-level merge/split controls. The demo processes this 500-row file synchronously; the scale design above is a production architecture, not a claim that this small server handles marketplace traffic.
