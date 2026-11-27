/**
 * Initial bilingual content written by `pnpm db:seed`.
 *
 * Everything here is editable demonstration content. It deliberately avoids
 * factual claims (years of experience, numbers of projects, client names,
 * certifications). Sample projects and works are flagged `isSample` and are
 * shown with a visible "Sample content" label until replaced.
 */
import { docFromParagraphs } from "../src/lib/richtext/schema";

type LT = { ar: string; en: string };
const L = (ar: string, en: string): LT => ({ ar, en });
const rich = (ar: string[], en: string[]) => ({ ar: docFromParagraphs(ar), en: docFromParagraphs(en) });

/** Seed image files (seed/images/*.jpg) with alt text and target folder. */
export const IMAGES: Record<string, { file: string; folder: "hero" | "projects" | "services" | "general"; alt: LT }> = {
  heroCityDusk: { file: "hero-city-dusk.jpg", folder: "hero", alt: L("أفق مدينة حديثة عند الغروب", "Modern city skyline at dusk") },
  heroTowers: { file: "hero-towers.jpg", folder: "hero", alt: L("أبراج زجاجية شاهقة من منظور سفلي", "Glass towers seen from below") },
  heroCranes: { file: "hero-cranes.jpg", folder: "hero", alt: L("رافعات بناء فوق هيكل مبنى قيد الإنشاء", "Tower cranes above a building under construction") },
  glassTowers: { file: "glass-towers.jpg", folder: "general", alt: L("واجهات زجاجية لمبانٍ إدارية", "Glass facades of office buildings") },
  architectureModern: { file: "architecture-modern.jpg", folder: "projects", alt: L("مبنى معماري حديث بواجهات زجاجية", "Modern building with glass facades") },
  houseResidential: { file: "house-residential.jpg", folder: "projects", alt: L("مدخل منزل سكني حديث", "Entrance of a modern residential house") },
  officeInterior: { file: "office-interior.jpg", folder: "projects", alt: L("مساحة مكتبية داخلية حديثة", "Modern office interior") },
  architectPlans: { file: "architect-plans.jpg", folder: "general", alt: L("مهندس يراجع المخططات المعمارية", "Engineer reviewing architectural drawings") },
  siteRebarSlab: { file: "site-rebar-slab.jpg", folder: "services", alt: L("عمال يجهزون حديد تسليح سقف خرساني", "Workers preparing rebar for a concrete slab") },
  workerSaw: { file: "worker-saw.jpg", folder: "services", alt: L("عامل يستخدم منشاراً كهربائياً في الموقع", "Worker using a power saw on site") },
  renovation: { file: "renovation.jpg", folder: "services", alt: L("أعمال ترميم داخل مبنى", "Renovation works inside a building") },
  rebarWorkers: { file: "rebar-workers.jpg", folder: "services", alt: L("فريق يعمل على حديد التسليح لأعمدة خرسانية", "Team working on rebar for concrete columns") },
  siteTeam: { file: "site-team.jpg", folder: "general", alt: L("فريق هندسي يتفقد موقع إنشاء", "Engineering team inspecting a construction site") },
  apartmentBuilding: { file: "apartment-building.jpg", folder: "projects", alt: L("مبنى سكني حديث متعدد الطوابق", "Modern multi-storey residential building") },
  villaDusk: { file: "villa-dusk.jpg", folder: "projects", alt: L("فيلا معاصرة مضاءة عند المساء", "Contemporary villa lit in the evening") },
  livingInterior: { file: "living-interior.jpg", folder: "projects", alt: L("صالة معيشة بتشطيبات راقية", "Living room with refined finishes") },
  electrician: { file: "electrician.jpg", folder: "services", alt: L("فني كهرباء يعمل على تمديدات", "Electrician working on installations") },
};
export type ImageKey = keyof typeof IMAGES;

