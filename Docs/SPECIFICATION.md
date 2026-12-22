# KryptonNews
## Technical Specification Document

**Version:** 1.0  
**Status:** Approved Architecture Baseline  
**Project:** KryptonNews  
**Author:** Kryptonite  
**Default branch:** `main`  
**License:** MIT (source code)

---

## 1. Project Overview

### 1.1 Purpose

KryptonNews is a personal cybersecurity technical publication platform designed to publish, organize, and share technical knowledge.

The platform focuses on cybersecurity research, technical tutorials, CTF write-ups, reverse engineering, binary exploitation, cryptography, and web security.

### 1.2 Main Objectives

- Publish technical articles and tutorials.
- Document CTF challenges and solutions.
- Share security research and experiments.
- Organize publications through categories and tags.
- Provide client-side content search.
- Offer an accessible and responsive reading experience.
- Automate testing and deployment.

### 1.3 Target Audience

- Cybersecurity students.
- Security researchers.
- Penetration testers.
- CTF players.
- Software security enthusiasts.

---

## 2. Project Scope

### 2.1 Included Features

- Homepage.
- Technical articles.
- CTF write-ups.
- Research publications.
- Category and tag navigation.
- Client-side search.
- Light and dark themes.
- Syntax highlighting.
- Automatic table of contents.
- Reading time estimation.
- RSS feed.
- XML sitemap.
- SEO metadata.
- Responsive interface.
- Automated deployment.

### 2.2 Excluded Features

The following features are outside the initial MVP:

- User authentication.
- User accounts.
- Comments.
- Administrative dashboard.
- Database.
- Backend API.
- Newsletter.
- User-generated content.

---

## 3. Technology Stack

| Component | Technology |
|---|---|
| Framework | Astro |
| Language | TypeScript |
| Content Management | Astro Content Collections |
| Content Format | Markdown |
| Styling | Tailwind CSS |
| Syntax Highlighting | Shiki |
| Search | Client-side JavaScript |
| Package Manager | npm |
| Version Control | Git |
| CI/CD | GitHub Actions |
| Hosting | GitHub Pages |

Dependencies must be compatible with the selected Astro version and locked through `package-lock.json`.

---

## 4. System Architecture

KryptonNews follows a static-first, component-based architecture.

### 4.1 Architectural Layers

1. Presentation Layer
   - Pages
   - Layouts
   - UI Components
   - Tailwind CSS

2. Application Layer
   - Search Engine
   - Theme Manager
   - Taxonomy Manager
   - Reading Time Calculator

3. Content Layer
   - Articles Collection
   - Write-ups Collection
   - Research Collection
   - Schema Validation

4. Generation Layer
   - Astro Build
   - HTML Generation
   - CSS and JavaScript Bundling
   - Search Index Generation

5. Deployment Layer
   - GitHub Actions
   - GitHub Pages

### 4.2 Architectural Principles

- Static-first generation.
- Content-driven architecture.
- Separation of concerns.
- Reusable components.
- Progressive enhancement.
- Minimal JavaScript.
- No unnecessary external dependencies.

---

## 5. Content Management

Three independent content collections will be implemented.

### 5.1 Articles

Purpose: General technical publications, tutorials, and explanations.

### 5.2 Write-ups

Purpose: CTF challenge documentation and technical solutions.

Additional metadata:
- ctfName
- ctfYear
- challengeName
- difficulty
- points

### 5.3 Research

Purpose: Technical research, experiments, and investigations.

Additional metadata:
- researchArea
- technologies
- references
- status

### 5.4 Common Metadata

All collections must support:

- title
- description
- pubDate
- updatedDate (optional)
- category
- tags
- author
- draft
- cover (optional)

Content schemas must validate metadata during the build.

Draft content must never appear in production pages, RSS feeds, or the search index.

---

## 6. Taxonomy

KryptonNews uses a hybrid classification system.

### 6.1 Main Categories

- Web Security
- Binary Exploitation
- Reverse Engineering
- Cryptography
- Digital Forensics
- Network Security
- OSINT
- System Security

### 6.2 Tags

Tags are flexible and may include:

- xss
- idor
- ssrf
- uaf
- rop
- rsa
- linux
- gdb
- ghidra
- http

Each publication must have one primary category and may have multiple tags.

---

## 7. Application Routes

