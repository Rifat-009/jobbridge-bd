# Contributing to JobBridge BD

Thank you for helping improve **JobBridge BD** for job seekers and fresh graduates across Bangladesh!

Maintained by **Arafat Ullah Rifat** (`arafatullahrifat09@gmail.com`).

## Ground Rules (Data Integrity & Respect)

- **Zero fake listings**: Never add fabricated companies, roles, salaries, or deadlines.
- **No unauthorized scraping**: Do not add scrapers for Bdjobs, LinkedIn, Indeed, or government portals. Only link directly to official portals or consume permitted keyless public APIs/RSS feeds.
- **Honest compensation**: Only enter numeric `salaryMin` / `salaryMax` values when disclosed in the official circular. Otherwise leave them unset and note `"Negotiable"` or `"Not disclosed"`.
- **Safe URLs only**: Every application and source link must be a valid `https://` URL pointing to the genuine employer or official portal.
- **Bangladesh relevance**: Keep curated roles inside Bangladesh and ensure external feeds remain filtered to Bangladesh-eligible opportunities.

## How to Contribute

1. Fork this repository and create a feature branch:
   ```bash
   git checkout -b feat/your-improvement
   ```
2. Install dependencies and make your changes:
   ```bash
   npm install
   ```
3. Run all verification checks before committing:
   ```bash
   npm run lint
   npm test
   npx eslint firestore.rules
   npm run build
   ```
4. Commit with a clear message and open a Pull Request explaining:
   - What you added or fixed
   - For job circular additions: the official source URL and deadline checked

## Ideas for Contributions

- Add newly published verified Bangladesh private-sector, banking, NGO, or internship circulars
- Improve English / বাংলা (`src/i18n/translations.ts`) copy and translations
- Expand career roadmaps and free learning resources for fresh graduates
- Report broken links, expired deadlines, or accessibility bugs via GitHub Issues

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](./LICENSE).