export const CATEGORIES = [
  { slug: "residential", name: L("سكني", "Residential"), description: L("فلل ومبانٍ ومجمعات سكنية.", "Villas, buildings and residential complexes.") },
  { slug: "commercial", name: L("تجاري وإداري", "Commercial & offices"), description: L("مقرات إدارية ومنشآت تجارية.", "Offices and commercial facilities.") },
  { slug: "interiors", name: L("تشطيب داخلي", "Interior fit-out"), description: L("تصميم وتنفيذ المساحات الداخلية.", "Interior design and fit-out.") },
  { slug: "infrastructure", name: L("بنية تحتية", "Infrastructure"), description: L("طرق وشبكات وأعمال بنية تحتية.", "Roads, networks and infrastructure works.") },
];

export const SERVICES: {
  slug: string;
  icon: string;
  image: ImageKey;
  featured: boolean;
  title: LT;
  excerpt: LT;
  body: { ar: string[]; en: string[] };
  features: LT[];
}[] = [
  {
    slug: "general-contracting",
    icon: "building-2",
    image: "siteTeam",
    featured: true,
    title: L("المقاولات العامة", "General Contracting"),
    excerpt: L(
      "إدارة وتنفيذ المشاريع الإنشائية بشكل متكامل، من استلام الموقع حتى التسليم النهائي.",
      "End-to-end management and execution of construction projects, from site handover to final delivery.",
    ),
    body: {
      ar: [
        "نتولى تنفيذ المشاريع الإنشائية بصفتنا مقاولاً رئيسياً، فننسق بين التصميم والتوريد والتنفيذ والإشراف ضمن خطة زمنية واضحة وميزانية منضبطة.",
        "## نهجنا في التنفيذ",
        "نبدأ بدراسة الموقع والمخططات، ثم نعد برنامجاً زمنياً تفصيلياً، ونراقب الجودة في كل مرحلة عبر فريق هندسي متخصص.",
      ],
      en: [
        "We deliver construction projects as a main contractor, coordinating design, procurement, execution and supervision within a clear schedule and a controlled budget.",
        "## Our delivery approach",
        "We start by studying the site and drawings, prepare a detailed programme and monitor quality at every stage through a dedicated engineering team.",
      ],
    },
    features: [L("إدارة متكاملة للمشروع", "Integrated project management"), L("برامج زمنية واضحة", "Clear schedules"), L("ضبط الجودة والتكاليف", "Quality and cost control"), L("تقارير دورية للعميل", "Regular client reporting")],
  },
  {
    slug: "construction-works",
    icon: "hard-hat",
    image: "rebarWorkers",
    featured: true,
    title: L("الأعمال الإنشائية", "Construction Works"),
    excerpt: L("تنفيذ الهياكل الإنشائية للمباني السكنية والتجارية وفق المخططات والمواصفات المعتمدة.", "Structural works for residential and commercial buildings according to approved drawings and specifications."),
    body: {
      ar: ["ننفذ الأعمال الإنشائية بدءاً من الحفر والأساسات وصولاً إلى الهيكل الكامل للمبنى، مع الالتزام بالمواصفات الهندسية ومعايير السلامة في الموقع."],
      en: ["We carry out structural works from excavation and foundations to the complete building frame, following engineering specifications and on-site safety standards."],
    },
    features: [L("الحفر والأساسات", "Excavation and foundations"), L("الهياكل الخرسانية", "Concrete structures"), L("أعمال البلوك والجدران", "Blockwork and walls"), L("إشراف هندسي مستمر", "Continuous engineering supervision")],
  },
  {
    slug: "concrete-works",
    icon: "brick-wall",
    image: "siteRebarSlab",
    featured: true,
    title: L("أعمال الخرسانة", "Concrete Works"),
    excerpt: L("تجهيز حديد التسليح والقوالب وصب الخرسانة للأعمدة والأسقف والجدران بدقة عالية.", "Rebar, formwork and concrete pouring for columns, slabs and walls with high precision."),
    body: {
      ar: ["نولي أعمال الخرسانة عناية خاصة لأنها أساس متانة المبنى، فنراقب جودة المواد ونسب الخلط ومراحل الصب والمعالجة."],
      en: ["We give concrete works particular care because they underpin the durability of a building, monitoring material quality, mix ratios, pouring and curing."],
    },
    features: [L("حديد التسليح والقوالب", "Rebar and formwork"), L("صب الأسقف والأعمدة", "Slab and column pours"), L("فحص المواد", "Material testing"), L("المعالجة والحماية", "Curing and protection")],
  },
  {
    slug: "architectural-design",
    icon: "drafting-compass",
    image: "architectureModern",
    featured: true,
    title: L("التصميم المعماري", "Architectural Design"),
    excerpt: L("تصاميم معمارية تجمع بين الجمال والوظيفة وتراعي الميزانية واحتياجات المستخدم.", "Architectural designs that balance beauty, function, budget and user needs."),
    body: {
      ar: ["نطور التصاميم المعمارية من الفكرة الأولية إلى المخططات التنفيذية، مع مراعاة الكود الهندسي والاستدامة وسهولة التنفيذ."],
      en: ["We develop architectural designs from initial concept to construction drawings, considering building codes, sustainability and buildability."],
    },
    features: [L("التصميم المبدئي", "Concept design"), L("المخططات التنفيذية", "Construction drawings"), L("التصور ثلاثي الأبعاد", "3D visualisation"), L("التنسيق مع التخصصات", "Multi-discipline coordination")],
  },
  {
    slug: "interior-finishing",
    icon: "paint-roller",
    image: "livingInterior",
    featured: true,
    title: L("التشطيبات الداخلية", "Interior Finishing"),
    excerpt: L("تشطيبات داخلية متقنة تشمل اللياسة والدهانات والأرضيات والأسقف المستعارة.", "Refined interior finishes including plastering, painting, flooring and false ceilings."),
    body: {
      ar: ["نحوّل الهيكل الإنشائي إلى مساحات جاهزة للاستخدام بتشطيبات عالية الجودة واهتمام بأدق التفاصيل."],
      en: ["We turn structural shells into ready-to-use spaces with high-quality finishes and attention to every detail."],
    },
    features: [L("اللياسة والدهانات", "Plastering and painting"), L("الأرضيات والتكسيات", "Flooring and cladding"), L("الأسقف المستعارة", "False ceilings"), L("النجارة والتجهيزات", "Joinery and fittings")],
  },
  {
    slug: "electrical-works",
    icon: "zap",
    image: "electrician",
    featured: true,
    title: L("الأعمال الكهربائية", "Electrical Works"),
    excerpt: L("تمديدات كهربائية آمنة ولوحات توزيع وإنارة وفق المعايير الفنية.", "Safe electrical installations, distribution boards and lighting to technical standards."),
    body: {
      ar: ["ننفذ التمديدات الكهربائية والإنارة وأنظمة التيار الخفيف بما يضمن السلامة وكفاءة الاستهلاك."],
      en: ["We install electrical wiring, lighting and low-current systems with a focus on safety and energy efficiency."],
    },
    features: [L("التمديدات واللوحات", "Wiring and distribution boards"), L("أنظمة الإنارة", "Lighting systems"), L("التيار الخفيف", "Low-current systems"), L("الاختبار والتشغيل", "Testing and commissioning")],
  },
  {
    slug: "mechanical-works",
    icon: "fan",
    image: "workerSaw",
    featured: false,
    title: L("الأعمال الميكانيكية", "Mechanical Works"),
    excerpt: L("أنظمة التكييف والتهوية والتمديدات الصحية وتصريف المياه.", "HVAC, ventilation, plumbing and drainage systems."),
    body: {
      ar: ["نصمم وننفذ الأنظمة الميكانيكية بما يحقق الراحة والكفاءة ويسهل الصيانة المستقبلية."],
      en: ["We design and install mechanical systems for comfort, efficiency and easy future maintenance."],
    },
    features: [L("التكييف والتهوية", "HVAC and ventilation"), L("التمديدات الصحية", "Plumbing"), L("الصرف الصحي", "Drainage"), L("أنظمة المضخات", "Pump systems")],
  },
  {
    slug: "infrastructure",
    icon: "route",
    image: "heroCranes",
    featured: false,
    title: L("البنية التحتية", "Infrastructure"),
    excerpt: L("أعمال الطرق والشبكات والمرافق العامة التي تخدم المشاريع والمجتمعات.", "Roads, networks and utilities that serve projects and communities."),
    body: {
      ar: ["ننفذ أعمال البنية التحتية من تسوية وتمهيد وتمديد شبكات المياه والصرف والكهرباء."],
      en: ["We deliver infrastructure works including grading, paving and water, drainage and power networks."],
    },
    features: [L("الطرق والأرصفة", "Roads and pavements"), L("شبكات المياه والصرف", "Water and drainage networks"), L("شبكات الكهرباء", "Power networks"), L("أعمال التسوية", "Earthworks")],
  },
  {
    slug: "renovation",
    icon: "hammer",
    image: "renovation",
    featured: false,
    title: L("الترميم وإعادة التأهيل", "Renovation & Rehabilitation"),
    excerpt: L("إعادة تأهيل المباني القائمة وتحديثها مع الحفاظ على سلامتها الإنشائية.", "Rehabilitating and upgrading existing buildings while preserving structural integrity."),
    body: {
      ar: ["نقيّم حالة المبنى القائم، ونقترح حلولاً للترميم والتدعيم والتحديث، وننفذها بأقل إزعاج ممكن للمستخدمين."],
      en: ["We assess existing buildings, propose repair, strengthening and upgrade solutions, and carry them out with minimum disruption."],
    },
    features: [L("تقييم الحالة الإنشائية", "Structural assessment"), L("التدعيم والإصلاح", "Strengthening and repair"), L("تحديث التشطيبات", "Finish upgrades"), L("تحديث الأنظمة", "Systems upgrades")],
  },
  {
    slug: "engineering-solutions",
    icon: "ruler",
    image: "architectPlans",
    featured: false,
    title: L("الحلول الهندسية", "Engineering Solutions"),
    excerpt: L("دراسات واستشارات هندسية تدعم اتخاذ القرار في مختلف مراحل المشروع.", "Engineering studies and advice that support decisions at every project stage."),
    body: {
      ar: ["نقدم الدراسات الإنشائية وحساب الكميات وإعداد المواصفات والإشراف الفني لمساعدة العملاء على تنفيذ مشاريعهم بثقة."],
      en: ["We provide structural studies, quantity surveying, specifications and technical supervision to help clients build with confidence."],
    },
    features: [L("الدراسات الإنشائية", "Structural studies"), L("حساب الكميات", "Quantity surveying"), L("إعداد المواصفات", "Specifications"), L("الإشراف الفني", "Technical supervision")],
  },
];

