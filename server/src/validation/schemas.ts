import { z } from "zod";

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_DATA_PDF_RE = /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/i;

export function isSafeHttpOrRelativeUrl(value: string, allowEmpty = true): boolean {
  const trimmed = value.trim();
  if (!trimmed) return allowEmpty;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (trimmed.startsWith("#")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isSafeMediaUrl(value: string, allowPdf = false): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (SAFE_DATA_IMAGE_RE.test(trimmed)) return true;
  if (allowPdf && SAFE_DATA_PDF_RE.test(trimmed)) return true;
  return isSafeHttpOrRelativeUrl(trimmed, true);
}

const safeLinkSchema = z
  .string()
  .max(2048)
  .refine((v) => isSafeHttpOrRelativeUrl(v, true), {
    message: "URL must use http://, https://, or a relative path.",
  });

const safeMediaUrlSchema = z
  .string()
  .max(1_500_000)
  .refine((v) => isSafeMediaUrl(v, true), {
    message: "Media URL must be http(s), relative, or a valid image/PDF data URI.",
  });

const safeImageUrlSchema = z
  .string()
  .max(1_000_000)
  .refine((v) => isSafeMediaUrl(v, false), {
    message: "Image URL must be http(s), relative, or a valid image data URI.",
  });

const safeEmailOrEmptySchema = z
  .string()
  .max(254)
  .refine((v) => !v.trim() || z.string().email().safeParse(v.trim()).success, {
    message: "Invalid email address.",
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email address is required.").max(254),
  password: z.string().min(1, "Password is required.").max(256),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required.").max(256),
  newPassword: z
    .string()
    .min(10, "New password must be at least 10 characters long.")
    .max(256),
});

export const contactMessageSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(254),
  subject: z.string().trim().max(180).optional().default(""),
  message: z
    .string()
    .trim()
    .min(5, "Message must be at least 5 characters.")
    .max(4000, "Message must be 4000 characters or fewer."),
  // Honeypot spam trap — hidden from real users
  website: z.string().max(200).optional().default(""),
});

export const sectionVisibilitySchema = z.object({
  about: z.boolean(),
  skills: z.boolean(),
  projects: z.boolean(),
  certifications: z.boolean(),
  experience: z.boolean(),
  education: z.boolean(),
  achievements: z.boolean(),
  resume: z.boolean(),
  contact: z.boolean(),
});

export const heroSchema = z.object({
  name: z.string().max(100),
  lastName: z.string().max(100),
  description: z.string().max(1000),
  github: safeLinkSchema,
  linkedin: safeLinkSchema,
  email: safeEmailOrEmptySchema,
  phone: z.string().max(40),
  avatarUrl: safeImageUrlSchema.optional(),
});

const aboutHighlightSchema = z.object({
  iconType: z.enum(["education", "focus", "lookingFor"]),
  title: z.string().max(150),
  desc: z.string().max(1000),
});

export const aboutSchema = z.object({
  bio: z.string().max(4000),
  highlights: z.array(aboutHighlightSchema).max(20),
  objective: z.string().max(2000).optional(),
  journey: z.string().max(4000).optional(),
  interests: z.array(z.string().max(100)).max(50).optional(),
  goals: z.string().max(2000).optional(),
  whatIEnjoyBuilding: z.string().max(2000).optional(),
  learningTimeline: z
    .array(
      z.object({
        date: z.string().max(60),
        title: z.string().max(150),
        desc: z.string().max(1000),
      })
    )
    .max(50)
    .optional(),
});

const skillItemSchema = z.object({
  name: z.string().max(100),
  level: z.enum(["Beginner", "Intermediate", "Advanced", "Expert"]),
  percentage: z.number().min(0).max(100),
  description: z.string().max(1000),
  usedInProjects: z.array(z.string().max(150)).max(50),
});

export const skillCategorySchema = z.object({
  title: z.string().max(120),
  skills: z.array(z.string().max(100)).max(100),
  skillItems: z.array(skillItemSchema).max(100).optional(),
});

export const skillsListSchema = z.array(skillCategorySchema).max(30);

