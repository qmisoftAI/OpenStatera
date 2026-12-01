# 01 – Evaluation summary

Date: 2026-12-01 · Status: concept · Author: solo developer

## Goal
Build an EU AI Act compliance platform that
1. interacts with **Openlane** (open-source GRC, Apache-2.0, lists ISO 42001,
   general compliance software, not AI Act-specific),
2. does **not conflict with the VerifyWise license**,
3. lets the personal agent **Chen** work with it securely via **MCP**,
4. runs with **local models only** (Ollama), no data to US cloud AI.

## Result in one paragraph
Feasible with low effort if kept lean: self-hosted Openlane is the UI and system
of record; OpenStatera adds the AI Act controls as data (written clean-room from
EUR-Lex), an AI Act classification questionnaire, a crosswalk to ISO 42001 and
EN 18286, and a thin MCP server for Chen. VerifyWise is not used as code base;
its new license (VCEL 1.0) forbids building a competing commercial product on
its software but explicitly allows independent software talking to it through
a documented interface. No certification is needed for the platform; the trust
approach is CRA basics + public trust page + later pen test + own ISO 27001
controls in Openlane from day one.

## Recommendation
- Go with the **lean version** (≈1–3 weeks of build effort, solo).
- Day-1 spike: verify that Openlane's GraphQL API can create custom
  frameworks/controls/questionnaires. If not, add a small own module (+1–2 weeks).
- Order: own use → one pilot client via KI-Beratung.st → decide on
  certification based on what that client requires.

## Why not the full 12-week plan
The first plan assumed a sellable product with own UI and all AI Act workflows
(Annex IV generators, FRIA, incident workflow). For a solo developer whose own
AI systems are mostly minimal/limited risk this is not needed now; high-risk
obligations for Annex III systems only apply from 2 Dec 2027.
The real bottleneck is not code but **legal content**: correct, reviewed
obligations and controls.
