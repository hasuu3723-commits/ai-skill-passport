# AI Skill Passport

AI Skill Passport is a full-stack digital skills verification, credential mapping, GitHub project showcase, and bridging support platform built to help refugees, displaced professionals, and international job seekers demonstrate verified competencies to employers.

## Integrated Modules

1. **Module One — AI Skill Passport**: Candidate profile builder (identity, education, experience, languages, career interests), categorized skills management with evidence uploads, AI-assisted competency analysis clearly distinguished from human-verified skills, privacy-controlled public portfolio sharing (`/#/passport/:slug`), and client-side PDF passport export (`jsPDF`).
2. **Module Two — Credential Mapper**: Academic and vocational qualification registry with document upload, Gemini AI qualification classification & missing-document checklists (with explicit non-equivalency disclaimers), and human assessor verification workflows.
3. **Module Three — Bridging & Assessment Support**: Interactive scored micro-assessments, AI-identified skills gap recommendations, curated verified external learning opportunities (Kiron, Coursera/UNHCR, ENIC-NARIC, UNESCO, ILO, freeCodeCamp), and 5-stage application/referral tracking.
4. **My Project Showcase & GitHub Integration**: Featured project submission with live GitHub REST API repository inspection (languages, README, file tree, last updated timestamp) and AI technical summary with proficiency caveat.
5. **Administrator & Assessor Console**: Role-based governance console for reviewing candidate profiles, approving/rejecting qualifications, verifying skills and project evidence, managing learning opportunities, and assigning user roles.

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, jsPDF
- **Backend**: Node.js + Express (`server.ts`)
- **Database & Auth**: Firebase Authentication (Google Sign-In) & Cloud Firestore with hardened security rules (`firestore.rules`)
- **AI & External APIs**: `@google/genai` (`gemini-4-hydrogen`) and GitHub REST API (`api.github.com`)

## Environment Configuration

See `.env.example`:
- `GEMINI_API_KEY`: Server-side Gemini API key (configured via Secrets panel; never exposed to client).
- `GITHUB_TOKEN`: Optional GitHub personal access token for higher GitHub REST API rate limits.
- `APP_URL`: Runtime application URL.

## Running & Testing

```bash
npm install
npm run lint
npm run build
npm run dev
```

Security rules verification:
```bash
npx eslint firestore.rules
```
See `security_spec.md` and `firestore.rules.test.ts` for the 12 adversarial security invariants.
