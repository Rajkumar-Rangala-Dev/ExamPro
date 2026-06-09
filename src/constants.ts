import { Topic } from "./types";

export const TOPICS: Topic[] = [
  // --- HISTORY & CULTURE ---
  {
    id: "indus-valley-civilization",
    title: "Indus Valley Civilization & Vedic Age",
    description: "Features, sites, society, cultural history, art and religion of Indus Valley and the Vedic Age.",
    category: "History",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "ancient-religions-india",
    title: "Emergence of Buddhism and Jainism",
    description: "Rise of new religions, Mahajanapadas, and the socio-religious impact on Ancient India.",
    category: "History",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "mauryan-gupta-empires",
    title: "Mauryan and Gupta Empires",
    description: "Administration, socio-economic and religious conditions, art, architecture, and literature of Mauryan and Gupta periods.",
    category: "History",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "south-indian-dynasties",
    title: "South Indian Dynasties",
    description: "Pallavas, Badami Chalukyas, Eastern Chalukyas, Rashtrakutas, Cholas, and Vijayanagara Empire.",
    category: "History",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "delhi-sultanate-mughals",
    title: "Delhi Sultanate & Mughal Empire",
    description: "Administration, economy, society, religion, literature, and art during the Sultanate and Mughal periods.",
    category: "History",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "bhakti-sufi-movements",
    title: "Bhakti and Sufi Movements",
    description: "Origins, key saints, and the cultural-religious impact of Bhakti and Sufi traditions in India.",
    category: "History",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "modern-india-advent-europeans",
    title: "Advent of Europeans & British Hegemony",
    description: "European trading companies, rise of East India Company, and changes in administration.",
    category: "History",
    examTypes: ["Group 1", "Group 2", "Group 3"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "1857-revolt-nationalism",
    title: "1857 Revolt & Rise of Nationalism",
    description: "Causes, consequences of the 1857 Revolt, and the birth of Indian National Congress.",
    category: "History",
    examTypes: ["Group 1", "Group 2", "Group 3"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "gandhian-phase-freedom-struggle",
    title: "Gandhian Phase of Freedom Movement",
    description: "Non-Cooperation, Civil Disobedience, Quit India Movement, and the role of Subhash Chandra Bose.",
    category: "History",
    examTypes: ["Group 1", "Group 2", "Group 3"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "post-independence-consolidation",
    title: "Post-Independence Consolidation",
    description: "Integration of Princely States, Linguistic reorganization, and Nehruvian Era reforms.",
    category: "History",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "ancient-ap-history",
    title: "Ancient History of Andhra Pradesh",
    description: "Satavahanas, Ikshvakus, Salankayanas, and Vishnukundins social/economic conditions.",
    category: "History",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true,
    hasFlashcards: true,
    flashcards: [
      { front: "Who founded the Satavahana dynasty?", back: "Simuka" },
      { front: "What was the capital of the Satavahanas?", back: "Paithan (Pratishthana)" },
      { front: "Which ruler performed the Ashvamedha sacrifice twice?", back: "Satakarni I" }
    ]
  },
  {
    id: "medieval-ap-history",
    title: "Medieval History of Andhra Pradesh",
    description: "Socio-Cultural and Religious conditions (1000-1565 AD). Kakatiyas, Reddis, Gajapatis, and Qutubshahis.",
    category: "History",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "modern-ap-movement",
    title: "Andhra Movement & Formation of AP",
    description: "Role of Library Movement, News Papers, Mahasabhas, and events leading to formation of AP state.",
    category: "History",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true,
    hasFlashcards: true,
    flashcards: [
      { front: "When was the Andhra State formed?", back: "October 1st, 1953" },
      { front: "Who was the first Chief Minister of Andhra State?", back: "Tanguturi Prakasam Pantulu" },
      { front: "Which committee recommended the formation of Linguistic States?", back: "Fazal Ali Commission (SRC)" }
    ]
  },
  {
    id: "indian-society-structure",
    title: "Structure of Indian Society",
    description: "Family, Marriage, Caste, Tribe, Ethnicity, Religion and Women in Indian Society.",
    category: "Social Issues",
    examTypes: ["Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "social-issues-welfare",
    title: "Social Issues & Welfare Mechanism",
    description: "Casteism, Communalism, Regionalisation, and welfare programmes for SC/ST/Minorities/Women.",
    category: "Social Issues",
    examTypes: ["Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },

  // --- POLITY & CONSTITUTION ---
  {
    id: "constitution-foundations",
    title: "Foundations of Indian Constitution",
    description: "Evolution, Preamble, Fundamental Rights, DPSP, and Fundamental Duties.",
    category: "Polity",
    examTypes: ["Group 1", "Group 2", "Group 3"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true,
    hasFlashcards: true,
    flashcards: [
      { front: "Which amendment added 'Socialist' and 'Secular' to the Preamble?", back: "42nd Amendment (1976)" },
      { front: "Are Fundamental Rights justiciable?", back: "Yes, they are enforceable by courts." },
      { front: "Which article deals with 'Abolition of Untouchability'?", back: "Article 17" }
    ]
  },
  {
    id: "federal-system-india",
    title: "Federal System in India",
    description: "Union-State relations, Distribution of powers, Role of Governor, and Inter-State disputes.",
    category: "Polity",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "parliament-state-legislature",
    title: "Parliament and State Legislatures",
    description: "Structure, functioning, conduct of business, and privileges of legislative bodies.",
    category: "Polity",
    examTypes: ["Group 1", "Group 2", "Group 3"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "judicial-system-india",
    title: "Judiciary in India",
    description: "Hierarchy of courts, Judicial Review, Judicial Activism, and Public Interest Litigation.",
    category: "Polity",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "local-self-government",
    title: "Panchayati Raj & Local Governance",
    description: "73rd and 74th Constitutional Amendments and the role of local bodies in governance.",
    category: "Polity",
    examTypes: ["Group 1", "Group 2", "Group 3"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "public-admin-concepts",
    title: "Public Administration Concepts",
    description: "Meaning, nature, scope, evolution, and administrative ideas (Kautilya, Mughals, British).",
    category: "Polity",
    examTypes: ["Group 1"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "ethics-in-public-service",
    title: "Ethics in Public Service",
    description: "Integrity, Accountability, Human Values, Emotional Intelligence, and Codes of Conduct.",
    category: "Polity",
    examTypes: ["Group 1"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },

  // --- ECONOMY ---
  {
    id: "indian-economy-challenges",
    title: "Challenges of Indian Economy",
    description: "Growth rates, inflation, CAD, BoP issues, NPAs, and Inclusive Growth vs Sustainable Dev.",
    category: "Economy",
    examTypes: ["Group 1", "Group 2", "Group 3"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "resource-mobilization-india",
    title: "Resource Mobilization",
    description: "Budgetary resources, tax vs non-tax revenue, public debt, and FDI/FII impact.",
    category: "Economy",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "government-budgeting-india-ap",
    title: "Government Budgeting: India & AP",
    description: "Structure of budgets, deficits, GST, and highlights of latest Union and State budgets.",
    category: "Economy",
    examTypes: ["Group 1", "Group 2", "Group 3"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "agriculture-development-ap",
    title: "Agriculture Development in AP",
    description: "Cropping patterns, irrigation disparities, and government schemes to promote agriculture.",
    category: "Economy",
    examTypes: ["Group 1", "Group 2", "Group 3"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "industrial-policy-india-ap",
    title: "Industrial Policy & Development",
    description: "Industrial Policy 1991, MSMEs, SEZs, Industrial Corridors, and Incentives in AP.",
    category: "Economy",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "ap-bifurcation-economic-impact",
    title: "Economic Impact of AP Bifurcation",
    description: "AP Reorganisation Act 2014, loss of capital, division of assets, and financial implications.",
    category: "Economy",
    examTypes: ["Group 1", "Group 2", "Group 3"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },

  // --- GEOGRAPHY ---
  {
    id: "physical-geography-basics",
    title: "Physical Geography of India & AP",
    description: "Major landforms, climatic changes, river systems, soil types, and vegetation.",
    category: "Geography",
    examTypes: ["Group 1", "Group 2", "Group 3"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "economic-geography-india-ap",
    title: "Economic Geography",
    description: "Agriculture, Livestock, Mining, Infrastructure, and Trade patterns in India and AP.",
    category: "Geography",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "social-human-geography",
    title: "Social and Human Geography",
    description: "Population distribution, density, literacy, urbanization, and migration characteristics.",
    category: "Geography",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },

  // --- SCIENCE & TECHNOLOGY ---
  {
    id: "ict-and-egovernance",
    title: "ICT and E-Governance",
    description: "Information Technology importance, Digital India, Cyber Security, and ICT in AP.",
    category: "Science & Tech",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "indian-space-programme",
    title: "Indian Space Programme & ISRO",
    description: "Past, present and future missions, satellites, and their impact on daily life.",
    category: "Science & Tech",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "energy-needs-resources",
    title: "Energy Needs and Resources",
    description: "Conventional and Non-conventional energy, Nuclear policy, and energy security.",
    category: "Science & Tech",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "biotech-and-nanotech",
    title: "Biotechnology and Nanotechnology",
    description: "Nature, scope, and applications in agriculture, health, and environment.",
    category: "Science & Tech",
    examTypes: ["Group 1", "Group 2"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },

  // --- RURAL DEVELOPMENT (GROUP 3) ---
  {
    id: "panchayati-raj-evolution",
    title: "Evolution of Panchayati Raj system",
    description: "73rd Amendment, evolution in India and AP, and various committee reports.",
    category: "Specialized",
    examTypes: ["Group 3"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "rural-economy-ap",
    title: "Rural Economy of Andhra Pradesh",
    description: "Agriculture, Small scale industries, Rural artisans, and Rural Credit scenarios.",
    category: "Specialized",
    examTypes: ["Group 3"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },
  {
    id: "rural-development-schemes",
    title: "Rural Development Schemes",
    description: "Flagship schemes of Central and State governments for rural poor upliftment.",
    category: "Specialized",
    examTypes: ["Group 3"],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true
  },

  // --- MENTAL ABILITY ---
  {
    id: "logical-reasoning-aptitude",
    title: "Logical Reasoning & Mental Ability",
    description: "Coding-Decoding, Series, Venn Diagrams, Problems on Age/Clocks/Calendar.",
    category: "Mental Ability",
    examTypes: ["Group 1", "Group 2", "Group 3"],
    hasDocumentary: false,
    hasInfographic: true,
    hasMindMap: true
  }
];

export const EXAMS = ["Group 1", "Group 2", "Group 3"] as const;
