/* Default form values (client-safe). Loaded documents are deep-merged on top. */

export const L = () => ({ ar: "", en: "" });
const cta = () => ({ label: L(), href: "" });
const seo = () => ({ title: L(), description: L(), image: null, noIndex: false });

/* eslint-disable @typescript-eslint/no-explicit-any */
export function mergeDefaults<T>(defaults: T, values: any): T {
  if (values === undefined || values === null) return defaults;
  if (Array.isArray(defaults) || Array.isArray(values)) return (values ?? defaults) as T;
  if (typeof defaults === "object" && defaults !== null && typeof values === "object") {
    const out: any = { ...defaults };
    for (const [k, v] of Object.entries(values)) {
      out[k] = k in (defaults as object) ? mergeDefaults((defaults as any)[k], v) : v;
    }
    return out;
  }
  return values as T;
}

export const DEFAULTS = {
  service: () => ({
    title: L(),
    slug: "",
    excerpt: L(),
    body: { ar: null, en: null },
    cover: null,
    gallery: [] as string[],
    icon: "",
    features: [] as { ar: string; en: string }[],
    order: 0,
    featured: false,
    status: "draft",
    seo: seo(),
  }),
  project: () => ({
    title: L(),
    slug: "",
    excerpt: L(),
    body: { ar: null, en: null },
    category: null,
    location: L(),
    client: { name: L(), public: false },
    startDate: null,
    completionDate: null,
    projectStatus: "completed",
    area: null,
    cover: null,
    gallery: [] as string[],
    featured: false,
    order: 0,
    status: "draft",
    isSample: false,
    seo: seo(),
  }),
  category: () => ({ name: L(), slug: "", description: L(), order: 0, status: "published" }),
  work: () => ({
    title: L(),
    description: L(),
    image: null,
    category: null,
    project: null,
    location: L(),
    year: null,
    order: 0,
    status: "draft",
    isSample: false,
  }),
  statistic: () => ({ label: L(), value: 0, prefix: "", suffix: "+", icon: "", order: 0, verified: false, status: "draft" }),
  client: () => ({ name: L(), logo: null, url: "", order: 0, status: "draft" }),
  certificate: () => ({
    title: L(),
    issuer: L(),
    description: L(),
    image: null,
    issueDate: null,
    expiryDate: null,
    referenceNumber: "",
    order: 0,
    status: "draft",
  }),
  heroSlide: () => ({
    image: null,
    eyebrow: L(),
    heading: L(),
    description: L(),
    primaryCta: cta(),
    secondaryCta: cta(),
    overlayOpacity: null,
    order: 0,
    status: "draft",
  }),
  section: () => ({
    visible: true,
    status: "published",
    theme: "light",
    eyebrow: L(),
    heading: L(),
    description: L(),
    image: null,
    cta: cta(),
    secondaryCta: cta(),
    items: [] as unknown[],
    limit: 6,
  }),
  page: () => ({ status: "published", title: L(), subtitle: L(), heroImage: null, body: { ar: null, en: null }, seo: seo() }),
  about: () => ({
    status: "published",
    title: L(),
    subtitle: L(),
    heroImage: null,
    body: { ar: null, en: null },
    seo: seo(),
    intro: L(),
    philosophy: L(),
    image: null,
    highlight: { value: "", label: L() },
  }),
  visionMission: () => ({ vision: L(), mission: L(), values: [] as unknown[] }),
  management: () => ({
    name: L(),
    position: L(),
    heading: L(),
    excerpt: L(),
    message: { ar: null, en: null },
    portrait: null,
    signature: null,
    status: "draft",
  }),
};
