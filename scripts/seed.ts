/**
 * Idempotent database seed.
 *
 *   pnpm db:seed               # bootstrap structure + sample content
 *   pnpm db:seed --no-samples  # bootstrap only (settings, pages, sections, navigation, services)
 *
 * Existing documents are never overwritten: items are matched by key/slug and
 * only created when missing, so the script is safe to re-run in production.
 */
import fs from "node:fs";
import path from "node:path";
import mongoose, { Types } from "mongoose";
import { connectDB } from "../src/lib/db/connect";
import {
  GalleryItem,
  HeroSlide,
  HomeSection,
  ManagementMessage,
  Media,
  NavigationItem,
  Page,
  Project,
  ProjectCategory,
  Service,
  SiteSettings,
  Statistic,
} from "../src/lib/db/models";
import { DEFAULT_SETTINGS, SECTION_DEFS } from "../src/lib/content/defaults";
import { SECTION_KEYS, type SectionKey } from "../src/lib/constants";
import { processImage } from "../src/lib/media/process";
import { createMediaFromProcessed, refreshMediaUsage } from "../src/lib/media/service";
import {
  ABOUT,
  CATEGORIES,
  HERO_SLIDES,
  IMAGES,
  L,
  MANAGEMENT,
  NAV,
  PRIVACY,
  SAMPLE_PROJECTS,
  SAMPLE_WORKS,
  SERVICES,
  STATISTICS,
  TERMS,
  WHY_US,
  rich,
  type ImageKey,
} from "./seed-data";

const args = new Set(process.argv.slice(2));
const withSamples = !args.has("--no-samples");
const imageDir = process.env.SEED_IMAGE_DIR || path.resolve(process.cwd(), "seed", "images");

const log = (...a: unknown[]) => console.log("[seed]", ...a);
const emptyCta = () => ({ label: L("", ""), href: "" });

async function seedImages(): Promise<Record<ImageKey, Types.ObjectId>> {
  const ids = {} as Record<ImageKey, Types.ObjectId>;
  for (const [key, img] of Object.entries(IMAGES) as [ImageKey, (typeof IMAGES)[ImageKey]][]) {
    const file = path.join(imageDir, img.file);
    if (!fs.existsSync(file)) {
      log(`image missing, skipped: ${img.file}`);
      continue;
    }
    const buffer = fs.readFileSync(file);
    const processed = await processImage(buffer, img.folder, { maxBytes: 25 * 1024 * 1024 });
    const existing = await Media.findOne({ checksum: processed.checksum }).select("_id");
    if (existing) {
      ids[key] = existing._id;
      continue;
    }
    const doc = await createMediaFromProcessed(processed, {
      originalName: img.file,
      folder: img.folder,
      alt: img.alt,
      originalSize: buffer.length,
    });
    ids[key] = doc._id;
    log(`image ${img.file} → ${doc.variants.length} variants`);
  }
  return ids;
}

