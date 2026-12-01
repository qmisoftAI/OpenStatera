# 05 – Trust approach and costs

## Market figures (vendor/auditor ranges, 2026)
**SOC 2 Type I** (what VerifyWise has)
- Audit fee: ~$7.5k–15k for small/midsize companies
- All-in first year: ~$15k–40k; lean small team $25k–50k
- Internal effort: 100–300+ hours
- Type I = point-in-time; buyers soon want Type II ($12k–100k+);
  annual re-audits ~70–80% of initial fee
- Issued by US CPA firms – less weight with EU clients

**ISO 27001**
- First year SME 10–50 staff: ~€35k–50k; small scope ~€25k–50k
- Consultant day rates €1,200–2,500
- Certificate valid 3 years with annual surveillance audits
- Covers ~60–70% of NIS-2 requirements; combinable with ISO 42001

## Solo developer reality
- Main cost is own time (150–300 h for ISO 27001), taken from product work.
- If certified later: minimum audit days by headcount (est. €5–10k initial –
  get quotes from TÜV Austria, Quality Austria, DQS, SGS).
- Auditor topics for a one-person company:
  - separation of duties → compensating controls (automated tests, signed
    commits, immutable logs, protected backups)
  - internal audit must be objective → buy in 1–2 days
  - continuity → emergency access, recovery procedure, named deputy

## Decided approach (no certification for now)
1. **CRA basics** (if shipped): SBOM (e.g. CycloneDX for npm, per release),
   vulnerability-handling policy incl. ENISA reporting duty,
   `/.well-known/security.txt`, update/support policy.
2. **Public trust page**: hosting, encryption, backup, logging, local models
   only – no data to US cloud AI (selling point for EU clients).
3. **External penetration test** (~€2–5k) once the platform has clients.
4. **Own ISO 27001 controls in Openlane from day one** → later certification
   becomes a formality.

Estimated cash cost of this approach: ~€0–3k before clients, + pen test later.