export const SAMPLE_PROJECTS: {
  slug: string;
  category: string;
  image: ImageKey;
  gallery: ImageKey[];
  featured: boolean;
  projectStatus: "planned" | "in_progress" | "completed";
  title: LT;
  excerpt: LT;
}[] = [
  {
    slug: "sample-contemporary-villa",
    category: "residential",
    image: "villaDusk",
    gallery: ["livingInterior", "houseResidential"],
    featured: true,
    projectStatus: "completed",
    title: L("فيلا سكنية معاصرة", "Contemporary Residential Villa"),
    excerpt: L("نموذج لعرض طريقة تقديم مشاريع الفلل السكنية على الموقع.", "A sample showing how residential villa projects are presented."),
  },
  {
    slug: "sample-residential-building",
    category: "residential",
    image: "apartmentBuilding",
    gallery: ["rebarWorkers", "siteRebarSlab"],
    featured: true,
    projectStatus: "in_progress",
    title: L("مبنى سكني متعدد الطوابق", "Multi-storey Residential Building"),
    excerpt: L("نموذج لمشروع سكني قيد التنفيذ مع معرض صور مراحل العمل.", "A sample in-progress residential project with a gallery of work stages."),
  },
  {
    slug: "sample-office-fit-out",
    category: "interiors",
    image: "officeInterior",
    gallery: ["livingInterior"],
    featured: true,
    projectStatus: "completed",
    title: L("تجهيز مقر إداري", "Office Headquarters Fit-out"),
    excerpt: L("نموذج لمشاريع التصميم والتشطيب الداخلي للمكاتب.", "A sample office interior design and fit-out project."),
  },
  {
    slug: "sample-commercial-building",
    category: "commercial",
    image: "architectureModern",
    gallery: ["glassTowers"],
    featured: true,
    projectStatus: "planned",
    title: L("مبنى تجاري حديث", "Modern Commercial Building"),
    excerpt: L("نموذج لمشروع تجاري في مرحلة التخطيط.", "A sample commercial project at the planning stage."),
  },
  {
    slug: "sample-structural-frame",
    category: "residential",
    image: "rebarWorkers",
    gallery: ["siteRebarSlab", "siteTeam"],
    featured: false,
    projectStatus: "in_progress",
    title: L("هيكل خرساني لمبنى سكني", "Concrete Frame for a Residential Building"),
    excerpt: L("نموذج لعرض الأعمال الإنشائية والخرسانية.", "A sample presenting structural and concrete works."),
  },
  {
    slug: "sample-family-house",
    category: "residential",
    image: "houseResidential",
    gallery: ["villaDusk"],
    featured: false,
    projectStatus: "completed",
    title: L("منزل عائلي", "Family House"),
    excerpt: L("نموذج لمشروع منزل عائلي.", "A sample family house project."),
  },
];

