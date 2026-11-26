import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import connectDB from '../config/db.js';
import { CATEGORIES } from '../config/categories.js';
import User from '../models/User.js';
import SellerProfile from '../models/SellerProfile.js';
import Service from '../models/Service.js';
import PlatformSetting from '../models/PlatformSetting.js';

dotenv.config();

const FIRST_NAMES = [
  'Aarav', 'Zara', 'Liam', 'Sofia', 'Kenji', 'Amara', 'Mateo', 'Nadia', 'Elena', 'Tariq',
  'Chloe', 'Hassan', 'Mina', 'Lucas', 'Priya', 'Noah', 'Fatima', 'Ethan', 'Yuki', 'Carlos',
  'Aisha', 'Oliver', 'Hana', 'Daniel', 'Sana', 'Viktor', 'Maya', 'Julian', 'Layla', 'Omar',
  'Isabella', 'Rohan', 'Freya', 'Bilal', 'Camila', 'Arjun', 'Noor', 'Sebastian', 'Klara', 'Imran',
  'Hannah', 'Rafael', 'Dina', 'Samuel', 'Ananya', 'Felix', 'Mariam', 'Gabriel', 'Mei', 'Zaid',
  'Clara', 'Idris', 'Leila', 'Tomas', 'Amina', 'Adrian', 'Riya', 'Henrik', 'Salma', 'Marco',
  'Sora', 'Farhan', 'Eva', 'Nicolai', 'Yasmin', 'Devon', 'Talia', 'Kieran', 'Naila', 'Diego',
  'Beatrice', 'Usman', 'linnea', 'Caleb', 'Zainab', 'Matteo', 'Ines', 'Hamza', 'Audrey', 'Pavel',
  'Nia', 'Gavin', 'Huda', 'Emil', 'Tara', 'Sami', 'Bianca', 'Jonas', 'Khadija', 'Victor',
  'Alina', 'Waleed', 'Celeste', 'Roman', 'Mehak', 'Leon', 'Samira', 'Theo', 'Iqra', 'Andre',
];

const LAST_NAMES = [
  'Sharma', 'Khan', 'OConnor', 'Rossi', 'Tanaka', 'Okafor', 'Silva', 'AlMansoor', 'Petrova', 'Malik',
  'Dubois', 'Qureshi', 'Park', 'Weber', 'Patel', 'Bennett', 'Zahra', 'Brooks', 'Sato', 'Mendoza',
  'Siddiqui', 'Wright', 'Kim', 'Novak', 'Raza', 'Kowalski', 'Lin', 'Morales', 'Farooq', 'Haddad',
  'Conti', 'Mehta', 'Lindqvist', 'Ahmed', 'Vargas', 'Nair', 'Abbas', 'Fischer', 'Horvat', 'Chaudhry',
  'Miller', 'Costa', 'Hassan', 'Clark', 'Iyer', 'Hoffman', 'Darwish', 'Santos', 'Chen', 'Nasser',
  'Moreau', 'Bello', 'Karimi', 'Dvorak', 'Diallo', 'Reyes', 'Kapoor', 'Larsen', 'Bhatti', 'Greco',
  'Watanabe', 'Iqbal', 'Muller', 'Sorensen', 'Tariq', 'Hayes', 'Cohen', 'Murphy', 'Sheikh', 'Castro',
  'Romano', 'Aslam', 'Bergstrom', 'Foster', 'Javed', 'Esposito', 'Alves', 'Butt', 'Laurent', 'Volkov',
  'Mensah', 'Reed', 'Saleh', 'Kralj', 'Verma', 'Khoury', 'Ferrari', 'Bauer', 'Akhtar', 'Popov',
  'Kuznetsova', 'Mirza', 'Fontaine', 'Richter', 'gill', 'Vance', 'Mansouri', 'Keller', 'Saeed', 'Pereira',
];

const COUNTRIES = [
  'Pakistan', 'United States', 'United Kingdom', 'Canada', 'Germany', 'Japan',
  'United Arab Emirates', 'India', 'Brazil', 'Australia', 'France', 'Singapore',
  'Netherlands', 'Spain', 'South Korea', 'Sweden', 'Poland', 'Turkey', 'Malaysia', 'Nigeria',
];

const LANGUAGE_SETS = [
  ['English', 'Urdu'],
  ['English', 'Spanish'],
  ['English', 'German'],
  ['English', 'French'],
  ['English', 'Arabic'],
  ['English', 'Japanese'],
  ['English', 'Hindi'],
  ['English', 'Portuguese'],
  ['English', 'Mandarin'],
  ['English'],
];

