export type EmployerSector =
  | 'NGO & UN'
  | 'Banking & Finance'
  | 'Telecom & Fintech'
  | 'Software & Tech'
  | 'Pharma & FMCG';

export interface VerifiedEmployerPortal {
  id: string;
  name: string;
  sector: EmployerSector;
  headquarters: string;
  url: string;
  focus: string;
  freshGradFriendly: boolean;
}

/**
 * Curated official career portal links for major employers operating in Bangladesh.
 * Direct links only — JobBridge BD never scrapes third-party or corporate career sites.
 */
export const VERIFIED_BD_EMPLOYER_PORTALS: VerifiedEmployerPortal[] = [
  // NGO & UN
  {
    id: 'brac',
    name: 'BRAC',
    sector: 'NGO & UN',
    headquarters: 'Dhaka',
    url: 'https://careers.brac.net',
    focus: 'Development programs, health, education, microfinance, research, and Young Professionals.',
    freshGradFriendly: true,
  },
  {
    id: 'icddrb',
    name: 'icddr,b',
    sector: 'NGO & UN',
    headquarters: 'Dhaka',
    url: 'https://career.icddrb.org',
    focus: 'Public health research, epidemiology, clinical sciences, data, lab, and operations.',
    freshGradFriendly: true,
  },
  {
    id: 'unicef-bd',
    name: 'UNICEF Bangladesh',
    sector: 'NGO & UN',
    headquarters: 'Dhaka',
    url: 'https://jobs.unicef.org/en-us/listing/?location=bangladesh',
    focus: 'Child rights, WASH, education, nutrition, communications, internships, and consultancies.',
    freshGradFriendly: true,
  },
  {
    id: 'undp-bd',
    name: 'UNDP Bangladesh',
    sector: 'NGO & UN',
    headquarters: 'Dhaka',
    url: 'https://www.undp.org/bangladesh/careers',
    focus: 'Climate resilience, governance, digital innovation, project management, and fellowships.',
    freshGradFriendly: true,
  },

  // Banking & Finance
  {
    id: 'brac-bank',
    name: 'BRAC Bank PLC',
    sector: 'Banking & Finance',
    headquarters: 'Dhaka',
    url: 'https://www.bracbank.com/en/career',
    focus: 'Retail, SME, corporate banking, technology, risk, and Management Trainee programs.',
    freshGradFriendly: true,
  },
  {
    id: 'city-bank',
    name: 'The City Bank PLC',
    sector: 'Banking & Finance',
    headquarters: 'Dhaka',
    url: 'https://www.citybankplc.com/city-careers',
    focus: 'Commercial banking, cards, digital financial services, analytics, and MTO tracks.',
    freshGradFriendly: true,
  },
  {
    id: 'dbbl',
    name: 'Dutch-Bangla Bank PLC',
    sector: 'Banking & Finance',
    headquarters: 'Dhaka',
    url: 'https://app.dutchbanglabank.com/Online_Job/',
    focus: 'Branch banking, IT, mobile financial services (Rocket), and Probationary Officer roles.',
    freshGradFriendly: true,
  },
  {
    id: 'prime-bank',
    name: 'Prime Bank PLC',
    sector: 'Banking & Finance',
    headquarters: 'Dhaka',
    url: 'https://www.primebank.com.bd/career',
    focus: 'Corporate & retail banking, Islamic banking, compliance, and graduate trainee openings.',
    freshGradFriendly: true,
  },

  // Telecom & Fintech
  {
    id: 'bkash',
    name: 'bKash',
    sector: 'Telecom & Fintech',
    headquarters: 'Dhaka',
    url: 'https://www.bkash.com/en/about/career',
    focus: 'Fintech engineering, product, commercial growth, risk, and GenNext Leader internships.',
    freshGradFriendly: true,
  },
  {
    id: 'grameenphone',
    name: 'Grameenphone',
    sector: 'Telecom & Fintech',
    headquarters: 'Dhaka',
    url: 'https://career.grameenphone.com',
    focus: 'Telecom engineering, digital products, data science, marketing, and Platform She / GP Accelerator.',
    freshGradFriendly: true,
  },
  {
    id: 'robi',
    name: 'Robi Axiata PLC',
    sector: 'Telecom & Fintech',
    headquarters: 'Dhaka',
    url: 'https://career.robi.com.bd',
    focus: 'Network engineering, IT, enterprise business, analytics, and Young Talent programs.',
    freshGradFriendly: true,
  },

  // Software & Tech
  {
    id: 'brain-station-23',
    name: 'Brain Station 23',
    sector: 'Software & Tech',
    headquarters: 'Dhaka',
    url: 'https://brainstation-23.com',
    focus: 'Software engineering, cloud, QA, mobile, UI/UX, and technical internships.',
    freshGradFriendly: true,
  },
  {
    id: 'therap-bd',
    name: 'Therap (BD) Ltd.',
    sector: 'Software & Tech',
    headquarters: 'Dhaka',
    url: 'https://therapbd.trakstar.com/',
    focus: 'Enterprise Java/web software engineering, SQA, DevOps, and graduate trainee engineers.',
    freshGradFriendly: true,
  },
  {
    id: 'pathao',
    name: 'Pathao',
    sector: 'Software & Tech',
    headquarters: 'Dhaka',
    url: 'https://careers.pathao.com/',
    focus: 'Product, engineering, logistics, marketplace operations, data, and growth roles.',
    freshGradFriendly: true,
  },

  // Pharma & FMCG
  {
    id: 'square-pharma',
    name: 'Square Pharmaceuticals PLC',
    sector: 'Pharma & FMCG',
    headquarters: 'Dhaka',
    url: 'https://career.squarepharma.com.bd/',
    focus: 'Quality assurance, production, R&D, regulatory affairs, engineering, and medical promotion.',
    freshGradFriendly: true,
  },
  {
    id: 'unilever-bd',
    name: 'Unilever Bangladesh',
    sector: 'Pharma & FMCG',
    headquarters: 'Dhaka',
    url: 'https://www.unilever.com.bd/careers/',
    focus: 'Supply chain, brand marketing, customer development, finance, and UFLP / ULIP internships.',
    freshGradFriendly: true,
  },
];

export const EMPLOYER_SECTORS: EmployerSector[] = [
  'NGO & UN',
  'Banking & Finance',
  'Telecom & Fintech',
  'Software & Tech',
  'Pharma & FMCG',
];