export const SAMPLE_WORKS: { image: ImageKey; category: string; title: LT }[] = [
  { image: "siteTeam", category: "infrastructure", title: L("جولة تفقدية في الموقع", "Site inspection walk") },
  { image: "rebarWorkers", category: "residential", title: L("تسليح الأعمدة", "Column reinforcement") },
  { image: "siteRebarSlab", category: "residential", title: L("تجهيز سقف خرساني", "Slab preparation") },
  { image: "livingInterior", category: "interiors", title: L("تشطيبات صالة معيشة", "Living room finishes") },
  { image: "officeInterior", category: "interiors", title: L("مساحة مكتبية", "Office space") },
  { image: "villaDusk", category: "residential", title: L("واجهة فيلا", "Villa facade") },
  { image: "renovation", category: "interiors", title: L("أعمال ترميم داخلية", "Interior renovation") },
  { image: "glassTowers", category: "commercial", title: L("واجهات زجاجية", "Glass facades") },
  { image: "apartmentBuilding", category: "residential", title: L("مبنى سكني", "Residential building") },
  { image: "electrician", category: "commercial", title: L("تمديدات كهربائية", "Electrical installations") },
];

export const HERO_SLIDES: { image: ImageKey; eyebrow: LT; heading: LT; description: LT }[] = [
  {
    image: "heroCityDusk",
    eyebrow: L("مقاولات · هندسة · تصميم معماري", "Contracting · Engineering · Architecture"),
    heading: L("نبني الحاضر... *ونصنع المستقبل*", "Building Today. *Shaping Tomorrow.*"),
    description: L(
      "نقدم حلولاً هندسية وإنشائية متكاملة تجمع بين الجودة والابتكار والدقة في التنفيذ، لنحوّل رؤيتكم إلى واقع.",
      "We deliver integrated engineering and construction solutions that combine quality, innovation and precision, turning your vision into reality.",
    ),
  },
  {
    image: "heroTowers",
    eyebrow: L("جودة في كل تفصيل", "Quality in every detail"),
    heading: L("دقة في التنفيذ... *وجودة تدوم*", "Precise Execution. *Lasting Quality.*"),
    description: L(
      "فريق هندسي يتابع كل مرحلة من مراحل المشروع وفق أعلى معايير الجودة والسلامة.",
      "An engineering team that follows every project stage to high standards of quality and safety.",
    ),
  },
  {
    image: "heroCranes",
    eyebrow: L("من الفكرة إلى التسليم", "From concept to handover"),
    heading: L("شريككم في *كل مرحلة*", "Your Partner at *Every Stage*"),
    description: L(
      "من الدراسة والتصميم إلى التنفيذ والتسليم، نرافقكم بخبرة والتزام.",
      "From study and design to construction and handover, we stand with you with expertise and commitment.",
    ),
  },
];