const EXPERIENCE_LEVELS = ['Intermediate', 'Expert', 'Top Rated', 'Expert', 'Top Rated'];
const AVAILABILITY = ['Available', 'Available', 'Available', 'Available', 'Busy'];

const CATEGORY_TEMPLATES = {
  'Web Development': {
    title: 'Senior Full-Stack Web Developer',
    skills: ['React', 'Node.js', 'TypeScript', 'MongoDB', 'Next.js'],
    serviceTitle: 'build a high-performance full-stack web application',
    tags: ['react', 'nodejs', 'fullstack', 'web-app'],
  },
  'Mobile App Development': {
    title: 'Cross-Platform Mobile App Engineer',
    skills: ['React Native', 'Flutter', 'iOS', 'Android', 'Firebase'],
    serviceTitle: 'develop a sleek iOS and Android mobile application',
    tags: ['flutter', 'react-native', 'mobile', 'ios'],
  },
  'UI/UX Design': {
    title: 'Product & UI/UX Designer',
    skills: ['Figma', 'Design Systems', 'Prototyping', 'Wireframing', 'UX Research'],
    serviceTitle: 'design a luxury dark-mode UI/UX interface in Figma',
    tags: ['figma', 'ui-ux', 'prototype', 'saas'],
  },
  'Graphic Design': {
    title: 'Brand & Visual Graphic Designer',
    skills: ['Adobe Illustrator', 'Photoshop', 'Brand Kits', 'Social Graphics'],
    serviceTitle: 'create high-impact brand visuals and marketing graphics',
    tags: ['branding', 'illustrator', 'graphics', 'print'],
  },
  'Logo Design': {
    title: 'Minimalist & Luxury Logo Architect',
    skills: ['Logo Design', 'Brand Identity', 'Typography', 'Vector Art'],
    serviceTitle: 'craft a timeless custom logo and brand identity guide',
    tags: ['logo', 'brand-identity', 'vector', 'minimalist'],
  },
  'Video Editing': {
    title: 'Commercial & YouTube Video Editor',
    skills: ['Premiere Pro', 'DaVinci Resolve', 'Color Grading', 'Sound Design'],
    serviceTitle: 'edit cinematic commercial or YouTube videos with color grading',
    tags: ['video-editing', 'premiere', 'youtube', 'color-grading'],
  },
  'Animation': {
    title: '2D/3D Motion Graphics Animator',
    skills: ['After Effects', 'Blender', 'Lottie', '3D Motion'],
    serviceTitle: 'produce custom 3D motion graphics and explainer animations',
    tags: ['animation', 'after-effects', '3d-motion', 'lottie'],
  },
  'Digital Marketing': {
    title: 'Growth & Performance Marketer',
    skills: ['Meta Ads', 'Google Ads', 'Funnel Strategy', 'CRO'],
    serviceTitle: 'launch and optimize high-ROI paid acquisition campaigns',
    tags: ['marketing', 'google-ads', 'meta-ads', 'growth'],
  },
  'SEO': {
    title: 'Technical SEO & Organic Growth Specialist',
    skills: ['Technical SEO', 'Ahrefs', 'Keyword Research', 'Link Building'],
    serviceTitle: 'perform a complete technical SEO audit and ranking roadmap',
    tags: ['seo', 'organic-traffic', 'audit', 'keywords'],
  },
  'Social Media Management': {
    title: 'Social Media Strategist & Manager',
    skills: ['Content Calendars', 'Instagram Growth', 'LinkedIn', 'Analytics'],
    serviceTitle: 'manage and grow your brand across social media channels',
    tags: ['social-media', 'content', 'instagram', 'linkedin'],
  },
  'Content Writing': {
    title: 'Technical & SaaS Content Writer',
    skills: ['SEO Articles', 'Whitepapers', 'Research', 'Editorial'],
    serviceTitle: 'write authoritative, SEO-optimized long-form articles',
    tags: ['content-writing', 'blog', 'saas', 'articles'],
  },
  'Copywriting': {
    title: 'Direct-Response Conversion Copywriter',
    skills: ['Landing Pages', 'Email Sequences', 'Ad Copy', 'Brand Voice'],
    serviceTitle: 'write high-converting website and landing page copy',
    tags: ['copywriting', 'landing-page', 'conversion', 'email'],
  },
  'Translation': {
    title: 'Certified Multilingual Localization Specialist',
    skills: ['Localization', 'Proofreading', 'Subtitling', 'Technical Translation'],
    serviceTitle: 'deliver accurate native-level document and app localization',
    tags: ['translation', 'localization', 'multilingual', 'subtitles'],
  },
  'Virtual Assistance': {
    title: 'Executive Virtual Assistant & Operations Lead',
    skills: ['Calendar Management', 'Notion', 'CRM', 'Research'],
    serviceTitle: 'provide dedicated executive virtual assistance and workflow ops',
    tags: ['virtual-assistant', 'admin', 'notion', 'operations'],
  },
  'Data Entry': {
    title: 'Data Operations & Spreadsheet Specialist',
    skills: ['Excel', 'Google Sheets', 'CRM Cleanup', 'Web Research'],
    serviceTitle: 'deliver accurate data entry, enrichment, and spreadsheet automation',
    tags: ['data-entry', 'excel', 'sheets', 'research'],
  },
  'Data Analysis': {
    title: 'Senior BI & Data Analyst',
    skills: ['Power BI', 'SQL', 'Python', 'Tableau', 'Dashboards'],
    serviceTitle: 'build interactive Power BI and SQL analytics dashboards',
    tags: ['data-analysis', 'power-bi', 'sql', 'dashboards'],
  },
  'AI and Machine Learning': {
    title: 'AI & LLM Solutions Engineer',
    skills: ['Python', 'PyTorch', 'RAG', 'OpenAI/Gemini APIs', 'LangChain'],
    serviceTitle: 'build custom AI agents, RAG pipelines, and ML models',
    tags: ['ai', 'machine-learning', 'llm', 'rag'],
  },
  'Cybersecurity': {
    title: 'Application & Cloud Security Consultant',
    skills: ['Penetration Testing', 'OWASP', 'Cloud Hardening', 'SOC2'],
    serviceTitle: 'conduct a thorough web app penetration test and security report',
    tags: ['cybersecurity', 'pentest', 'owasp', 'security'],
  },
  'Business Consulting': {
    title: 'Startup Strategy & Pitch Consultant',
    skills: ['Business Plans', 'Pitch Decks', 'Market Sizing', 'GTM'],
    serviceTitle: 'create an investor-ready pitch deck and go-to-market plan',
    tags: ['consulting', 'pitch-deck', 'strategy', 'startup'],
  },
  'Accounting': {
    title: 'Chartered Accountant & Financial Modeler',
    skills: ['QuickBooks', 'Xero', 'Financial Modeling', 'Bookkeeping'],
    serviceTitle: 'manage monthly bookkeeping and 3-statement financial models',
    tags: ['accounting', 'bookkeeping', 'financial-model', 'xero'],
  },
  'Architecture': {
    title: 'Architectural Designer & 3D Visualizer',
    skills: ['AutoCAD', 'Revit', 'Lumion', '3D Rendering'],
    serviceTitle: 'design detailed CAD floor plans and 3D exterior renders',
    tags: ['architecture', 'autocad', '3d-render', 'floorplan'],
  },
  'Interior Design': {
    title: 'Luxury Interior Space Designer',
    skills: ['SketchUp', 'V-Ray', '3ds Max', 'Moodboards'],
    serviceTitle: 'create photorealistic 3D interior design concepts',
    tags: ['interior-design', '3d', 'sketchup', 'spaces'],
  },
  'Engineering': {
    title: 'Mechanical & CAD Product Engineer',
    skills: ['SolidWorks', 'CAD', '3D Printing', 'PCB Design'],
    serviceTitle: 'engineer precision 3D CAD models ready for manufacturing',
    tags: ['engineering', 'solidworks', 'cad', 'prototyping'],
  },
  'Education and Tutoring': {
    title: 'STEM & Software Engineering Mentor',
    skills: ['1-on-1 Coaching', 'Algorithms', 'Mathematics', 'Exam Prep'],
    serviceTitle: 'provide personalized 1-on-1 coding and STEM mentoring',
    tags: ['tutoring', 'mentoring', 'coding', 'education'],
  },
  'Photography': {
    title: 'Commercial Product & Portrait Retoucher',
    skills: ['Lightroom', 'Photoshop', 'Product Editing', 'Color Correction'],
    serviceTitle: 'retouch commercial product and editorial photography',
    tags: ['photography', 'retouching', 'lightroom', 'ecommerce'],
  },
  'Music and Audio': {
    title: 'Audio Mixing & Mastering Engineer',
    skills: ['Logic Pro', 'Pro Tools', 'Mastering', 'Podcast Editing'],
    serviceTitle: 'mix, master, and polish your music or podcast audio',
    tags: ['audio', 'mastering', 'mixing', 'podcast'],
  },
  'Voice Over': {
    title: 'Studio Voice Over Artist',
    skills: ['Commercial VO', 'Narration', 'Audiobooks', 'Clean Mastering'],
    serviceTitle: 'record broadcast-quality voice overs in a treated studio',
    tags: ['voice-over', 'narration', 'studio', 'commercial'],
  },
  'E-commerce Services': {
    title: 'Shopify & E-Commerce Conversion Architect',
    skills: ['Shopify', 'Liquid', 'WooCommerce', 'CRO'],
    serviceTitle: 'build and optimize a high-converting Shopify store',
    tags: ['shopify', 'ecommerce', 'woocommerce', 'store'],
  },
  'WordPress Development': {
    title: 'Custom WordPress & Speed Engineer',
    skills: ['WordPress', 'Elementor', 'WooCommerce', 'Core Web Vitals'],
    serviceTitle: 'build a fast, custom WordPress site with 95+ speed score',
    tags: ['wordpress', 'elementor', 'seo-speed', 'cms'],
  },
  'Cloud and DevOps': {
    title: 'AWS & Kubernetes DevOps Architect',
    skills: ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD'],
    serviceTitle: 'architect automated CI/CD pipelines and scalable cloud infra',
    tags: ['devops', 'aws', 'docker', 'kubernetes'],
  },
};

