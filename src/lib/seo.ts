import type { JobWithCategory } from "@/lib/api";
import { COMPANY } from "@/lib/site";
import { jobIsOpen } from "@/lib/api";
import searchLogo from "@/assets/jaydev-search-logo.png.asset.json";

export const PUBLIC_SITE_ORIGIN = "https://jaydevassociates.com";
export const PUBLIC_BRAND_IMAGE = new URL(searchLogo.url, PUBLIC_SITE_ORIGIN).href;
const ORGANIZATION_ID = `${PUBLIC_SITE_ORIGIN}/#organization`;

export function publicPageUrl(path: string) {
  return new URL(path, `${PUBLIC_SITE_ORIGIN}/`).href;
}

const serviceAreas = [
  { "@type": "Place", name: "Mangaon, Raigad" },
  { "@type": "AdministrativeArea", name: "Maharashtra" },
  { "@type": "Country", name: "India" },
];

export const employmentAgencySchema = {
  "@context": "https://schema.org",
  "@type": ["Organization", "EmploymentAgency"],
  "@id": ORGANIZATION_ID,
  name: COMPANY.name,
  legalName: "Jaydev Associates LLP",
  url: PUBLIC_SITE_ORIGIN,
  logo: PUBLIC_BRAND_IMAGE,
  image: PUBLIC_BRAND_IMAGE,
  telephone: COMPANY.phone,
  email: COMPANY.email,
  sameAs: [COMPANY.instagram, COMPANY.linkedin],
  areaServed: serviceAreas,
};

export function aboutPageSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": publicPageUrl("/about#about"),
    url: publicPageUrl("/about"),
    name: "About Jaydev Associates LLP",
    mainEntity: { "@id": ORGANIZATION_ID },
  };
}

export function recruitmentServiceSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": publicPageUrl("/recruitment#service"),
    url: publicPageUrl("/recruitment"),
    name: "Recruitment and Staffing Services",
    serviceType: "Recruitment and staffing",
    provider: { "@id": ORGANIZATION_ID },
    areaServed: serviceAreas,
  };
}

const employmentTypes: Record<JobWithCategory["employment_type"], string> = {
  full_time: "FULL_TIME",
  part_time: "PART_TIME",
  contract: "CONTRACTOR",
  temporary: "TEMPORARY",
  internship: "INTERN",
};

function isoDate(value: string | null | undefined) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function jobPostingSchema(job: JobWithCategory) {
  const locality = job.city?.trim();
  const region = job.state?.trim();
  const country = job.country?.trim();
  if (!job.is_public || !jobIsOpen(job) || !locality && !region && !country) return null;

  const datePosted = isoDate(job.created_at);
  if (!datePosted) return null;

  const description = [
    job.description,
    job.responsibilities ? `Responsibilities: ${job.responsibilities}` : null,
    job.qualifications ? `Qualifications: ${job.qualifications}` : null,
    job.benefits ? `Benefits: ${job.benefits}` : null,
    job.additional_info,
  ]
    .filter((part): part is string => Boolean(part?.trim()))
    .join("\n\n");

  const validThrough = isoDate(job.deadline);

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description,
    datePosted,
    hiringOrganization: {
      "@type": "EmploymentAgency",
      name: COMPANY.name,
      sameAs: PUBLIC_SITE_ORIGIN,
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        ...(locality ? { addressLocality: locality } : {}),
        ...(region ? { addressRegion: region } : {}),
        ...(country ? { addressCountry: country } : {}),
      },
    },
    employmentType: employmentTypes[job.employment_type],
    ...(validThrough ? { validThrough } : {}),
  };
}

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}