export const WHY_US = [
  { icon: "badge-check", title: L("الجودة", "Quality"), description: L("مواد معتمدة ورقابة مستمرة على جودة التنفيذ في كل مرحلة.", "Approved materials and continuous quality control at every stage.") },
  { icon: "drafting-compass", title: L("هندسة احترافية", "Professional Engineering"), description: L("فريق هندسي يدرس كل مشروع ويقدم الحلول الأنسب له.", "An engineering team that studies each project and proposes the right solutions.") },
  { icon: "shield-check", title: L("السلامة أولاً", "Safety First"), description: L("إجراءات سلامة صارمة لحماية فرق العمل والموقع والمحيط.", "Strict safety procedures that protect people, the site and its surroundings.") },
  { icon: "trending-up", title: L("إدارة المشاريع", "Project Management"), description: L("تخطيط زمني ومتابعة دقيقة للتكاليف والتقدم.", "Scheduling and close monitoring of cost and progress.") },
  { icon: "handshake", title: L("الالتزام", "Commitment"), description: L("التزام بالمواعيد والاتفاقات وشفافية في التواصل مع العميل.", "Commitment to deadlines and agreements with transparent communication.") },
  { icon: "lightbulb", title: L("الابتكار", "Innovation"), description: L("تبني أساليب وتقنيات حديثة ترفع الكفاءة وتحسن النتائج.", "Modern methods and technologies that raise efficiency and improve results.") },
];

