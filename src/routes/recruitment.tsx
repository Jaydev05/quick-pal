import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BriefcaseBusiness, MapPin, UsersRound } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { Section, SectionHeading } from "@/components/home/Section";
import { Button } from "@/components/ui/button";
import { SERVICES } from "@/lib/site";
import { publicPageUrl, recruitmentServiceSchema, serializeJsonLd } from "@/lib/seo";
import heroImage from "@/assets/hero-office.jpg";

export const Route = createFileRoute("/recruitment")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Recruitment Agency in Mangaon & Raigad | Jaydev Associates" },
      {
        name: "description",
        content:
          "Recruitment and staffing support in Mangaon, Raigad and across India when requirements arise. Explore skilled manpower, workforce and sector-specific hiring support.",
      },
      { property: "og:title", content: "Recruitment & Staffing | Jaydev Associates" },
      {
        property: "og:description",
        content:
          "Employer-facing recruitment and staffing support in Mangaon, Raigad and across India for active requirements.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: publicPageUrl("/recruitment") },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: publicPageUrl("/recruitment") }],
    scripts: [
      { type: "application/ld+json", children: serializeJsonLd(recruitmentServiceSchema()) },
    ],
  }),
  component: RecruitmentPage,
});

const recruitmentService = SERVICES.find((service) => service.slug === "recruitment");
const capabilities = recruitmentService?.points ?? [];

const approachSteps = [
  {
    number: "01",
    title: "Understand",
    copy: "We begin by understanding the client's requirements, priorities and operational needs.",
  },
  {
    number: "02",
    title: "Build",
    copy: "We identify the appropriate people, processes and resources required to address the requirement.",
  },
  {
    number: "03",
    title: "Deliver",
    copy: "We focus on professional execution, clear communication and dependable service throughout the engagement.",
  },
] as const;

function RecruitmentPage() {
  return (
    <PublicShell>
      <section className="surface-dark relative isolate overflow-hidden bg-background">
        <img
          src={heroImage}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 size-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-ink opacity-90" aria-hidden="true" />
        <div className="container-x relative py-20 md:py-28">
          <div className="max-w-3xl">
            <p className="eyebrow">Recruitment & staffing</p>
            <h1 className="font-display mt-4 text-4xl font-bold leading-tight text-foreground md:text-6xl">
              Recruitment support in Mangaon, Raigad & across India
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
              Recruitment is the primary business of Jaydev Associates LLP. We support workforce
              requirements in Mangaon and Raigad, and across India when requirements arise.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/contact">Discuss a hiring requirement <ArrowRight /></Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/jobs">Browse current jobs</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <Section>
        <SectionHeading
          eyebrow="Employer recruitment services"
          title="Recruitment, staffing and workforce support"
          description="Support is shaped around each employer's stated roles and workforce requirements."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {capabilities.map((capability, index) => {
            const Icon = index % 2 === 0 ? BriefcaseBusiness : UsersRound;
            return (
              <article key={capability} className="flex items-start gap-4 border-t border-border py-5">
                <Icon className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-foreground">{capability}</h2>
              </article>
            );
          })}
        </div>
      </Section>

      <Section dark>
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="eyebrow">Coverage</p>
            <h2 className="font-display mt-3 text-3xl font-bold text-foreground md:text-4xl">
              Local roots, requirements across India
            </h2>
          </div>
          <div className="space-y-5 text-base leading-8 text-muted-foreground">
            <p className="flex items-start gap-3">
              <MapPin className="mt-1 size-5 shrink-0 text-gold" aria-hidden="true" />
              Jaydev Associates provides recruitment support in Mangaon and Raigad.
            </p>
            <p>
              Pan-India requirements can be supported across states as opportunities arise. The
              role, location and hiring need are confirmed with each enquiry; availability depends
              on the specific requirement.
            </p>
          </div>
        </div>
      </Section>

      <Section>
        <SectionHeading
          eyebrow="Our approach"
          title="Understand. Build. Deliver."
          description="A practical approach for clarifying the requirement, identifying suitable people and resources, and coordinating the work professionally."
        />
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {approachSteps.map((step) => (
            <article key={step.number} className="border-t border-gold/60 pt-5">
              <p className="font-display text-2xl font-bold text-gold">{step.number}</p>
              <h2 className="font-display mt-4 text-xl font-semibold text-foreground">{step.title}</h2>
              <p className="mt-3 leading-7 text-muted-foreground">{step.copy}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section className="bg-muted/50">
        <div className="flex flex-col gap-6 border-y border-border py-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="eyebrow">For employers</p>
            <h2 className="font-display mt-2 text-2xl font-bold text-foreground">
              Have a recruitment or staffing requirement?
            </h2>
          </div>
          <Button asChild size="lg">
            <Link to="/contact">Send an enquiry <ArrowRight /></Link>
          </Button>
        </div>
      </Section>
    </PublicShell>
  );
}