| Route | Description |
|---|---|
| `/` | Homepage |
| `/blog/` | Articles listing |
| `/blog/[slug]/` | Article details |
| `/writeups/` | Write-ups listing |
| `/writeups/[slug]/` | Write-up details |
| `/research/` | Research listing |
| `/research/[slug]/` | Research details |
| `/categories/` | Category directory |
| `/tags/` | Tag directory |
| `/search/` | Search interface |
| `/about/` | Author information |
| `/rss.xml` | RSS feed |
| `/sitemap-index.xml` | Sitemap |

All routes must support the GitHub Pages base path.

---

## 8. Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Display homepage | Must |
| FR-02 | List technical articles | Must |
| FR-03 | Display individual articles | Must |
| FR-04 | List CTF write-ups | Must |
| FR-05 | Display individual write-ups | Must |
| FR-06 | List research publications | Must |
| FR-07 | Display individual research | Must |
| FR-08 | Filter by category | Must |
| FR-09 | Filter by tags | Must |
| FR-10 | Search publications | Must |
| FR-11 | Switch visual themes | Must |
| FR-12 | Highlight source code | Must |
| FR-13 | Generate table of contents | Should |
| FR-14 | Estimate reading time | Should |
| FR-15 | Generate RSS feed | Should |
| FR-16 | Generate sitemap | Should |
| FR-17 | Display related publications | Could |

---

## 9. Search Architecture

The search engine must operate entirely in the browser.

A JSON search index will be generated during the Astro build.

Searchable fields:
- Title
- Description
- Category
- Tags

Requirements:
- Case-insensitive matching.
- Normalized search terms.
- Relevant result ordering.
- Empty-state handling.
- No external search service.

The index must exclude draft publications.

---

## 10. Theme Management

Two themes are supported:

- Light
- Dark

Requirements:

- Respect the operating system preference on first visit.
- Allow manual theme selection.
- Persist manual preference locally.
- Prevent theme flashing during initialization.
- Maintain sufficient contrast and accessibility.

---

## 11. UI/UX Requirements

The visual identity must remain minimalist and editorial.

Design principles:

- Neutral color palette.
- Discreet accent colors.
- Readable typography.
- Consistent spacing.
- Responsive layouts.
- Clear navigation.
- Comfortable reading width.
- Distinct code-block presentation.

The interface must support mobile, tablet, and desktop screens.

---

## 12. Security Requirements

- No API keys or secrets in the public repository.
- Minimal GitHub Actions permissions.
- Dependencies tracked through npm lockfile.
- Controlled Markdown rendering.
- No unnecessary third-party scripts.
- Safe external link handling.
- Validation before production deployment.
- Protected main branch.

The source code will use the MIT License.

Editorial content and third-party images must follow their separately defined copyright and attribution policies.

---

## 13. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-01 | Fast static page delivery |
| NFR-02 | Responsive interface |
| NFR-03 | Accessible semantic HTML |
| NFR-04 | SEO metadata |
| NFR-05 | Modular and maintainable source code |
| NFR-06 | Reproducible builds |
| NFR-07 | Secure deployment workflow |
| NFR-08 | Extensible content architecture |

---

## 14. CI/CD

GitHub Actions will automate validation and deployment.

### Validation Workflow

1. Checkout repository.
2. Install dependencies using `npm ci`.
3. Run Astro and TypeScript checks.
4. Validate content collections.
5. Build the production website.
6. Perform configured quality checks.

### Deployment Workflow

1. Trigger on changes to `main`.
2. Install dependencies.
3. Build the production website.
4. Upload the GitHub Pages artifact.
5. Deploy the artifact.
6. Verify the production website.

Deployment must only happen after successful validation.

---

## 15. Acceptance Criteria

The MVP is accepted when:

- All primary routes work.
- All three content collections are operational.
- Content schemas reject invalid metadata.
- Drafts are excluded from production.
- Search returns relevant publications.
- Light and dark themes work.
- Shiki highlights supported languages.
- Navigation works on mobile and desktop.
- RSS and sitemap are generated.
- GitHub Actions completes successfully.
- GitHub Pages serves the production site.
- Internal links respect the deployment base path.

---

## 16. Project Constraints

- No backend.
- No database.
- No paid infrastructure.
- English publication language.
- Markdown-based publishing.
- GitHub-based version control.
- Static hosting.

---

**Document:** KryptonNews Technical Specification  
**Version:** 1.0  
**Owner:** Kryptonite