export const ABOUT = {
  title: L("من نحن", "About Us"),
  subtitle: L("شركة مقاولات تعمل في سوريا وتجمع بين الخبرة الهندسية والالتزام بالجودة.", "A contracting company operating in Syria that combines engineering expertise with a commitment to quality."),
  intro: L(
    "نحن شركة مقاولات تقدم حلولاً هندسية وإنشائية متكاملة للمشاريع السكنية والتجارية ومشاريع البنية التحتية.\n\nنعمل بفريق من المهندسين والفنيين المتخصصين، ونحرص على أن يجمع كل مشروع بين الجودة في التنفيذ والدقة في المواعيد والوضوح في التواصل مع عملائنا.",
    "We are a contracting company providing integrated engineering and construction solutions for residential, commercial and infrastructure projects.\n\nWe work with a team of specialised engineers and technicians, making sure every project combines quality workmanship, reliable timelines and clear communication with our clients.",
  ),
  philosophy: L(
    "نؤمن بأن البناء الجيد يبدأ بفهم عميق لاحتياجات العميل، وينتهي بمنشأة آمنة تدوم لسنوات طويلة.",
    "We believe good construction starts with a deep understanding of the client's needs and ends with a safe building that lasts for many years.",
  ),
  vision: L(
    "أن نكون من الشركات الموثوقة في قطاع المقاولات، وأن نسهم في إعادة الإعمار والتنمية بمشاريع ذات جودة عالية.",
    "To be a trusted name in the contracting sector and to contribute to reconstruction and development through high-quality projects.",
  ),
  mission: L(
    "تقديم خدمات إنشائية وهندسية متكاملة تلبي توقعات عملائنا من حيث الجودة والتكلفة والوقت، مع الالتزام بمعايير السلامة.",
    "To deliver integrated construction and engineering services that meet our clients' expectations for quality, cost and time, while upholding safety standards.",
  ),
  values: [
    { icon: "gem", title: L("النزاهة", "Integrity"), description: L("الصدق والشفافية في كل تعاملاتنا.", "Honesty and transparency in every dealing.") },
    { icon: "badge-check", title: L("الإتقان", "Excellence"), description: L("الاهتمام بأدق التفاصيل في التنفيذ.", "Attention to the smallest details of execution.") },
    { icon: "shield-check", title: L("السلامة", "Safety"), description: L("بيئة عمل آمنة لفرقنا وللمجتمع.", "A safe working environment for our teams and the community.") },
    { icon: "users", title: L("العمل بروح الفريق", "Teamwork"), description: L("تعاون وثيق بين جميع التخصصات.", "Close collaboration across all disciplines.") },
    { icon: "leaf", title: L("الاستدامة", "Sustainability"), description: L("حلول تراعي البيئة وكفاءة الموارد.", "Solutions that respect the environment and resource efficiency.") },
  ],
};