const capitalizeFirst = (str) => str.charAt(0).toUpperCase() + str.slice(1);

export const seedDatabase = async () => {
  await connectDB();
  console.log('Starting Skill Connect database seed...');

  // 1. Platform Settings
  await PlatformSetting.findOneAndUpdate(
    { key: 'global' },
    {
      $setOnInsert: {
        key: 'global',
        commissionPercent: Number(process.env.PLATFORM_COMMISSION_PERCENT) || 10,
        siteName: 'Skill Connect',
        tagline: 'Connect Skills. Create Opportunities.',
        enabledPaymentProviders: {
          stripe: Boolean(process.env.STRIPE_SECRET_KEY),
          paypal: Boolean(process.env.PAYPAL_CLIENT_ID),
          pakistanLocal: true,
          manual: true,
        },
      },
    },
    { upsert: true, new: true }
  );

  // 2. Admin / Owner account (M Asif Hussain)
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@skillconnect.example';
  const adminPass = process.env.ADMIN_PASSWORD || 'Admin@SkillConnect2026!';
  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      fullName: 'M Asif Hussain',
      username: 'masifhussain',
      email: adminEmail,
      password: adminPass,
      country: 'Pakistan',
      role: 'admin',
      isEmailVerified: true,
      bio: 'I am the founder and developer of Skill Connect, passionate about technology, innovation and building digital solutions that connect people with skilled professionals.',
    });
    console.log(`Created admin user (${adminEmail})`);
  }

  // 3. Seed exactly 100 sample seller profiles + 100 services (idempotent)
  const samplePasswordHash = await bcrypt.hash('SampleSeller@2026!', 10);
  let createdSellers = 0;
  let createdServices = 0;

  for (let i = 0; i < 100; i++) {
    const num = String(i + 1).padStart(3, '0');
    const sellerId = `SC-${num}`;
    const firstName = capitalizeFirst(FIRST_NAMES[i % FIRST_NAMES.length]);
    const lastName = capitalizeFirst(LAST_NAMES[i % LAST_NAMES.length]);
    const fullName = `${firstName} ${lastName}`;
    const username = `${firstName.toLowerCase()}_${lastName.toLowerCase()}_${num}`;
    const email = `${username}@sample.skillconnect.example`;

    const categoryObj = CATEGORIES[i % CATEGORIES.length];
    const categoryName = categoryObj.name;
    const template = CATEGORY_TEMPLATES[categoryName];

    const country = COUNTRIES[i % COUNTRIES.length];
    const languages = LANGUAGE_SETS[i % LANGUAGE_SETS.length];
    const experienceLevel = EXPERIENCE_LEVELS[i % EXPERIENCE_LEVELS.length];
    const availabilityStatus = AVAILABILITY[i % AVAILABILITY.length];
    const hourlyRate = 20 + ((i * 7) % 130);
    const rating = Number((4.6 + ((i % 5) * 0.08)).toFixed(2));
    const reviewCount = 12 + ((i * 9) % 180);
    const completedProjects = 18 + ((i * 11) % 240);
    const isVerified = i % 4 !== 3; // 75% verified

    // Check existing seller profile to avoid duplicates
    let sellerProfile = await SellerProfile.findOne({ sellerId });
    let user = await User.findOne({ username });

    if (!user) {
      user = await User.collection.insertOne({
        fullName,
        username,
        email,
        password: samplePasswordHash,
        country,
        profileImage: '',
        role: 'seller',
        bio: `Sample marketplace profile: ${template.title} based in ${country}.`,
        isEmailVerified: true,
        favorites: [],
        isOnline: i % 3 === 0,
        lastSeen: new Date(),
        isSuspended: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      user = await User.findById(user.insertedId);
    }

    if (!sellerProfile) {
      sellerProfile = await SellerProfile.create({
        user: user._id,
        sellerId,
        fullName,
        username,
        avatar: '',
        professionalTitle: template.title,
        skillCategory: categoryName,
        skills: template.skills,
        bio: `[Sample Marketplace Profile] ${fullName} is a ${experienceLevel.toLowerCase()} ${template.title} from ${country} specializing in ${template.skills.slice(0, 3).join(', ')}.`,
        country,
        languages,
        experienceLevel,
        hourlyRate,
        rating: Math.min(5, rating),
        reviewCount,
        completedProjects,
        portfolioItems: [
          {
            title: `${categoryName} Showcase Project`,
            description: `Enterprise-grade ${categoryName.toLowerCase()} deliverable created as sample portfolio work.`,
            imageUrl: '',
            projectUrl: '',
          },
          {
            title: `Global Client Case Study`,
            description: `Delivered on schedule with measurable client outcomes.`,
            imageUrl: '',
            projectUrl: '',
          },
        ],
        availabilityStatus,
        isVerified,
        isSampleData: true,
        totalEarnings: completedProjects * hourlyRate * 2,
      });
      createdSellers++;
    }

    const slug = `${username}-${categoryObj.slug}`;
    const existingService = await Service.findOne({ slug });
    if (!existingService) {
      const basicPrice = Math.max(25, Math.round(hourlyRate * 1.5));
      const standardPrice = Math.round(basicPrice * 2.2);
      const premiumPrice = Math.round(basicPrice * 4);

      await Service.create({
        seller: user._id,
        sellerProfile: sellerProfile._id,
        title: `I will ${template.serviceTitle}`,
        slug,
        description: `[Sample Marketplace Listing] Work with ${fullName}, a ${experienceLevel} ${template.title} based in ${country}. Every project includes clean communication, milestone updates, and production-ready deliverables tailored to your goals.`,
        category: categoryName,
        images: [],
        startingPrice: basicPrice,
        deliveryTime: 3 + (i % 4),
        revisionPolicy: 'Revisions included per package tier until you are satisfied.',
        packages: {
          basic: {
            name: 'Basic',
            description: `Essential ${categoryName} starter package.`,
            price: basicPrice,
            deliveryTime: 3 + (i % 4),
            revisions: 2,
            features: [template.skills[0], 'Source files included', 'Standard support'],
          },
          standard: {
            name: 'Standard',
            description: `Complete ${categoryName} solution for growing teams.`,
            price: standardPrice,
            deliveryTime: 5 + (i % 5),
            revisions: 4,
            features: [
              template.skills[0],
              template.skills[1] || 'Custom optimization',
              'Priority delivery',
              'Documentation',
            ],
          },
          premium: {
            name: 'Premium',
            description: `Full-scale enterprise ${categoryName} engagement.`,
            price: premiumPrice,
            deliveryTime: 7 + (i % 7),
            revisions: 8,
            features: [
              ...template.skills.slice(0, 3),
              'Dedicated consultation',
              'Post-delivery support',
            ],
          },
        },
        requirements: [
          'Brief overview of your project goals',
          'Any reference links, brand colors, or technical docs',
        ],
        tags: template.tags,
        rating: Math.min(5, rating),
        reviewCount,
        orderCount: completedProjects,
        isActive: true,
        isSampleData: true,
      });
      createdServices++;
    }
  }

  console.log(
    `Seed complete: ${createdSellers} new sample sellers, ${createdServices} new sample services.`
  );
};

// Allow running directly via `npm run seed`
const isDirectRun = process.argv[1]?.endsWith('seed.js');
if (isDirectRun) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