export const projectSchema = z.object({
  id: z.string().min(1).max(150).regex(/^[a-zA-Z0-9_-]+$/, "Invalid project ID format."),
  title: z.string().min(1).max(200),
  subtitle: z.string().max(200),
  tech: z.array(z.string().max(80)).max(50),
  desc: z.string().max(4000),
  features: z.array(z.string().max(500)).max(50),
  link: safeLinkSchema,
  image: safeImageUrlSchema.optional(),
  status: z.enum(["Completed", "In Progress", "Planned"]).optional(),
  duration: z.string().max(100).optional(),
  role: z.string().max(150).optional(),
  featured: z.boolean().optional(),
  problemStatement: z.string().max(4000).optional(),
  businessGoal: z.string().max(4000).optional(),
  architectureDiagram: z.string().max(10000).optional(),
  folderStructure: z.string().max(10000).optional(),
  authenticationFlow: z.string().max(4000).optional(),
  securityFeatures: z.array(z.string().max(500)).max(50).optional(),
  performanceOptimizations: z.array(z.string().max(500)).max(50).optional(),
  challengesFaced: z.array(z.string().max(1000)).max(50).optional(),
  solutionsImplemented: z.array(z.string().max(1000)).max(50).optional(),
  lessonsLearned: z.array(z.string().max(1000)).max(50).optional(),
  timeline: z.string().max(1000).optional(),
  teamSize: z.string().max(100).optional(),
  keyAchievements: z.array(z.string().max(500)).max(50).optional(),
  testingStrategy: z.string().max(4000).optional(),
  seoOptimization: z.string().max(4000).optional(),
  futureEnhancements: z.array(z.string().max(500)).max(50).optional(),
  databaseSchema: z.string().max(10000).optional(),
  apiFlow: z.string().max(10000).optional(),
});

// Relaxed ID rule for legacy imported records during full-document PUT
const legacyProjectSchema = projectSchema.extend({
  id: z.string().max(150),
});

export const certificationSchema = z.object({
  id: z.string().max(150),
  name: z.string().min(1).max(250),
  org: z.string().max(200),
  image: safeImageUrlSchema.optional(),
  issueDate: z.string().max(80).optional(),
  credentialId: z.string().max(150).optional(),
  skillsLearned: z.array(z.string().max(100)).max(50).optional(),
  verifyUrl: safeMediaUrlSchema.optional(),
  downloadUrl: safeMediaUrlSchema.optional(),
  category: z.string().max(100).optional(),
});

export const certificationsListSchema = z.array(certificationSchema).max(100);

export const experienceSchema = z.object({
  id: z.string().max(150),
  companyLogo: safeImageUrlSchema.optional(),
  companyName: z.string().max(200),
  role: z.string().max(200),
  duration: z.string().max(100),
  location: z.string().max(200),
  responsibilities: z.array(z.string().max(1000)).max(50),
  technologiesUsed: z.array(z.string().max(80)).max(50),
  achievements: z.array(z.string().max(1000)).max(50),
  projectsWorkedOn: z.array(z.string().max(200)).max(50),
  skillsGained: z.array(z.string().max(100)).max(50),
});

export const experienceListSchema = z.array(experienceSchema).max(50);

export const educationSchema = z.object({
  id: z.string().max(150),
  college: z.string().max(250),
  degree: z.string().max(200),
  department: z.string().max(200),
  duration: z.string().max(100),
  cgpa: z.string().max(40),
  relevantCoursework: z.array(z.string().max(150)).max(50),
  projects: z.array(z.string().max(200)).max(50),
  achievements: z.array(z.string().max(500)).max(50),
  activities: z.array(z.string().max(200)).max(50),
  certificates: z.array(z.string().max(200)).max(50),
});

export const educationListSchema = z.array(educationSchema).max(30);

export const achievementSchema = z.object({
  id: z.string().max(150),
  category: z.enum([
    "Award",
    "Hackathon",
    "Contest",
    "Contribution",
    "Volunteer",
    "Leadership",
  ]),
  title: z.string().max(250),
  organization: z.string().max(200),
  date: z.string().max(80),
  description: z.string().max(2000),
  badge: z.string().max(100).optional(),
  link: safeLinkSchema.optional(),
});

export const achievementsListSchema = z.array(achievementSchema).max(100);

export const resumeSchema = z.object({
  resumeUrl: safeMediaUrlSchema,
  atsContent: z.string().max(30000),
});

export const contactExtraSchema = z.object({
  availability: z.string().max(300),
  responseTime: z.string().max(200),
  location: z.string().max(200),
});

export const portfolioDataSchema = z.object({
  hero: heroSchema,
  about: aboutSchema,
  skills: skillsListSchema,
  projects: z.array(legacyProjectSchema).max(100),
  certifications: certificationsListSchema,
  experience: experienceListSchema,
  education: educationListSchema,
  achievements: achievementsListSchema,
  resume: resumeSchema,
  contactExtra: contactExtraSchema,
  sectionVisibility: sectionVisibilitySchema.optional(),
});

export type ValidatedPortfolioData = z.infer<typeof portfolioDataSchema>;
export type ValidatedContactMessage = z.infer<typeof contactMessageSchema>;