async function main() {
  await connectDB();
  log(`connected to ${mongoose.connection.name}; samples: ${withSamples ? "yes" : "no"}`);
  const img = await seedImages();
  const m = (k: ImageKey) => img[k] ?? null;

  /* Settings */
  if (!(await SiteSettings.exists({ key: "site" }))) {
    const { logo: _l, logoAlt: _la, favicon: _f, seo, ...rest } = DEFAULT_SETTINGS;
    await SiteSettings.create({ key: "site", ...rest, seo: { ...seo, image: null } });
    log("settings created");
  }

  /* Pages */
  const pages: Record<string, Record<string, unknown>> = {
    home: { title: L("الرئيسية", "Home"), seo: { title: L("", ""), description: L("", ""), image: null, noIndex: false } },
    about: {
      title: ABOUT.title,
      subtitle: ABOUT.subtitle,
      heroImage: m("heroCranes"),
      intro: ABOUT.intro,
      philosophy: ABOUT.philosophy,
      vision: ABOUT.vision,
      mission: ABOUT.mission,
      values: ABOUT.values,
      image: m("architectPlans"),
    },
    services: {
      title: L("خدماتنا", "Our Services"),
      subtitle: L("خدمات هندسية وإنشائية متكاملة من التصميم إلى التسليم.", "Integrated engineering and construction services from design to handover."),
      heroImage: m("rebarWorkers"),
    },
    projects: {
      title: L("مشاريعنا", "Our Projects"),
      subtitle: L("نماذج من المشاريع التي ننفذها في مختلف القطاعات.", "Examples of the projects we deliver across sectors."),
      heroImage: m("glassTowers"),
    },
    "previous-works": {
      title: L("سابقة الأعمال", "Previous Works"),
      subtitle: L("صور من مواقع العمل ومراحل التنفيذ.", "Photos from our sites and stages of execution."),
      heroImage: m("siteTeam"),
    },
    management: { title: L("كلمة الإدارة", "Management Message"), heroImage: m("heroTowers") },
    contact: {
      title: L("تواصل معنا", "Contact Us"),
      subtitle: L("أخبرنا عن مشروعك وسيتواصل معك فريقنا في أقرب وقت.", "Tell us about your project and our team will be in touch shortly."),
      heroImage: m("architectureModern"),
    },
    privacy: { title: L("سياسة الخصوصية", "Privacy Policy"), body: PRIVACY },
    terms: { title: L("الشروط والأحكام", "Terms & Conditions"), body: TERMS },
  };
  for (const [key, data] of Object.entries(pages)) {
    if (await Page.exists({ key: key as never })) continue;
    await new Page({ key, status: "published", ...data }).save();
    log(`page ${key}`);
  }

  /* Categories */
  const catIds: Record<string, Types.ObjectId> = {};
  for (const [i, c] of CATEGORIES.entries()) {
    const existing = await ProjectCategory.findOne({ slug: c.slug });
    catIds[c.slug] = existing?._id ?? (await ProjectCategory.create({ ...c, order: i, status: "published" }))._id;
  }

  /* Services */
  for (const [i, s] of SERVICES.entries()) {
    if (await Service.exists({ slug: s.slug })) continue;
    await new Service({
      slug: s.slug,
      title: s.title,
      excerpt: s.excerpt,
      body: rich(s.body.ar, s.body.en),
      features: s.features,
      icon: s.icon,
      cover: m(s.image),
      gallery: [],
      featured: s.featured,
      order: i,
      status: "published",
    }).save();
    log(`service ${s.slug}`);
  }

  /* Hero slides */
  if ((await HeroSlide.estimatedDocumentCount()) === 0) {
    for (const [i, s] of HERO_SLIDES.entries()) {
      await new HeroSlide({
        ...s,
        image: m(s.image),
        order: i,
        status: "published",
        primaryCta: { label: L("استكشف خدماتنا", "Explore Our Services"), href: "/services" },
        secondaryCta: { label: L("تواصل معنا", "Contact Us"), href: "/contact" },
      }).save();
    }
    log("hero slides");
  }

  /* Home sections */
  const sectionContent: Partial<Record<SectionKey, Record<string, unknown>>> = {
    about: {
      eyebrow: L("من نحن", "About Us"),
      heading: L("خبرة هندسية *تُبنى على الثقة*", "Engineering expertise *built on trust*"),
      image: m("architectPlans"),
      cta: { label: L("تعرّف علينا", "Discover more"), href: "/about" },
    },
    services: {
      eyebrow: L("خدماتنا", "Our Services"),
      heading: L("حلول إنشائية *متكاملة*", "Integrated *construction solutions*"),
      description: L("من الدراسة والتصميم إلى التنفيذ والتسليم، نقدم خدمات متكاملة بمعايير عالية.", "From study and design to execution and handover, we provide integrated services to high standards."),
      cta: { label: L("جميع الخدمات", "All services"), href: "/services" },
      limit: 6,
    },
    whyUs: {
      eyebrow: L("لماذا نحن", "Why Choose Us"),
      heading: L("معايير *لا نتنازل عنها*", "Standards *we never compromise*"),
      description: L("نلتزم بمجموعة من المبادئ التي توجه عملنا في كل مشروع.", "A set of principles that guides our work on every project."),
      items: WHY_US,
      image: m("siteTeam"),
    },
    stats: { heading: L("إنجازاتنا *بالأرقام*", "Our work *in numbers*") },
    featuredProjects: {
      eyebrow: L("مشاريعنا", "Our Projects"),
      heading: L("مشاريع *مختارة*", "Selected *projects*"),
      description: L("نماذج من أعمالنا في القطاعات السكنية والتجارية والبنية التحتية.", "Examples of our work across residential, commercial and infrastructure sectors."),
      cta: { label: L("جميع المشاريع", "All projects"), href: "/projects" },
      limit: 5,
    },
    previousWorks: {
      eyebrow: L("سابقة الأعمال", "Previous Works"),
      heading: L("من *مواقع العمل*", "From *our sites*"),
      cta: { label: L("معرض الأعمال", "View the gallery"), href: "/previous-works" },
      limit: 8,
    },
    clients: { eyebrow: L("شركاؤنا", "Our Partners"), heading: L("عملاء *نعتز بثقتهم*", "Clients *who trust us*") },
    certificates: { eyebrow: L("الاعتمادات", "Accreditations"), heading: L("الشهادات *والاعتمادات*", "Certificates *& accreditations*") },
    management: {
      eyebrow: L("كلمة الإدارة", "Management Message"),
      cta: { label: L("اقرأ الكلمة كاملة", "Read the full message"), href: "/management" },
    },
    contactCta: {
      eyebrow: L("ابدأ مشروعك", "Start your project"),
      heading: L("هل لديك *مشروع قادم*؟", "Have an *upcoming project*?"),
      description: L(
        "تواصل معنا لمناقشة متطلبات مشروعك والحصول على عرض فني ومالي مدروس.",
        "Talk to us about your project requirements and receive a considered technical and financial proposal.",
      ),
      image: m("glassTowers"),
      cta: { label: L("اطلب عرض سعر", "Request a Quote"), href: "/contact" },
      secondaryCta: { label: L("شاهد مشاريعنا", "See our projects"), href: "/projects" },
    },
  };
  for (const key of SECTION_KEYS) {
    if (await HomeSection.exists({ key })) continue;
    const def = SECTION_DEFS[key];
    await new HomeSection({
      key,
      order: def.defaultOrder,
      visible: def.defaultVisible,
      status: "published",
      theme: def.defaultTheme,
      cta: emptyCta(),
      secondaryCta: emptyCta(),
      ...sectionContent[key],
    }).save();
  }
  log("home sections");

  /* Management message */
  if (!(await ManagementMessage.exists({ key: "main" }))) {
    await new ManagementMessage({
      key: "main",
      heading: MANAGEMENT.heading,
      excerpt: MANAGEMENT.excerpt,
      message: MANAGEMENT.message,
      position: MANAGEMENT.position,
      status: "published",
    }).save();
    log("management message");
  }

  /* Statistics: created as unconfirmed drafts; they stay hidden until verified. */
  if ((await Statistic.estimatedDocumentCount()) === 0) {
    for (const [i, s] of STATISTICS.entries()) {
      await Statistic.create({ ...s, value: 0, prefix: "", order: i, verified: false, status: "draft" });
    }
    log("statistics (unverified drafts)");
  }

  /* Navigation */
  if ((await NavigationItem.estimatedDocumentCount()) === 0) {
    for (const [location, items] of Object.entries(NAV) as ["header" | "footer", (typeof NAV)["header"]][]) {
      for (const [i, item] of items.entries()) {
        await NavigationItem.create({ location, order: i, kind: "kind" in item ? item.kind : "link", label: item.label, href: item.href, visible: true });
      }
    }
    log("navigation");
  }

  /* Sample content (clearly flagged) */
  if (withSamples) {
    for (const [i, p] of SAMPLE_PROJECTS.entries()) {
      if (await Project.exists({ slug: p.slug })) continue;
      await new Project({
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt,
        body: rich(
          [
            "هذا مشروع توضيحي أُضيف لعرض تصميم صفحة المشروع، ويجب استبداله بمشروع حقيقي من لوحة التحكم.",
            "## ما تعرضه هذه الصفحة",
            "وصف المشروع، ونطاق الأعمال، وصور المراحل، وبيانات الموقع والحالة.",
          ],
          [
            "This is a demonstration project added to showcase the project page design. Replace it with a real project from the dashboard.",
            "## What this page presents",
            "The project description, scope of works, stage photos, location and status.",
          ],
        ),
        category: catIds[p.category] ?? null,
        location: L("سوريا", "Syria"),
        projectStatus: p.projectStatus,
        cover: m(p.image),
        gallery: p.gallery.map(m).filter(Boolean),
        featured: p.featured,
        order: i,
        status: "published",
        isSample: true,
      }).save();
      log(`sample project ${p.slug}`);
    }
    if ((await GalleryItem.estimatedDocumentCount()) === 0) {
      for (const [i, w] of SAMPLE_WORKS.entries()) {
        await new GalleryItem({
          title: w.title,
          image: m(w.image),
          category: catIds[w.category] ?? null,
          location: L("سوريا", "Syria"),
          order: i,
          status: "published",
          isSample: true,
        }).save();
      }
      log("sample previous works");
    }
  }

  const allMedia = await Media.find().select("_id").lean();
  await refreshMediaUsage(allMedia.map((d) => d._id));
  log("media usage refreshed");
  log("done");
}

main()
  .catch((err) => {
    console.error("[seed] failed", err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
