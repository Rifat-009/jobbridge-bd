import { z } from 'zod';

const safeHttpUrl = z
  .string()
  .max(500)
  .refine(
    (val) => {
      if (!val.trim()) return true;
      try {
        const u = new URL(val.trim());
        return u.protocol === 'https:' || u.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Enter a valid http:// or https:// URL' }
  );

export const jobSubmissionSchema = z
  .object({
    companyName: z.string().trim().min(2, 'Company name is required').max(160),
    companyWebsite: safeHttpUrl.optional().default(''),
    title: z.string().trim().min(3, 'Job title must be at least 3 characters').max(180),
    description: z.string().trim().min(20, 'Please provide a clear description (min 20 characters)').max(8000),
    responsibilities: z.string().max(4000).optional().default(''),
    requirements: z.string().max(4000).optional().default(''),
    benefits: z.string().max(2000).optional().default(''),
    categoryId: z.string().min(1, 'Select a category').max(64),
    sector: z.enum(['private', 'government', 'ngo']),
    locationDivision: z.string().min(1, 'Select a division').max(64),
    locationDistrict: z.string().min(1, 'Select a district').max(64),
    salaryMin: z.coerce.number().min(0).max(100000000).optional().default(0),
    salaryMax: z.coerce.number().min(0).max(100000000).optional().default(0),
    salaryPeriod: z.enum(['monthly', 'yearly', 'project', 'hourly']).default('monthly'),
    isPaid: z.enum(['paid', 'unpaid', 'undisclosed']).default('undisclosed'),
    jobType: z.enum([
      'full-time',
      'part-time',
      'internship',
      'contract',
      'temporary',
      'freelance',
      'graduate-trainee',
    ]),
    workMode: z.enum(['onsite', 'hybrid', 'remote']),
    experienceLevel: z.enum([
      'no-experience',
      'internship',
      'entry-level',
      '1-2-years',
      '3-5-years',
      '5-8-years',
      'senior',
      'executive',
    ]),
    educationLevel: z.string().max(64).optional().default("Bachelor's"),
    skillsText: z.string().max(500).optional().default(''),
    applicationUrl: safeHttpUrl.optional().default(''),
    applicationMethod: z.string().max(200).optional().default('Apply via official URL'),
    sourceName: z.string().trim().min(2).max(120).default('JobBridge BD Employer Center'),
    sourceUrl: safeHttpUrl.optional().default(''),
    deadline: z.string().max(20).optional().default(''),
  })
  .refine(
    (data) => data.salaryMax === 0 || data.salaryMax >= data.salaryMin,
    { message: 'Maximum salary must be greater than or equal to minimum salary', path: ['salaryMax'] }
  );

export type JobSubmissionFormData = z.infer<typeof jobSubmissionSchema>;

export const companyProfileSchema = z.object({
  companyName: z.string().trim().min(2, 'Company name is required').max(160),
  website: safeHttpUrl.optional().default(''),
  industry: z.string().trim().min(2, 'Industry is required').max(100),
  description: z.string().max(3000).optional().default(''),
  businessEmail: z.string().trim().email('Enter a valid business email').max(200),
  contactPhone: z.string().max(40).optional().default(''),
  division: z.string().min(2, 'Select a division').max(64),
  district: z.string().min(2, 'Select a district').max(64),
  verificationInfo: z.string().max(1000).optional().default(''),
});

export type CompanyProfileFormData = z.infer<typeof companyProfileSchema>;