export const MANAGEMENT = {
  heading: L("نلتزم بأن يكون كل مشروع *شاهداً على جودتنا*", "We are committed to making every project *a testament to our quality*"),
  excerpt: L(
    "نؤمن بأن ثقة عملائنا هي أساس نجاحنا، ولذلك نحرص على أن نقدم في كل مشروع أعلى مستويات الجودة والالتزام والشفافية.",
    "We believe our clients' trust is the foundation of our success, which is why we strive to deliver the highest levels of quality, commitment and transparency in every project.",
  ),
  message: rich(
    [
      "يسعدنا أن نرحب بكم في موقعنا الإلكتروني.",
      "نؤمن بأن ثقة عملائنا هي أساس نجاحنا، ولذلك نحرص على أن نقدم في كل مشروع أعلى مستويات الجودة والالتزام والشفافية.",
      "نعمل مع فريق من المهندسين والفنيين المؤهلين، ونستثمر في تطوير أساليب العمل وأنظمة الإدارة لتحقيق نتائج تليق بتطلعات عملائنا.",
      "نتطلع إلى أن نكون شركاءكم في بناء مشاريعكم القادمة.",
    ],
    [
      "We are delighted to welcome you to our website.",
      "We believe our clients' trust is the foundation of our success, which is why we strive to deliver the highest levels of quality, commitment and transparency in every project.",
      "We work with a team of qualified engineers and technicians and keep investing in our working methods and management systems to achieve results worthy of our clients' ambitions.",
      "We look forward to being your partner in building your next project.",
    ],
  ),
  position: L("الإدارة العامة", "General Management"),
};

