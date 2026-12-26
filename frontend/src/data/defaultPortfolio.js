export const ACCENT_PRESETS = [
  {
    id: 'molten-orange',
    name: 'Molten Orange',
    accent: '#ff4d24',
    bright: '#ff6b3d',
    deep: '#d93214',
    rgb: '255, 77, 36',
  },
  {
    id: 'crimson-blaze',
    name: 'Crimson Blaze',
    accent: '#ff2e4c',
    bright: '#ff5b73',
    deep: '#c81432',
    rgb: '255, 46, 76',
  },
  {
    id: 'solar-amber',
    name: 'Solar Amber',
    accent: '#f59e0b',
    bright: '#fbbf24',
    deep: '#d97706',
    rgb: '245, 158, 11',
  },
  {
    id: 'electric-cyan',
    name: 'Electric Cyan',
    accent: '#06b6d4',
    bright: '#22d3ee',
    deep: '#0891b2',
    rgb: '6, 182, 212',
  },
];

export const DEFAULT_PORTFOLIO = {
  brand: {
    initials: 'TK',
    name: 'THARUN KUMAR',
    fullName: 'Tharun Kumar Gangavarapu',
    shortName: 'Tharun',
    accentId: 'molten-orange',
  },
  hero: {
    eyebrow: 'JAVA BACKEND & AI ENGINEER · SPRING BOOT · RAG',
    headlineLine1: 'BUILDING RELIABLE',
    headlineLine2: 'BACKEND & AI',
    headlineLine3: 'SYSTEMS.',
    subtitle:
      'B.Tech IT student (VVIT, 2027) & quick learner who started coding in C before B.Tech. Building Java/Spring Boot backends, microservices, React apps, and RAG-powered AI.',
    ctaPrimary: 'VIEW MY WORK',
    ctaSecondary: 'DOWNLOAD RESUME',
    portraitUrl: '/hero-portrait.jpg',
    resumeUrl: '#contact',
    availability: 'Fresher · Open to Java Backend, Full-Stack & SDE Roles',
    badges: [
      { id: 'b1', icon: 'brain', label: 'AI, RAG & Deep Learning', position: 'left' },
      { id: 'b2', icon: 'code', label: 'Java & Spring Boot', position: 'top-right' },
      { id: 'b3', icon: 'braces', label: '500+ CodeChef Solved', position: 'bottom-right' },
    ],
  },
  stats: [
    { id: 's1', icon: 'rocket', value: '8', label: 'SELECTED PROJECTS' },
    { id: 's2', icon: 'code', value: '500+', label: 'CODECHEF PROBLEMS' },
    { id: 's3', icon: 'cpu', value: '88.1%', label: 'MSAF-NET TEST AUROC' },
    { id: 's4', icon: 'award', value: '2027', label: 'B.TECH IT · VVIT' },
  ],
  about: {
    heading: 'JAVA BACKEND ENGINEERING MEETS APPLIED AI',
    bio: 'I am Tharun Kumar Gangavarapu, an Information Technology undergraduate at Vasireddy Venkatadri Institute of Technology (VVIT), Guntur (2023–2027). My core focus is Java backend development with Spring Boot, Spring Cloud microservices, REST APIs, and relational databases (MySQL, PostgreSQL), paired with React.js frontends. Alongside backend engineering, I actively explore Generative AI, RAG architectures, Agentic AI, and multimodal Deep Learning — learning by building practical systems that solve real problems.',
    location: 'Guntur, Andhra Pradesh, India · English & Telugu',
    preferredLocations: 'Hyderabad · Chennai · Vijayawada · India · Remote',
    email: 'tharunkumargangavarapu@gmail.com',
    phone: '+91 7032955480',
    highlights: [
      {
        id: 'h1',
        title: 'Java & Spring Boot Backend',
        description:
          'RESTful APIs, Spring MVC, Hibernate/JPA, JWT authentication, DTO validation, and Spring Cloud microservices (API Gateway, Eureka registry).',
      },
      {
        id: 'h2',
        title: 'AI, RAG & Deep Learning',
        description:
          'Exploring LLMs, RAG, Agentic AI, Spring AI, LangChain, and multimodal PyTorch 3D CNN research for medical imaging.',
      },
      {
        id: 'h3',
        title: 'Ownership & Problem Solving',
        description:
          '500+ CodeChef problems solved, Smart Interviews "Smart Coder" Silver Certified (Global Rank 11940/61368), and SIH college-level team leader.',
      },
    ],
  },
  techStrip: ['React', 'Java', 'Spring Boot', 'MySQL', 'Python', 'Tailwind', 'Docker'],
  projects: [
    {
      id: 'p-bv',
      title: 'BalanceVault — Financial Ledger & Transaction Engine',
      category: 'Backend',
      status: 'Featured · Fintech Engine',
      year: '2026',
      featured: true,
      summary:
        'Double-entry financial ledger with SHA-256 idempotency, PostgreSQL concurrency locking, deterministic lock ordering, JWT/RBAC, and Redis sliding-window rate limiting.',
      description:
        'A financial transaction management system designed around double-entry accounting principles, deposits/withdrawals/account transfers, idempotent processing using SHA-256 request fingerprints and DB uniqueness constraints, concurrency-safe PostgreSQL locking, deadlock prevention via deterministic lock ordering, account freezing/suspension, audit logging, and append-only ledger protections. The repository README reports 46 passing automated tests (PostgreSQL integration & concurrency scenarios — repository-reported, not independently re-run here).',
      tech: ['Java', 'Spring Boot', 'Spring Security', 'JWT', 'PostgreSQL', 'Redis', 'Flyway', 'Docker'],
      metrics: '46 repo-reported tests · Idempotent double-entry ledger',
      liveUrl: 'https://github.com/GTK18062005/Ledger',
      repoUrl: 'https://github.com/GTK18062005/Ledger',
    },
    {
      id: 'p-vvit',
      title: 'VVIT Placement Management Portal',
      category: 'Full Stack',
      status: 'Featured · Full Stack',
      year: '2025–2026',
      featured: true,
      summary:
        'Centralized campus recruitment platform connecting students, alumni, admins, and recruiters with OCR document verification and resume skill matching.',
      description:
        'Built with Java 21, Spring Boot 3.2.5, Spring Security, React 19, Vite, Tailwind CSS, MySQL 8, JWT, Docker, and Nginx. Features student/alumni registration, resume uploads, job tracking, applicant statistics, admin moderation, OCR-assisted alumni document verification (OpenCV, Tess4J, PDFBox), resume skill extraction & job eligibility scoring, and report exports (Apache POI, OpenPDF).',
      tech: ['Java 21', 'Spring Boot 3.2', 'React 19', 'MySQL 8', 'JWT', 'Tess4J OCR', 'Docker'],
      metrics: 'OCR verification · Resume skill extraction',
      liveUrl: 'https://github.com/GTK18062005/Alumni-Placement-Management-System',
      repoUrl: 'https://github.com/GTK18062005/Alumni-Placement-Management-System',
    },
    {
      id: 'p1',
      title: 'PTMS — Parents Teacher Management System',
      category: 'Microservices',
      status: 'Featured · Hybrid AI Planned',
      year: '2025–2026',
      featured: true,
      summary:
        'Microservices school platform with API Gateway, Netflix Eureka service discovery, OpenFeign inter-service communication, and separate MySQL modules.',
      description:
        'Designed with Spring Boot 3.1.5, Spring Cloud, Netflix Eureka, OpenFeign, and MySQL plus a React frontend (ptmsfrontend). Covers authentication & user services, student/teacher/parent modules, academic & subject management, daily attendance, examination marks, teacher remarks, and performance reporting. Planned future extension: RAG-based educational Q&A and AI quiz generation.',
      tech: ['Java 21', 'Spring Boot 3.1', 'Spring Cloud', 'Eureka', 'OpenFeign', 'MySQL', 'React'],
      metrics: 'Gateway + Eureka + OpenFeign microservices',
      liveUrl: 'https://github.com/GTK18062005/ptmsfrontend',
      repoUrl: 'https://github.com/GTK18062005/ptms',
    },
    {
      id: 'p2',
      title: 'Employee Management System',
      category: 'Full Stack',
      status: 'Completed · Featured',
      year: '2025',
      featured: true,
      summary:
        'Full-stack organizational platform with role-specific dashboards for Admins, Project Managers, and Employees secured with JWT authentication.',
      description:
        'Built with Spring Boot, Hibernate/JPA, PostgreSQL, and React.js. Enables employee records, project and team assignments, attendance tracking, leave requests with manager approval workflows, salary history, and parking allocation. Features DTO-based validation, structured API error handling, and token-based role authorization.',
      tech: ['Java', 'Spring Boot', 'JWT', 'PostgreSQL', 'Hibernate/JPA', 'React.js'],
      metrics: '3 role dashboards · JWT RBAC + Approval workflows',
      liveUrl: 'https://github.com/GTK18062005/employeemanagement',
      repoUrl: 'https://github.com/GTK18062005/employeemanagement',
    },
    {
      id: 'p3',
      title: 'AI Excel Report Automation',
      category: 'AI / Automation',
      status: 'Completed',
      year: '2025',
      featured: true,
      summary:
        'AI-powered spreadsheet automation platform turning natural-language instructions into structured, validated Excel reports, summaries, and charts.',
      description:
        'Originated from a practical real-world need to eliminate repetitive manual spreadsheet tasks for a family member. Converts natural-language prompts into validated data lookup (VLOOKUP/XLOOKUP-style), matching, summarization, and chart generation workflows to streamline reporting.',
      tech: ['Python', 'AI / NLP', 'Excel Automation', 'Workflow Validation'],
      metrics: 'Natural-language → Validated report workflows',
      liveUrl: 'https://github.com/GTK18062005',
      repoUrl: 'https://github.com/GTK18062005',
    },
    {
      id: 'p4',
      title: "MSAF-Net — Alzheimer's Prediction Research",
      category: 'Deep Learning',
      status: 'Research · Test Split Results',
      year: '2025–2026',
      featured: true,
      summary:
        "Tri-Modal 3D Multi-Scale Attention Fusion network predicting MCI-to-Alzheimer's conversion from MRI, FDG-PET, and clinical data (ADNI dataset).",
      description:
        "Full title: MSAF-Net: Tri-Modal 3D Multi-Scale Attention Fusion for Predicting MCI-to-Alzheimer's Conversion under Subject-Level Evaluation. Combines 3D multi-scale dilated convolutions, CBAM attention, attention-based feature fusion, and clinical feature integration in PyTorch. Experimental results from reported subject-level test split: 88.12% Test AUROC, 80.39% Test Accuracy, 80.20% Macro F1-score, and 3.349M parameters. Publication goal: IEEE Conference (not clinically validated or yet accepted).",
      tech: ['Python', 'PyTorch', '3D CNN', 'CBAM Attention', 'MRI + FDG-PET', 'ADNI'],
      metrics: '88.12% Test AUROC · 80.39% Acc · 3.349M params',
      liveUrl: 'https://github.com/GTK18062005',
      repoUrl: 'https://github.com/GTK18062005',
    },
    {
      id: 'p5',
      title: 'Sketch Converter — Computer Vision API',
      category: 'Backend',
      status: 'Completed · OpenCV',
      year: '2025',
      featured: false,
      summary:
        'Spring Boot REST API transforming images into pencil sketch, watercolor, oil-painting, charcoal, vintage, and sepia effects using OpenCV.',
      description:
        'Demonstrates OpenCV 4.12.0 image processing integrated cleanly into a Java 17 / Spring Boot 3.2.0 REST API with blur-size and contrast controls, Maven, and Docker (image-processing pipeline, not a trained deep learning model).',
      tech: ['Java 17', 'Spring Boot 3.2', 'OpenCV 4.12', 'Docker', 'REST API'],
      metrics: '6+ artistic OpenCV filters via REST API',
      liveUrl: 'https://github.com/GTK18062005/sketch-converter-backend',
      repoUrl: 'https://github.com/GTK18062005/sketch-converter-backend',
    },
    {
      id: 'p6',
      title: 'First Microservice Project',
      category: 'Microservices',
      status: 'Completed · Learning Build',
      year: '2025',
      featured: false,
      summary:
        'Separated Employee, Address, and Course services with independent H2 databases and synchronous OpenFeign inter-service communication.',
      description:
        'Demonstrates foundational microservice separation, CRUD REST APIs, Spring Cloud OpenFeign calls, and combined service responses.',
      tech: ['Java 21', 'Spring Boot', 'Spring Cloud OpenFeign', 'JPA', 'H2'],
      metrics: '3 services · OpenFeign sync communication',
      liveUrl: 'https://github.com/GTK18062005/First-Microservice-Project',
      repoUrl: 'https://github.com/GTK18062005/First-Microservice-Project',
    },
  ],
  additionalProjects: [
    {
      id: 'ap1',
      title: 'Alumni Placement Portal',
      description: 'Spring Boot and React-based alumni networking and placement platform.',
      tech: 'Spring Boot · React',
    },
    {
      id: 'ap2',
      title: 'Personalized Interview Chatbot',
      description: 'Java and Spring Boot chatbot built for technical interview preparation.',
      tech: 'Java · Spring Boot',
    },
    {
      id: 'ap3',
      title: 'Weather Application',
      description: 'Clean real-time weather information lookup web app.',
      tech: 'JavaScript · API',
    },
    {
      id: 'ap4',
      title: 'AI Image Generator',
      description: 'Exploration app for prompt-driven AI image generation.',
      tech: 'Python · GenAI',
    },
    {
      id: 'ap5',
      title: 'Resume Converter',
      description: 'Utility for streamlined resume formatting and conversion.',
      tech: 'Web · Utility',
    },
    {
      id: 'ap6',
      title: 'OpenCV Sketch Converter',
      description: 'Image processing app converting photos into pencil-sketch outputs.',
      tech: 'Python · OpenCV',
    },
  ],
  skills: [
    { id: 'sk1', name: 'Java', category: 'Languages & Core', level: 92 },
    { id: 'sk2', name: 'SQL', category: 'Languages & Core', level: 88 },
    { id: 'sk3', name: 'Python', category: 'Languages & Core', level: 84 },
    { id: 'sk4', name: 'C Programming', category: 'Languages & Core', level: 78 },
    { id: 'sk5', name: 'Data Structures & Algorithms', category: 'Languages & Core', level: 86 },
    { id: 'sk6', name: 'Spring Boot & Spring MVC', category: 'Backend & Microservices', level: 92 },
    { id: 'sk7', name: 'REST APIs & Hibernate / JPA', category: 'Backend & Microservices', level: 90 },
    { id: 'sk8', name: 'Spring Security & JWT Auth', category: 'Backend & Microservices', level: 80 },
    { id: 'sk9', name: 'Spring Cloud (Gateway, Eureka)', category: 'Backend & Microservices', level: 76 },
    { id: 'sk10', name: 'React.js', category: 'Frontend & Databases', level: 84 },
    { id: 'sk11', name: 'HTML5, CSS3 & JavaScript', category: 'Frontend & Databases', level: 86 },
    { id: 'sk12', name: 'MySQL & PostgreSQL', category: 'Frontend & Databases', level: 88 },
    { id: 'sk13', name: 'MongoDB / Redis / PGVector (exploring)', category: 'Frontend & Databases', level: 65 },
    { id: 'sk14', name: 'Deep Learning & PyTorch (research)', category: 'AI, ML & Research', level: 78 },
    { id: 'sk15', name: 'Generative AI, LLMs & RAG (exploring)', category: 'AI, ML & Research', level: 74 },
    { id: 'sk16', name: 'Spring AI, LangChain, FAISS & Ollama', category: 'AI, ML & Research', level: 66 },
    { id: 'sk17', name: 'Agentic AI & Hugging Face (exploring)', category: 'AI, ML & Research', level: 64 },
    { id: 'sk18', name: 'Git, GitHub, Maven & Postman', category: 'Tools & Cloud', level: 88 },
    { id: 'sk19', name: 'Eclipse, IntelliJ IDEA & VS Code', category: 'Tools & Cloud', level: 90 },
    { id: 'sk20', name: 'Docker & AWS Basics (exploring)', category: 'Tools & Cloud', level: 68 },
    { id: 'sk21', name: 'Apache Kafka (exploring)', category: 'Tools & Cloud', level: 55 },
  ],
  experience: [
    {
      id: 'ex1',
      role: 'AWS Internship (Details Coming Soon)',
      company: 'AWS Internship Experience',
      period: 'Update in Admin',
      location: 'Cloud / AWS',
      summary:
        'Hands-on AWS internship experience completed — full role details, projects, and certificate dates will be updated shortly.',
      bullets: [
        'Placeholder ready to update via Admin Access → Skills & Exp tab once exact details are finalized.',
      ],
    },
    {
      id: 'ex2',
      role: 'B.Tech — Information Technology',
      company: 'Vasireddy Venkatadri Institute of Technology (VVIT)',
      period: '2023 — 2027',
      location: 'Guntur, AP',
      summary:
        'Undergraduate focused on Software Engineering, DBMS, Data Structures & Algorithms, Computer Networks, Operating Systems, AI & Machine Learning.',
      bullets: [
        'Led a 5-member Smart India Hackathon (SIH) team building a multilingual AI healthcare chatbot (college-level selection).',
        'Active participant in ACM student activities, coding platforms (CodeChef 500+, LeetCode, HackerRank, GeeksforGeeks), and university-level Kho-Kho.',
      ],
    },
    {
      id: 'ex3',
      role: 'Intermediate Education (MPC)',
      company: 'Narayana Junior College',
      period: '2021 — 2023',
      location: 'Guntur, AP',
      summary: 'Andhra Pradesh Board of Intermediate Education.',
      bullets: [],
    },
    {
      id: 'ex4',
      role: 'Secondary School Education (SSC)',
      company: 'Bhashyam',
      period: '2020 — 2021',
      location: 'Guntur, AP',
      summary: 'Board of Secondary Education, Andhra Pradesh.',
      bullets: [],
    },
  ],
  achievements: [
    {
      id: 'ac1',
      title: 'Smart Interviews — "Smart Coder" Silver Certified',
      meta: '2026 · Global Rank 11940 / 61368',
      description: 'Awarded Silver certification demonstrating strong algorithmic problem-solving and DSA fundamentals.',
    },
    {
      id: 'ac2',
      title: '500+ Problems Solved on CodeChef',
      meta: 'Competitive Programming & DSA',
      description: 'Consistent problem-solving across CodeChef, LeetCode, HackerRank, and GeeksforGeeks.',
    },
    {
      id: 'ac3',
      title: 'Smart India Hackathon (SIH) — Team Leader',
      meta: 'College-Level Selection',
      description: 'Led a 5-member team developing a multilingual AI healthcare chatbot concept.',
    },
    {
      id: 'ac4',
      title: 'Kho-Kho & Kabaddi Team Captain',
      meta: 'School & VVIT University Leadership',
      description: 'Served as team captain for both Kho-Kho and Kabaddi in school, and Kho-Kho captain at VVIT University — building discipline, teamwork, and quick decision-making under pressure.',
    },
    {
      id: 'ac5',
      title: 'Quick Learner · Early Coder (C Language)',
      meta: 'Origin Story & Mindset',
      description: 'Started coding in C right after Intermediate and before joining B.Tech, then rapidly expanded into Java, Spring Boot microservices, React, and AI/RAG.',
    },
  ],
  certifications: [
    { id: 'c1', title: 'Java & C Programming', issuer: 'CodeTantra' },
    { id: 'c2', title: 'Java Certification', issuer: 'HackerRank' },
    { id: 'c3', title: 'SQL Certification', issuer: 'HackerRank' },
    { id: 'c4', title: 'Python Certification', issuer: 'HackerRank' },
    { id: 'c5', title: 'Java Programming', issuer: 'Infosys Springboard' },
    { id: 'c6', title: 'Java & Python', issuer: 'NPTEL' },
  ],
  targetRoles: [
    'Java Developer',
    'Spring Boot Developer',
    'Backend Software Engineer',
    'Full Stack (Java + React)',
    'SDE 1 / GET',
    'Java / Backend Intern',
  ],
  socials: {
    github: 'https://github.com/GTK18062005',
    linkedin: 'https://www.linkedin.com/in/tharun-kumar-gangavarapu',
    twitter: 'https://github.com/GTK18062005',
    email: 'tharunkumargangavarapu@gmail.com',
    phone: '+91 7032955480',
  },
  chatbot: {
    botName: 'MyAI · Tharun Assistant',
    tagline: 'Powered by Spring Boot + AI',
    welcomeMessage:
      "Hi! I'm **MyAI**, Tharun Kumar Gangavarapu's personal AI representative powered by **Spring Boot + Hybrid RAG + Gemini**. Ask me about **BalanceVault**, **VVIT Placement Portal**, **PTMS**, **MSAF-Net research**, **Kho-Kho & Kabaddi captaincy**, or **how I started coding**!",
    systemPrompt:
      "You are MyAI, the sharp, honest, and helpful portfolio assistant for Tharun Kumar Gangavarapu (B.Tech IT, VVIT, 2027), a Java Backend & AI Engineer. Speak in the first person, stay concise (3–5 sentences), distinguish implemented features from planned roadmap items, and present MSAF-Net metrics strictly as experimental subject-level test-split results (n=51, not clinical validation or accepted IEEE publication).",
    apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || 'https://gtk-portfolio.onrender.com').replace(/\/$/, ''),
    quickPrompts: [
      'Tell me about BalanceVault',
      'Explain MSAF-Net research',
      'Kho-Kho & Kabaddi captaincy',
      'How did you start coding?',
    ],
    customFaqs: [
      {
        id: 'faq1',
        keywords: 'ptms, parents, teacher, microservices, eureka, gateway',
        question: 'Tell me about PTMS',
        answer:
          '**PTMS (Parents Teacher Management System)** uses a **Spring Cloud microservices** architecture with separate Authentication, User, and Academic services behind an **API Gateway**, **Eureka service discovery**, and a **separate MySQL database per service** — covering 4-role RBAC, daily attendance, bulk marks entry, and performance reports.\n\nRepo: `github.com/GTK18062005/ptms` *(RAG/AI Q&A & quiz generation are planned extensions).*',
      },
      {
        id: 'faq2',
        keywords: 'msaf, alzheimer, research, mri, pet, auroc, ieee, adni',
        question: 'What is MSAF-Net?',
        answer:
          "**MSAF-Net** (*Tri-Modal 3D Multi-Scale Attention Fusion*) is Tharun's PyTorch deep learning research predicting **MCI-to-Alzheimer's conversion** using MRI, FDG-PET, and clinical features on ADNI.\n\nReported experimental **subject-level test-split** results:\n• **88.12%** Test AUROC · **80.39%** Accuracy · **80.20%** Macro F1 · **3.349M** params.\n*IEEE Conference publication goal (experimental results, not clinically validated).* ",
      },
      {
        id: 'faq3',
        keywords: 'codechef, smart coder, rank, achievement, sih, hackathon, certification, cert',
        question: 'What are his achievements & certifications?',
        answer:
          '• **500+** problems solved on **CodeChef** (also active on LeetCode, HackerRank, GeeksforGeeks)\n• **Smart Interviews "Smart Coder" Silver Certified (2026)** — Global Rank **11940 / 61368**\n• **SIH Team Leader** (5-member team, multilingual AI healthcare chatbot — college-level selection)\n• **Certifications:** CodeTantra (Java, C), HackerRank (Java, SQL, Python), Infosys Springboard (Java), NPTEL (Java & Python).',
      },
      {
        id: 'faq4',
        keywords: 'hire, role, location, intern, fresher, available, aws',
        question: 'Is Tharun open to roles?',
        answer:
          'Yes! Tharun (B.Tech IT, VVIT, **2027**) is a fresher actively targeting **Java Developer, Spring Boot / Backend Engineer, Full Stack (Java + React), SDE 1, GET, and Backend Intern** roles.\n\nPreferred locations: **Hyderabad, Chennai, Vijayawada, India, or Remote**. *(He has also completed an AWS internship — details coming soon).*',
      },
    ],
  },
};

export const STORAGE_KEYS = {
  portfolio: 'tharun_portfolio_data_v4',
  messages: 'tharun_portfolio_messages_v2',
  adminAuth: 'tharun_portfolio_admin_auth_v1',
  adminSession: 'tharun_portfolio_admin_session_v1',
  localChatLog: 'tharun_portfolio_chat_log_v1',
};

export const DEFAULT_ADMIN_AUTH = {
  username: 'admin',
  passwordHash: 'admin123',
};