export const PRIVACY = rich(
  [
    "توضح هذه السياسة كيف نتعامل مع البيانات عند استخدامكم لموقعنا.",
    "## البيانات التي نجمعها",
    "عند استخدام نموذج التواصل نحفظ الاسم ورقم الهاتف والبريد الإلكتروني واسم الشركة والخدمة المطلوبة ونص الرسالة، لغرض الرد على طلبكم فقط.",
    "لا نخزن عنوان IP بشكله الأصلي؛ بل نحفظ قيمة مشفرة لا يمكن عكسها لأغراض الحماية من الرسائل المزعجة.",
    "## ملفات تعريف الارتباط",
    "لا يستخدم الموقع العام ملفات تعريف ارتباط للتتبع أو الإعلانات، ولا نستخدم أدوات تحليل من أطراف خارجية.",
    "## مدة الاحتفاظ",
    "نحتفظ برسائل التواصل للمدة اللازمة لمعالجتها، وتُحذف الرسائل المعالجة تلقائياً بعد المدة المحددة في إعدادات الموقع.",
    "## حقوقكم",
    "يمكنكم طلب الاطلاع على بياناتكم أو تصحيحها أو حذفها عبر التواصل معنا على البريد الإلكتروني الرسمي.",
  ],
  [
    "This policy explains how we handle data when you use our website.",
    "## Data we collect",
    "When you use the contact form we store your name, phone number, email address, company name, requested service and message, solely to respond to your request.",
    "We do not store your IP address in its original form; we keep a non-reversible hashed value to protect against spam.",
    "## Cookies",
    "The public website does not use tracking or advertising cookies and does not use third-party analytics tools.",
    "## Retention",
    "Contact messages are kept for as long as needed to handle them; handled messages are deleted automatically after the period set in the website settings.",
    "## Your rights",
    "You may request access to, correction or deletion of your data by contacting us at our official email address.",
  ],
);

export const TERMS = rich(
  [
    "باستخدامكم لهذا الموقع فإنكم توافقون على الشروط التالية.",
    "## المحتوى",
    "المحتوى المنشور على الموقع لأغراض التعريف بالشركة وخدماتها، ولا يُعد عرضاً ملزماً. تُحدد شروط أي مشروع في العقد الموقع بين الطرفين.",
    "## الملكية الفكرية",
    "جميع النصوص والتصاميم والصور الخاصة بالشركة محمية، ولا يجوز نسخها أو استخدامها دون إذن مسبق.",
    "## الروابط الخارجية",
    "قد يحتوي الموقع على روابط لمواقع خارجية لا نتحمل مسؤولية محتواها.",
    "## التعديلات",
    "يحق لنا تعديل هذه الشروط في أي وقت، ويسري التعديل من تاريخ نشره على الموقع.",
  ],
  [
    "By using this website you agree to the following terms.",
    "## Content",
    "The content on this website introduces the company and its services and does not constitute a binding offer. The terms of any project are set out in the contract signed by both parties.",
    "## Intellectual property",
    "All company texts, designs and images are protected and may not be copied or used without prior permission.",
    "## External links",
    "The website may contain links to external sites whose content we are not responsible for.",
    "## Changes",
    "We may amend these terms at any time; changes take effect from the date they are published on the website.",
  ],
);

export const STATISTICS = [
  { label: L("سنوات الخبرة", "Years of experience"), icon: "clock", suffix: "+" },
  { label: L("مشروع منجز", "Completed projects"), icon: "building", suffix: "+" },
  { label: L("عميل", "Clients"), icon: "users", suffix: "+" },
  { label: L("مهندس وفني متخصص", "Engineers & specialists"), icon: "hard-hat", suffix: "+" },
];

export const NAV = {
  header: [
    { href: "/", label: L("الرئيسية", "Home") },
    { href: "/about", label: L("من نحن", "About") },
    { href: "/services", label: L("خدماتنا", "Services"), kind: "services" as const },
    { href: "/projects", label: L("مشاريعنا", "Projects") },
    { href: "/previous-works", label: L("سابقة الأعمال", "Previous Works") },
    { href: "/management", label: L("كلمة الإدارة", "Management") },
    { href: "/contact", label: L("تواصل معنا", "Contact") },
  ],
  footer: [
    { href: "/about", label: L("من نحن", "About Us") },
    { href: "/services", label: L("خدماتنا", "Our Services") },
    { href: "/projects", label: L("مشاريعنا", "Our Projects") },
    { href: "/previous-works", label: L("سابقة الأعمال", "Previous Works") },
    { href: "/management", label: L("كلمة الإدارة", "Management Message") },
    { href: "/contact", label: L("تواصل معنا", "Contact Us") },
  ],
};

export { L, rich };
