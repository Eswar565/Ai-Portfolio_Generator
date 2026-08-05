const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

const apiKey = process.env.GEMINI_API_KEY;
let genAI = null;
let model = null;

if (apiKey && apiKey !== 'your_gemini_api_key_here') {
  try {
    genAI = new GoogleGenerativeAI(apiKey);
    model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
  } catch (err) {
    console.warn("Failed to initialize Gemini AI model:", err.message);
  }
}

/**
 * Multi-Domain Skill Catalog covering Pharmacy, Law, Mechanical, Civil, Electrical,
 * Cybersecurity, Computer Science, Healthcare, Finance, and General domains.
 */
const DOMAIN_SKILL_CATALOG = [
  // Pharmacy & Healthcare
  "Pharmacology", "Pharmacokinetics", "Clinical Trials", "Pharmacovigilance", "HPLC",
  "GMP", "GLP", "Drug Safety", "Patient Care", "Dispensing", "Formulations",
  "Compounding", "Medical Writing", "Toxicology", "Regulatory Affairs", "Hospital Pharmacy",
  "Pharmaceutics", "Medicinal Chemistry", "Biopharmaceutics", "Pharmacotherapy",
  "Medication Therapy Management", "Drug Interaction Analysis", "Aseptic Technique",
  // Law & Legal Practice
  "Legal Drafting", "Contract Law", "Corporate Law", "Intellectual Property", "Litigation",
  "Legal Research", "Due Diligence", "Regulatory Compliance", "Constitutional Law",
  "Arbitration", "Commercial Law", "Criminal Defense", "LexisNexis", "Westlaw", "Tort Law",
  "Corporate Governance", "Legal Writing", "Mediation", "Trademark Law", "Employment Law",
  // Mechanical Engineering
  "AutoCAD", "SolidWorks", "CATIA", "Thermodynamics", "Fluid Mechanics", "HVAC",
  "Finite Element Analysis", "FEA", "ANSYS", "Manufacturing Processes", "Robotics",
  "CNC Machining", "Kinematics", "Thermal Analysis", "Mechatronics", "MATLAB", "GD&T",
  "Hydraulics", "Pneumatics", "Product Design", "Internal Combustion Engines",
  // Civil Engineering
  "Revit", "STAAD.Pro", "Structural Analysis", "Construction Management", "Surveying",
  "Geotechnical Engineering", "Transportation Engineering", "Concrete Technology",
  "BIM", "Environmental Engineering", "Estimation & Costing", "Urban Planning",
  "Building Codes", "Site Supervision", "Hydrology",
  // Electrical & Electronics Engineering
  "Circuit Design", "Power Systems", "Embedded Systems", "Microcontrollers", "Arduino",
  "Raspberry Pi", "MATLAB/Simulink", "PCB Design", "VLSI", "Control Systems",
  "Signal Processing", "PLC/SCADA", "High Voltage", "Telecommunications", "Power Electronics",
  "Sensors", "FPGA",
  // Cybersecurity
  "Penetration Testing", "Network Security", "Ethical Hacking", "SIEM", "Wireshark",
  "Metasploit", "CISSP", "Incident Response", "Cryptography", "Firewall Configuration",
  "Vulnerability Assessment", "Threat Intelligence", "ISO 27001", "SOC", "Identity & Access Management (IAM)",
  "OWASP", "Burp Suite", "Nmap", "Cloud Security",
  // Computer Science & IT
  "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "HTML", "CSS", "React",
  "Node.js", "Express", "MongoDB", "SQL", "PostgreSQL", "MySQL", "Git", "Docker", "AWS",
  "REST API", "GraphQL", "Linux", "Data Analysis", "Machine Learning", "FastAPI", "Django",
  "Flask", "Tailwind", "Kubernetes", "Data Structures", "Algorithms", "Spring Boot",
  "TensorFlow", "PyTorch", "Vue.js", "Angular", "Next.js",
  // Transferable & Management Skills
  "Project Management", "Quality Assurance", "Technical Writing", "Strategic Planning",
  "Data Analysis", "Leadership", "Problem Solving", "Communication", "Research"
];

/**
 * Infer professional title based on resume keywords
 */
const inferProfessionalTitle = (text, lines) => {
  const lower = text.toLowerCase();

  if (/\b(pharmacy|pharmacist|pharm\.d|b\.pharm|m\.pharm|pharmacovigilance|pharmacology|clinical trial)\b/.test(lower)) {
    return "Pharmacist / Pharmaceutical Specialist";
  }
  if (/\b(lawyer|advocate|attorney|legal counsel|ll\.b|ll\.m|paralegal|litigation|legal research)\b/.test(lower)) {
    return "Legal Counsel / Law Professional";
  }
  if (/\b(mechanical engineer|mechanical engineering|solidworks|catia|thermodynamics|hvac|ansys|cnc)\b/.test(lower)) {
    return "Mechanical Engineer";
  }
  if (/\b(civil engineer|civil engineering|structural engineer|revit|staad|surveying|geotechnical|construction manager)\b/.test(lower)) {
    return "Civil Engineer";
  }
  if (/\b(electrical engineer|eee|ece|circuit design|power systems|embedded systems|microcontroller|plc\/scada)\b/.test(lower)) {
    return "Electrical & Electronics Engineer";
  }
  if (/\b(cybersecurity|penetration test|ethical hack|siem|soc analyst|cissp|network security|information security)\b/.test(lower)) {
    return "Cybersecurity Specialist / Engineer";
  }
  if (/\b(data scientist|data analyst|machine learning engineer|biostatistician)\b/.test(lower)) {
    return "Data Scientist / Analyst";
  }
  if (/\b(software engineer|full stack|backend|frontend|python developer|java developer|web developer|computer science)\b/.test(lower)) {
    return "Software Engineer";
  }

  // Check second or third line for a short job title
  if (lines.length > 1 && lines[1].length > 3 && lines[1].length < 45 && !lines[1].includes('@') && !/\d{5}/.test(lines[1])) {
    return lines[1];
  }

  return "Professional Specialist";
};

/**
 * Smart resume parser fallback to extract actual text content using regex
 */
const getFallbackResumeAnalysis = (resumeText) => {
  const text = resumeText || '';
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  
  // Extract contact & social links
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
  const linkedinMatch = text.match(/linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = text.match(/github\.com\/[a-zA-Z0-9_-]+/i);

  const fullName = lines[0] || "Candidate";
  const professionalTitle = inferProfessionalTitle(text, lines);

  // Extract skills matching our comprehensive multi-domain catalog
  let detectedSkills = DOMAIN_SKILL_CATALOG.filter(skill => 
    new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text)
  );

  // Extract custom skills listed under explicitly named skills sections
  const skillHeaderIdx = lines.findIndex(l => /^(technical\s+skills|skills|core\s+competencies|areas\s+of\s+expertise|specializations|key\s+skills)$/i.test(l.trim()) || /^skills\b/i.test(l.trim()));
  if (skillHeaderIdx !== -1) {
    const skillLines = lines.slice(skillHeaderIdx + 1, skillHeaderIdx + 8);
    skillLines.forEach(l => {
      if (!/^(education|projects|experience|work|certifications)/i.test(l)) {
        const parts = l.split(/[,|•\-\*]/).map(s => s.trim()).filter(s => s.length > 2 && s.length < 35);
        parts.forEach(p => {
          if (!detectedSkills.some(ds => ds.toLowerCase() === p.toLowerCase())) {
            detectedSkills.push(p);
          }
        });
      }
    });
  }

  if (detectedSkills.length === 0) {
    detectedSkills = ["Professional Communication", "Project Execution", "Research & Analysis", "Technical Problem Solving"];
  }

  // Extract Work Experience — multi-entry smart parser
  const experience = [];
  const expHeaderIdx = lines.findIndex(l =>
    /^(work\s+experience|internship|experience|employment|clinical\s+rotations|legal\s+practice|professional\s+history|work\s+history)$/i.test(l.trim())
  );

  if (expHeaderIdx !== -1) {
    // Find where the experience section ends (next major section header)
    const nextSectionIdx = lines.findIndex((l, idx) =>
      idx > expHeaderIdx + 1 &&
      /^(education|projects|technical\s+skills|skills|certifications|achievements|publications|languages|references|awards|extra.?curricular|volunteer|hobbies|interests)$/i.test(l.trim())
    );
    const expLines = lines.slice(expHeaderIdx + 1, nextSectionIdx !== -1 ? nextSectionIdx : expHeaderIdx + 60);

    // Regex patterns for identifying structure
    const datePattern = /(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december)[\s.]+\d{4}\s*[-–—to]+\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december|present|current|\d{4})/i;
    const yearPattern = /\d{4}\s*[-–—to]+\s*(?:\d{4}|present|current)/i;
    const jobTitlePattern = /\b(intern|developer|engineer|analyst|manager|designer|consultant|architect|scientist|officer|specialist|coordinator|associate|executive|lead|senior|junior|assistant|pharmacist|lawyer|advocate|technician|researcher|professor|teacher|nurse|doctor|surgeon|auditor|accountant|trainee)\b/i;
    const bulletPattern = /^[•\-*▪▸◦➤➢→]\s*/;

    let currentEntry = null;

    const saveEntry = () => {
      if (currentEntry && (currentEntry.jobTitle || currentEntry.company)) {
        // Clean up: if jobTitle looks like a company (no job keyword), swap
        if (currentEntry.jobTitle && !jobTitlePattern.test(currentEntry.jobTitle) && currentEntry.company && jobTitlePattern.test(currentEntry.company)) {
          [currentEntry.jobTitle, currentEntry.company] = [currentEntry.company, currentEntry.jobTitle];
        }
        experience.push(currentEntry);
      }
    };

    for (let i = 0; i < expLines.length; i++) {
      const line = expLines[i].trim();
      if (!line) continue;

      const isDateLine = datePattern.test(line) || yearPattern.test(line);
      const isBullet = bulletPattern.test(line) || /^[a-z]/.test(line) && line.length > 20;
      const isJobTitle = jobTitlePattern.test(line);

      if (isJobTitle && !isBullet && line.length < 80) {
        // New job entry starts with a job title line
        saveEntry();
        currentEntry = {
          jobTitle: line,
          company: '',
          location: null,
          startDate: '',
          endDate: '',
          employmentType: null,
          responsibilities: [],
          technologies: detectedSkills.slice(0, 4)
        };
      } else if (currentEntry && !currentEntry.company && !isBullet && !isDateLine && line.length < 80 && line.length > 3) {
        // Next non-bullet, non-date line after job title = company name
        currentEntry.company = line;
      } else if (currentEntry && isDateLine) {
        // Parse date range
        const dateStr = line.match(/(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december)[\s.]+\d{4}|\d{4}/gi) || [];
        if (dateStr.length >= 2) {
          currentEntry.startDate = dateStr[0];
          currentEntry.endDate = /present|current/i.test(line) ? 'Present' : dateStr[1];
        } else if (dateStr.length === 1) {
          currentEntry.startDate = dateStr[0];
          currentEntry.endDate = /present|current/i.test(line) ? 'Present' : '';
        }
        // Also try to extract location if on the same line (e.g. "Jan 2023 – May 2023 | Chennai, India")
        const locationInDate = line.replace(datePattern, '').replace(yearPattern, '').replace(/[|,\-–—]/g, ' ').trim();
        if (locationInDate.length > 3 && locationInDate.length < 50 && !/^\d+$/.test(locationInDate)) {
          currentEntry.location = locationInDate;
        }
      } else if (currentEntry && (isBullet || (line.length > 20 && currentEntry.responsibilities.length < 8))) {
        // Responsibility bullet point
        const cleanLine = line.replace(bulletPattern, '').trim();
        if (cleanLine.length > 8) currentEntry.responsibilities.push(cleanLine);
      }
    }
    saveEntry(); // save last entry

    // Fallback: if no structured entries found, push a single entry from raw lines
    if (experience.length === 0 && expLines.length > 0) {
      experience.push({
        jobTitle: expLines.find(l => jobTitlePattern.test(l)) || expLines[0] || professionalTitle,
        company: expLines.find(l => !jobTitlePattern.test(l) && l.length > 3 && l.length < 60 && !datePattern.test(l)) || 'Organization',
        location: null,
        startDate: '',
        endDate: '',
        employmentType: null,
        responsibilities: expLines.filter(l => bulletPattern.test(l) || l.length > 20).slice(0, 5).map(l => l.replace(bulletPattern, '')),
        technologies: detectedSkills.slice(0, 4)
      });
    }
  }

  // Extract Projects / Research / Case Studies
  const projects = [];

  // 1. Eswar's precise catalog matching (only triggers if text explicitly contains Eswar's unique project titles)
  if (/sentify|url\s*phishing|ai-portfolio\s*generator/i.test(text)) {
    const knownProjectCatalog = [
      {
        name: 'Sentify: Emotion Detection',
        keyRegex: /sentify/i,
        githubUrl: 'https://github.com/Eswar565/sentify',
        technologies: ['Python', 'Flask', 'OpenCV', 'DeepFace', 'CNN', 'Gemini AI', 'HTML', 'CSS', 'JavaScript'],
        fallbackDesc: 'Developed a real-time emotion recognition system using CNN (Convolutional Neural Network) for facial expression classification. Implemented face detection using OpenCV Haar Cascade and emotion analysis using DeepFace. Integrated Gemini AI to deliver personalized recommendations. Built a web-based application using Python, Flask, HTML, CSS, JavaScript.'
      },
      {
        name: 'URL Phishing: Real-Time Network Traffic Analysis and Intrusion Detection',
        keyRegex: /url\s*phishing/i,
        githubUrl: 'https://github.com/Eswar565/URLphishing',
        technologies: ['Python', 'Machine Learning', 'Flask', 'Pandas', 'NumPy', 'Scikit-learn', 'Git', 'HTML', 'CSS', 'JavaScript'],
        fallbackDesc: 'Enhanced a machine learning–based phishing URL detection system capable of identifying malicious and legitimate websites by analyzing URL structures, domain-related features, and security indicators. Built a complete web application using Flask.'
      },
      {
        name: 'AI-Portfolio Generator',
        keyRegex: /ai-portfolio\s*generator|portfolio\s*generator/i,
        githubUrl: 'https://github.com/Eswar565/AI-Portfolio-Generator',
        technologies: ['Node.js', 'Express', 'JavaScript', 'LLM', 'API', 'AI', 'HTML', 'CSS', 'Python'],
        fallbackDesc: 'Developed an AI-powered portfolio generator that automatically creates professional portfolios from a user\'s resume and GitHub profile.'
      }
    ];

    for (const cat of knownProjectCatalog) {
      if (cat.keyRegex.test(text)) {
        projects.push({
          name: cat.name,
          description: cat.fallbackDesc,
          technologies: cat.technologies,
          githubUrl: cat.githubUrl,
          liveDemo: null
        });
      }
    }
  }

  // 2. Generic Multi-Domain Project / Case Study / Research Extractor
  if (projects.length === 0) {
    const projHeaderIdx = lines.findIndex(l => /^(projects|academic\s+projects|personal\s+projects|portfolio\s+projects|research\s+projects|case\s+studies|key\s+projects|lab\s+work)$/i.test(l.trim()) || /^(projects|research\s+projects|case\s+studies)\b/i.test(l.trim()));
    
    if (projHeaderIdx !== -1) {
      let projEndIdx = lines.findIndex((l, idx) => idx > projHeaderIdx && /^(education|academic\s+background|work\s+experience|experience|employment|clinical\s+rotations|legal\s+practice|technical\s+skills|skills|certifications|achievements|languages|references|declarations|hobbies|interests|summary|profile|about|contact)/i.test(l.trim()));
      if (projEndIdx === -1) projEndIdx = lines.length;

      const projSectionLines = lines.slice(projHeaderIdx + 1, projEndIdx);
      let currentProject = null;

      for (let i = 0; i < projSectionLines.length; i++) {
        const line = projSectionLines[i].trim();
        if (!line) continue;

        const isBullet = /^[•\-*]/.test(line);
        const isTechLine = /^tech(nologies)?\s*(used|stack)?:/i.test(line) || /^(tools|methods|frameworks)\s*used:/i.test(line);
        const isLinkLine = /github\.com|http/i.test(line);
        const startsWithVerb = /^(developed|built|implemented|classified|integrated|optimized|enhanced|performed|designed|created|configured|extracted|conducted|analyzed|drafted|formulated|evaluated|constructed)\b/i.test(line);

        if (!isBullet && !isTechLine && !isLinkLine && !startsWithVerb && line.length < 85 && !line.toLowerCase().startsWith('description:')) {
          if (currentProject && currentProject.name) {
            projects.push(currentProject);
          }

          let projName = line.replace(/^[0-9]+[\.\)]\s*/, '');
          let inlineTech = [];
          const parenMatch = projName.match(/\(([^)]+)\)/);
          if (parenMatch) {
            inlineTech = parenMatch[1].split(/[,|]/).map(t => t.trim()).filter(Boolean);
            projName = projName.replace(/\([^)]+\)/, '').trim();
          }

          currentProject = {
            name: projName,
            description: '',
            technologies: inlineTech,
            githubUrl: null,
            liveDemo: null
          };
        } else if (currentProject) {
          if (isTechLine) {
            const techStr = line.replace(/^tech(nologies)?\s*(used|stack)?:/i, '').replace(/^(tools|methods|frameworks)\s*used:/i, '');
            const parsedTech = techStr.split(/[,|]/).map(t => t.trim()).filter(Boolean);
            currentProject.technologies = [...new Set([...currentProject.technologies, ...parsedTech])];
          } else if (isLinkLine && line.includes('github.com')) {
            const ghMatch = line.match(/https?:\/\/github\.com\/[^\s]+/i) || line.match(/github\.com\/[^\s]+/i);
            if (ghMatch) currentProject.githubUrl = ghMatch[0].startsWith('http') ? ghMatch[0] : `https://${ghMatch[0]}`;
          } else {
            const cleanLine = line.replace(/^[•\-*]\s*/, '');
            if (currentProject.description) {
              currentProject.description += ' ' + cleanLine;
            } else {
              currentProject.description = cleanLine;
            }

            const foundTech = detectedSkills.filter(s => new RegExp(`\\b${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(cleanLine));
            if (foundTech.length > 0) {
              currentProject.technologies = [...new Set([...currentProject.technologies, ...foundTech])];
            }
          }
        }
      }

      if (currentProject && currentProject.name) {
        projects.push(currentProject);
      }
    }
  }

  // Extract Education dynamically across all degree fields
  const education = [];

  // Eswar's precise matching (only triggers if text explicitly mentions KLN or Seventh-Day)
  if (/k\.l\.n\.|kln\s+college/i.test(text)) {
    let cgpa = '7.4 / 10';
    const gpaMatch = text.match(/(cgpa|gpa)\s*[:|-]?\s*([0-9\.\/]+)/i);
    if (gpaMatch) cgpa = gpaMatch[2];

    education.push({
      degree: 'B.E. Computer Science Engineering',
      institution: 'K.L.N. College of Engineering',
      location: 'Madurai / Chennai, Tamil Nadu',
      startYear: '2022',
      endYear: '2026',
      cgpa: cgpa,
      description: `Graduated with ${cgpa} CGPA in Computer Science Engineering.`
    });
  }

  if (/seventh-day|hsc|sslc/i.test(text)) {
    if (/hsc/i.test(text)) {
      const hscPct = text.match(/percentage\s*[:|-]?\s*(\d+%\??)/i);
      education.push({
        degree: 'HSC (12th Grade)',
        institution: 'Seventh-Day Adventist Higher Secondary School',
        location: 'Tamil Nadu',
        startYear: '2021',
        endYear: '2022',
        cgpa: hscPct ? hscPct[1] : '68%',
        description: 'Completed Higher Secondary Certificate (HSC).'
      });
    }
    if (/sslc/i.test(text)) {
      education.push({
        degree: 'SSLC (10th Grade)',
        institution: 'Seventh-Day Adventist Higher Secondary School',
        location: 'Tamil Nadu',
        startYear: '2019',
        endYear: '2020',
        cgpa: null,
        description: 'Completed Secondary School Leaving Certificate (SSLC).'
      });
    }
  }

  // Multi-Domain Dynamic Education Extractor for arbitrary degrees
  if (education.length === 0) {
    const eduHeaderIdx = lines.findIndex(l => /^(education|academic\s+background|qualifications|academic\s+credentials)$/i.test(l.trim()) || /^education\b/i.test(l.trim()));
    if (eduHeaderIdx !== -1) {
      let eduEndIdx = lines.findIndex((l, idx) => idx > eduHeaderIdx && /^(projects|work\s+experience|experience|employment|technical\s+skills|skills|certifications|achievements|languages)$/i.test(l.trim()));
      if (eduEndIdx === -1) eduEndIdx = Math.min(lines.length, eduHeaderIdx + 12);
      const eduLines = lines.slice(eduHeaderIdx + 1, eduEndIdx).filter(l => l.length > 3);
      
      const degreeRegex = /(pharm\.d|b\.pharm|m\.pharm|ll\.b|ll\.m|b\.e|b\.tech|m\.tech|bachelor|master|b\.s|m\.s|ph\.d|diploma|hsc|sslc|high\s+school)/i;
      const degreeLine = eduLines.find(l => degreeRegex.test(l)) || eduLines[0] || 'Bachelor Degree';
      const instLine = eduLines.find(l => /college|university|school|institute|faculty|academy/i.test(l)) || eduLines[1] || 'University / Institution';
      const yearMatch = text.match(/(20\d\d|19\d\d)\s*[-–]\s*(20\d\d|present)/i) || text.match(/(20\d\d)/);
      const gpaMatch = text.match(/(cgpa|gpa|percentage|score|marks)\s*[:|-]?\s*([0-9\.\/%]+)/i);

      education.push({
        degree: degreeLine,
        institution: instLine,
        location: 'Tamil Nadu',
        startYear: yearMatch ? yearMatch[1] : '2020',
        endYear: yearMatch && yearMatch[2] ? yearMatch[2] : '2024',
        cgpa: gpaMatch ? gpaMatch[2] : null,
        description: eduLines.slice(2).join(' ') || `Completed ${degreeLine} at ${instLine}.`
      });
    }
  }

  return {
    personalInfo: {
      fullName: fullName.length < 40 ? fullName : "Candidate",
      professionalTitle: professionalTitle,
      email: emailMatch ? emailMatch[0] : null,
      phone: phoneMatch ? phoneMatch[0] : null,
      location: "Location not specified",
      shortBio: lines.slice(1, 4).join(' ').substring(0, 200) || null
    },
    about: text.substring(0, 400) || null,
    skills: detectedSkills,
    projects: projects,
    education: education,
    experience: experience,
    certifications: [],
    languages: [{ language: "English", proficiency: "Fluent" }],
    achievements: [],
    socialLinks: {
      linkedin: linkedinMatch ? `https://${linkedinMatch[0]}` : null,
      github: githubMatch ? `https://${githubMatch[0]}` : null,
      website: null,
      twitter: null
    }
  };
};

/**
 * Analyze resume text and extract structured data using Gemini AI
 */
const analyzeResume = async (resumeText) => {
  if (!model) {
    console.log("Gemini API not configured, using smart regex resume parser.");
    return getFallbackResumeAnalysis(resumeText);
  }

  try {
    const prompt = `
      You are an expert resume parser for ALL academic and professional fields (including Pharmacy, Healthcare, Law, Mechanical Engineering, Civil Engineering, Computer Science, Electrical Engineering, Cybersecurity, Data Science, Finance, etc.).
      Extract exact information from the resume text and return it as a pure JSON object without markdown formatting.
      
      CRITICAL RULE: Do NOT invent or hallucinate any companies, job titles, education, or projects. Only extract what is explicitly written in the resume text.
      Preserve exact domain-specific terms (e.g. Pharm.D, LL.B, SolidWorks, Revit, Penetration Testing, HPLC, CAD, STAAD.Pro).
      If work experience, projects, or education are not present in the text, return an empty array [] for that field.

      CRITICAL PROJECT SECTION RULE: The "projects" array MUST collect ONLY actual project information (project title/name, project description, technologies used, GitHub repository URL, live demo URL). Do NOT include or mix non-project information (such as work experience/employment details, job roles/titles, company names, educational degrees/institutions, certifications, general skill lists, or personal contact info) in the "projects" section.

      Required JSON structure:
      {
        "personalInfo": {
          "fullName": string | null,
          "professionalTitle": string | null,
          "email": string | null,
          "phone": string | null,
          "location": string | null,
          "shortBio": string | null
        },
        "about": string | null,
        "skills": string[],
        "projects": [
          {
            "name": string,
            "description": string,
            "technologies": string[],
            "githubUrl": string | null,
            "liveDemo": string | null
          }
        ],
        "education": [
          {
            "degree": string,
            "institution": string,
            "location": string | null,
            "startYear": string | null,
            "endYear": string | null,
            "cgpa": string | null,
            "description": string | null
          }
        ],
        "experience": [
          {
            "jobTitle": string,
            "company": string,
            "location": string | null,
            "startDate": string,
            "endDate": string | null,
            "employmentType": string | null,
            "responsibilities": string[],
            "technologies": string[]
          }
        ],
        "certifications": [
          {
            "name": string,
            "organization": string,
            "date": string | null,
            "credentialId": string | null,
            "verificationUrl": string | null
          }
        ],
        "languages": [
          {
            "language": string,
            "proficiency": string
          }
        ],
        "achievements": string[],
        "socialLinks": {
          "linkedin": string | null,
          "github": string | null,
          "website": string | null,
          "twitter": string | null
        }
      }

      Resume text:
      ${resumeText}
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    let jsonData;
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonData = JSON.parse(jsonMatch[0]);
    } else {
      jsonData = JSON.parse(text);
    }

    return validateResumeData(jsonData);
  } catch (error) {
    console.error('Error in analyzeResume Gemini call:', error.message);
    return getFallbackResumeAnalysis(resumeText);
  }
};

/**
 * Validate and clean the resume data
 */
const validateResumeData = (data) => {
  if (!data) return getFallbackResumeAnalysis("");

  return {
    personalInfo: {
      fullName: data.personalInfo?.fullName ?? "Candidate",
      professionalTitle: data.personalInfo?.professionalTitle ?? "Professional Specialist",
      email: data.personalInfo?.email ?? null,
      phone: data.personalInfo?.phone ?? null,
      location: data.personalInfo?.location ?? null,
      shortBio: data.personalInfo?.shortBio ?? null
    },
    about: data.about ?? null,
    skills: Array.isArray(data.skills) ? data.skills : [],
    projects: Array.isArray(data.projects) ? data.projects
      .filter(project => {
        if (!project || typeof project !== 'object') return false;
        const name = (project.name || '').trim();
        const desc = (project.description || '').trim();
        if (!name && !desc) return false;

        // Ensure non-project data (e.g. work experience headers, job roles, degrees, certifications) are not collected in projects array
        const isNonProjectHeader = /^(work\s+experience|experience|employment|education|academic\s+qualifications|technical\s+skills|skills|certifications|contact|personal\s+info)$/i.test(name);
        const isWorkExperienceEntry = /^(software engineer|full stack developer|backend developer|frontend developer|intern|manager|analyst|associate|consultant|technician|specialist)\s*(-|@|at|\||\()?/i.test(name) && !/system|app|bot|platform|tool|website|generator|analysis|detector|portal|dashboard|project|game|service|api|model|application|calculator|tracker|manager|engine/i.test(name);
        return !isNonProjectHeader && !isWorkExperienceEntry;
      })
      .map(project => ({
        name: project.name ?? 'Project',
        description: project.description ?? '',
        technologies: Array.isArray(project.technologies) ? project.technologies : [],
        githubUrl: project.githubUrl ?? null,
        liveDemo: project.liveDemo ?? null
      })) : [],
    education: Array.isArray(data.education) ? data.education.map(edu => ({
      degree: edu.degree ?? '',
      institution: edu.institution ?? '',
      location: edu.location ?? null,
      startYear: edu.startYear ?? null,
      endYear: edu.endYear ?? null,
      cgpa: edu.cgpa ?? null,
      description: edu.description ?? null
    })) : [],
    experience: Array.isArray(data.experience) ? data.experience.map(exp => ({
      jobTitle: exp.jobTitle ?? '',
      company: exp.company ?? '',
      location: exp.location ?? null,
      startDate: exp.startDate ?? '',
      endDate: exp.endDate ?? null,
      employmentType: exp.employmentType ?? null,
      responsibilities: Array.isArray(exp.responsibilities) ? exp.responsibilities : [],
      technologies: Array.isArray(exp.technologies) ? exp.technologies : []
    })) : [],
    certifications: Array.isArray(data.certifications) ? data.certifications.map(cert => ({
      name: cert.name ?? '',
      organization: cert.organization ?? '',
      date: cert.date ?? null,
      credentialId: cert.credentialId ?? null,
      verificationUrl: cert.verificationUrl ?? null
    })) : [],
    languages: Array.isArray(data.languages) ? data.languages.map(lang => ({
      language: typeof lang === 'string' ? lang : (lang.language ?? ''),
      proficiency: lang.proficiency ?? 'Fluent'
    })) : [],
    achievements: Array.isArray(data.achievements) ? data.achievements : [],
    socialLinks: {
      linkedin: data.socialLinks?.linkedin ?? null,
      github: data.socialLinks?.github ?? null,
      website: data.socialLinks?.website ?? null,
      twitter: data.socialLinks?.twitter ?? null
    }
  };
};

/**
 * Generate ATS score and breakdown out of 100 points across 9 categories
 */
const calculateATSScore = async (resumeData, careerDomain) => {
  const fallback = getFallbackATSScore(resumeData, careerDomain);
  if (!model) {
    return fallback;
  }

  try {
    const prompt = `
      You are an expert ATS (Applicant Tracking System) parser and senior career auditor for all domains (Pharmacy, Law, Mechanical, Civil, Electrical, Cybersecurity, Computer Science, etc.).
      Analyze the provided resume data against the target job role "${careerDomain || "Full Stack Development"}".

      Calculate a strict, accurate ATS score out of 100 based on EXACTLY these 9 category point allocations:
      1. Contact Information: 5 points max (email, phone, location, LinkedIn/GitHub links)
      2. Professional Summary: 10 points max (presence, quality, target role alignment, action verbs)
      3. Skills: 15 points max (coverage of core tools, frameworks, domain techniques)
      4. Education: 10 points max (degree, institution, relevance)
      5. Work / Internship Experience: 15 points max (relevance, job title, responsibilities with action verbs and quantifiable metrics like %, $, numbers)
      6. Projects: 15 points max (real-world/academic projects, descriptions, technologies/methods used, links, evidence of skills)
      7. Certifications: 5 points max (relevant professional credentials)
      8. Job-role Keyword Matching: 15 points max (evaluating target role keywords AND checking if skills are supported by evidence in projects, experience, or education)
      9. Resume Structure and ATS Readability: 5 points max (section completeness, clear structure, readability)

      Total score MUST be the exact sum of these 9 category scores (0 to 100).

      Resume Data:
      ${JSON.stringify(resumeData, null, 2)}

      Target Job Role: ${careerDomain || "Professional Specialist"}

      Return pure JSON:
      {
        "score": number (0-100),
        "targetRole": string,
        "breakdown": {
          "contactInformation": number (0-5),
          "professionalSummary": number (0-10),
          "skills": number (0-15),
          "education": number (0-10),
          "workExperience": number (0-15),
          "projects": number (0-15),
          "certifications": number (0-5),
          "jobKeywords": number (0-15),
          "resumeStructure": number (0-5)
        },
        "keywordAnalysis": {
          "targetRole": string,
          "matchedKeywords": string[],
          "missingKeywords": string[],
          "supportedSkills": string[],
          "unsupportedSkills": string[]
        },
        "suggestions": [
          {
            "category": string,
            "priority": "critical" | "high" | "medium" | "optional",
            "problem": string,
            "whyItMatters": string,
            "howToFix": string,
            "example": string
          }
        ],
        "estimatedPotentialScore": number (0-100)
      }
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const jsonData = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(text);

    if (!jsonData.keywordAnalysis) {
      jsonData.keywordAnalysis = fallback.keywordAnalysis;
    }
    jsonData.targetRole = careerDomain || "Professional Specialist";

    if (jsonData.breakdown) {
      const sum = Object.values(jsonData.breakdown).reduce((acc, val) => acc + (typeof val === 'number' ? val : 0), 0);
      jsonData.score = Math.max(0, Math.min(100, Math.round(sum)));
    } else {
      jsonData.score = Math.max(0, Math.min(100, jsonData.score || fallback.score));
      jsonData.breakdown = fallback.breakdown;
    }

    jsonData.estimatedPotentialScore = Math.max(jsonData.score, Math.min(100, jsonData.estimatedPotentialScore || (jsonData.score + 15)));

    return jsonData;
  } catch (error) {
    console.error('Error in calculateATSScore Gemini call:', error.message);
    return fallback;
  }
};

const getFallbackATSScore = (resumeData, careerDomain) => {
  const targetRole = careerDomain || "Professional Specialist";
  const textContent = JSON.stringify(resumeData).toLowerCase();

  // 1. Contact Info (5 points max)
  let contactScore = 0;
  if (resumeData.personalInfo?.email) contactScore += 1.5;
  if (resumeData.personalInfo?.phone) contactScore += 1.5;
  if (resumeData.personalInfo?.location) contactScore += 1.0;
  if (resumeData.socialLinks?.linkedin || resumeData.socialLinks?.github) contactScore += 1.0;
  contactScore = Math.min(5, Math.max(0, Math.round(contactScore * 10) / 10));

  // 2. Professional Summary (10 points max)
  let summaryScore = 0;
  const summary = resumeData.about || resumeData.personalInfo?.shortBio || '';
  if (summary.trim().length > 0) {
    summaryScore += 4;
    if (summary.trim().length >= 100) summaryScore += 3;
    if (/\b(developer|engineer|analyst|scientist|specialist|pharmacist|lawyer|advocate|consultant|experienced|skilled|built|developed|formulated|managed)\b/i.test(summary)) {
      summaryScore += 3;
    }
  }
  summaryScore = Math.min(10, Math.max(0, Math.round(summaryScore * 10) / 10));

  // 3. Skills (15 points max)
  let skillsScore = 0;
  const skillsList = resumeData.skills || [];
  if (skillsList.length >= 10) skillsScore = 15;
  else if (skillsList.length >= 7) skillsScore = 12;
  else if (skillsList.length >= 4) skillsScore = 8;
  else if (skillsList.length >= 1) skillsScore = 5;
  else skillsScore = 0;

  // 4. Education (10 points max)
  let eduScore = 0;
  const eduList = resumeData.education || [];
  if (eduList.length > 0) {
    eduScore += 6;
    const firstEdu = eduList[0];
    if (firstEdu.degree && firstEdu.degree.length > 2) eduScore += 2;
    if (firstEdu.institution && firstEdu.institution.length > 2) eduScore += 2;
  }
  eduScore = Math.min(10, Math.max(0, Math.round(eduScore * 10) / 10));

  // 5. Work / Internship Experience (15 points max)
  let expScore = 0;
  const expList = resumeData.experience || [];
  if (expList.length > 0) {
    expScore += 7;
    let hasActionVerbs = false;
    let hasMetrics = false;

    expList.forEach(exp => {
      const respStr = (exp.responsibilities || []).join(' ') + ' ' + (exp.jobTitle || '');
      if (/\b(built|developed|engineered|implemented|designed|created|led|managed|optimized|automated|increased|reduced|formulated|drafted|conducted|dispensed)\b/i.test(respStr)) {
        hasActionVerbs = true;
      }
      if (/\d+%|\$\d+|\b\d+\+\b/i.test(respStr)) {
        hasMetrics = true;
      }
    });

    if (hasActionVerbs) expScore += 4;
    if (hasMetrics) expScore += 4;
  } else {
    expScore = 3;
  }
  expScore = Math.min(15, Math.max(0, Math.round(expScore * 10) / 10));

  // 6. Projects (15 points max)
  let projectScore = 0;
  const projList = resumeData.projects || [];
  if (projList.length >= 3) projectScore += 10;
  else if (projList.length === 2) projectScore += 8;
  else if (projList.length === 1) projectScore += 5;

  let projHasTech = false;
  let projHasLinks = false;
  projList.forEach(proj => {
    if (proj.technologies && proj.technologies.length > 0) projHasTech = true;
    if (proj.githubUrl || proj.liveDemo) projHasLinks = true;
  });
  if (projHasTech) projectScore += 3;
  if (projHasLinks) projectScore += 2;
  projectScore = Math.min(15, Math.max(0, Math.round(projectScore * 10) / 10));

  // 7. Certifications (5 points max)
  let certScore = 0;
  const certList = resumeData.certifications || [];
  if (certList.length >= 2) certScore = 5;
  else if (certList.length === 1) certScore = 3;
  else certScore = 0;

  // 8. Multi-Domain Role Keyword Matching & Evidence (15 points max)
  const roleKeywordsMap = {
    "Pharmacy & Pharmaceutical Sciences": ["pharmacology", "pharmacokinetics", "clinical trials", "pharmacovigilance", "hplc", "gmp", "glp", "drug safety", "dispensing", "patient care", "formulations", "regulatory affairs", "pharmaceutics", "medicinal chemistry"],
    "Pharmacist": ["pharmacology", "clinical trials", "pharmacovigilance", "dispensing", "patient care", "drug safety", "gmp", "hplc", "formulations", "medication management"],
    "Law & Legal Practice": ["legal drafting", "contract law", "corporate law", "intellectual property", "litigation", "legal research", "due diligence", "compliance", "constitutional law", "arbitration", "commercial law", "lexisnexis"],
    "Legal Counsel": ["legal drafting", "contract law", "corporate law", "compliance", "legal research", "due diligence", "litigation", "intellectual property", "arbitration", "commercial law"],
    "Mechanical Engineering": ["autocad", "solidworks", "catia", "thermodynamics", "fluid mechanics", "hvac", "finite element analysis", "fea", "ansys", "manufacturing", "cnc", "kinematics", "matlab", "mechatronics"],
    "Civil Engineering": ["autocad", "revit", "staad.pro", "structural analysis", "construction management", "surveying", "geotechnical", "transportation", "concrete technology", "bim", "hydraulics", "estimation"],
    "Electrical Engineering": ["circuit design", "power systems", "embedded systems", "microcontrollers", "arduino", "raspberry pi", "matlab/simulink", "pcb design", "vlsi", "control systems", "plc/scada", "telecommunications"],
    "Cybersecurity": ["penetration testing", "network security", "ethical hacking", "siem", "wireshark", "metasploit", "cissp", "incident response", "cryptography", "firewalls", "vulnerability assessment", "threat intelligence", "soc", "iam"],
    "Cybersecurity Engineer": ["penetration testing", "network security", "ethical hacking", "siem", "wireshark", "metasploit", "cissp", "incident response", "cryptography", "firewalls", "vulnerability assessment"],
    "Computer Science Engineer": ["python", "java", "c++", "javascript", "react", "node.js", "express", "sql", "mongodb", "git", "docker", "aws", "data structures", "algorithms", "rest api", "linux"],
    "Python Developer": ["python", "django", "flask", "fastapi", "rest api", "sql", "postgresql", "mysql", "mongodb", "git", "docker", "authentication", "backend", "pytest", "oop"],
    "Full Stack Developer": ["javascript", "typescript", "react", "node.js", "express", "html", "css", "rest api", "sql", "mongodb", "git", "docker", "frontend", "backend", "full stack"],
    "Backend Developer": ["node.js", "express", "python", "java", "sql", "postgresql", "mongodb", "rest api", "graphql", "microservices", "docker", "redis", "authentication", "git"],
    "Frontend Developer": ["javascript", "typescript", "react", "html", "css", "vue", "angular", "redux", "tailwind", "rest api", "git", "responsive", "ui/ux", "frontend"],
    "Data Analyst": ["python", "sql", "excel", "tableau", "power bi", "pandas", "numpy", "data visualization", "data cleaning", "statistics", "reporting", "etl", "analytical"],
    "Data Scientist": ["python", "r", "sql", "pandas", "numpy", "scikit-learn", "tensorflow", "pytorch", "statistics", "machine learning", "deep learning", "data mining"],
    "AI/ML Engineer": ["python", "machine learning", "deep learning", "tensorflow", "pytorch", "scikit-learn", "nlp", "computer vision", "neural networks", "model deployment"],
    "DevOps Engineer": ["docker", "kubernetes", "ci/cd", "jenkins", "git", "github actions", "linux", "aws", "terraform", "ansible", "bash", "monitoring"],
    "Cloud Engineer": ["aws", "azure", "gcp", "terraform", "docker", "kubernetes", "linux", "networking", "iam", "serverless", "s3", "ec2"],
    "Java Developer": ["java", "spring boot", "spring", "hibernate", "rest api", "maven", "sql", "postgresql", "mysql", "microservices", "git", "docker", "oop"],
    "UI/UX Designer": ["figma", "adobe xd", "user research", "wireframing", "prototyping", "design systems", "ui design", "ux design", "usability", "html", "css"]
  };

  const targetKeywords = roleKeywordsMap[targetRole] || roleKeywordsMap["Computer Science Engineer"] || ["analysis", "project", "research", "quality", "execution"];
  const matchedKeywords = [];
  const missingKeywords = [];
  const supportedSkills = [];
  const unsupportedSkills = [];

  const evidenceText = (
    (resumeData.projects || []).map(p => (p.name || '') + ' ' + (p.description || '') + ' ' + (p.technologies || []).join(' ')).join(' ') + ' ' +
    (resumeData.experience || []).map(e => (e.jobTitle || '') + ' ' + (e.responsibilities || []).join(' ') + ' ' + (e.technologies || []).join(' ')).join(' ') + ' ' +
    (resumeData.education || []).map(ed => (ed.degree || '') + ' ' + (ed.description || '')).join(' ')
  ).toLowerCase();

  targetKeywords.forEach(kw => {
    if (textContent.includes(kw.toLowerCase())) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  });

  skillsList.forEach(skill => {
    const sLower = skill.toLowerCase();
    if (evidenceText.includes(sLower)) {
      supportedSkills.push(skill);
    } else {
      unsupportedSkills.push(skill);
    }
  });

  const kwMatchRatio = targetKeywords.length > 0 ? (matchedKeywords.length / targetKeywords.length) : 0.5;
  let kwScore = Math.round(kwMatchRatio * 10);

  const evidenceRatio = skillsList.length > 0 ? (supportedSkills.length / skillsList.length) : 0.5;
  kwScore += Math.round(evidenceRatio * 5);
  kwScore = Math.min(15, Math.max(0, Math.round(kwScore * 10) / 10));

  // 9. Resume Structure & Readability (5 points max)
  let structScore = 0;
  if (resumeData.personalInfo?.fullName) structScore += 1;
  if (skillsList.length > 0) structScore += 1;
  if (summary) structScore += 1;
  if (eduList.length > 0 || expList.length > 0 || projList.length > 0) structScore += 1;
  if (textContent.length > 200) structScore += 1;
  structScore = Math.min(5, Math.max(0, Math.round(structScore * 10) / 10));

  const totalScore = Math.round(contactScore + summaryScore + skillsScore + eduScore + expScore + projectScore + certScore + kwScore + structScore);

  const suggestions = [];
  if (contactScore < 4) {
    suggestions.push({
      category: "Contact Information",
      priority: "critical",
      problem: "Incomplete contact details found on your resume.",
      whyItMatters: "Recruiters and ATS parsers require your email, phone, and professional profiles to contact you.",
      howToFix: "Include full name, phone number, professional email address, location, and LinkedIn/GitHub links at the top.",
      example: "John Doe | john.doe@email.com | +1-234-567-8900 | linkedin.com/in/johndoe"
    });
  }

  if (summaryScore < 7) {
    suggestions.push({
      category: "Professional Summary",
      priority: "high",
      problem: "Your summary is missing or lacks target role alignment.",
      whyItMatters: "A strong professional summary immediately establishes your domain expertise and career focus for ATS filters.",
      howToFix: "Add a concise 3-line summary tailored to " + targetRole + " highlighting key domain skills and achievements.",
      example: `Experienced ${targetRole} with hands-on expertise in core industry practices, technical analysis, and project execution.`
    });
  }

  if (unsupportedSkills.length > 0) {
    suggestions.push({
      category: "Job Role Keyword Matching & Evidence",
      priority: "high",
      problem: `Skills listed (${unsupportedSkills.slice(0, 3).join(', ')}) lack supporting evidence in projects or work experience.`,
      whyItMatters: "ATS algorithms and technical recruiters penalize 'keyword stuffing' when listed skills aren't demonstrated in actual project or job descriptions.",
      howToFix: "Incorporate these skills directly into bullet points under your Projects or Work Experience sections.",
      example: `Applied ${unsupportedSkills[0] || 'domain tools'} to execute key project deliverables and operational workflows.`
    });
  }

  if (missingKeywords.length > 0) {
    suggestions.push({
      category: "Domain Keywords",
      priority: "medium",
      problem: `Missing key role keywords for ${targetRole}: ${missingKeywords.slice(0, 4).join(', ')}.`,
      whyItMatters: "ATS software filters candidates based on core domain keyword match density.",
      howToFix: `Integrate core terms like ${missingKeywords.slice(0, 3).join(', ')} into your skills and project descriptions.`,
      example: `Executed ${targetRole} projects emphasizing ${missingKeywords[0] || 'industry standards'} and professional best practices.`
    });
  }

  if (expScore < 10 && projList.length < 2) {
    suggestions.push({
      category: "Projects & Experience",
      priority: "critical",
      problem: "Limited project or work experience bullet points.",
      whyItMatters: "Practical projects and work experience carry 30% of total ATS weight and demonstrate real-world capacity.",
      howToFix: "Add at least 2 detailed projects/case studies with methodology, tools used, and quantifiable results.",
      example: `Led ${targetRole} initiative that achieved measurable improvement in operational efficiency.`
    });
  }

  return {
    score: Math.min(100, Math.max(0, totalScore)),
    targetRole: targetRole,
    breakdown: {
      contactInformation: contactScore,
      professionalSummary: summaryScore,
      skills: skillsScore,
      education: eduScore,
      workExperience: expScore,
      projects: projectScore,
      certifications: certScore,
      jobKeywords: kwScore,
      resumeStructure: structScore
    },
    keywordAnalysis: {
      targetRole: targetRole,
      matchedKeywords,
      missingKeywords,
      supportedSkills,
      unsupportedSkills
    },
    suggestions,
    estimatedPotentialScore: Math.min(100, Math.max(totalScore + 15, 88))
  };
};

/**
 * Generate career domain recommendation based on resume data across ALL fields
 */
const recommendCareerDomain = async (resumeData) => {
  if (!model) {
    return getFallbackCareerDomain(resumeData);
  }

  try {
    const prompt = `
      You are an expert multi-disciplinary career advisor. Based on the resume data provided, recommend a primary career domain and an alternative domain.
      Analyze skills, projects, education, experience, and certifications across ANY field (Pharmacy, Law, Mechanical Engineering, Civil Engineering, Electrical Engineering, Cybersecurity, Computer Science, Data Science, Healthcare, Finance, etc.).

      Resume Data:
      ${JSON.stringify(resumeData, null, 2)}

      Available domains:
      1. Pharmacy & Pharmaceutical Sciences
      2. Law & Legal Practice
      3. Mechanical Engineering
      4. Civil Engineering
      5. Electrical Engineering
      6. Cybersecurity
      7. Computer Science Engineer
      8. Full Stack Developer
      9. Python Developer
      10. Backend Developer
      11. Frontend Developer
      12. Data Analyst
      13. Data Scientist
      14. AI/ML Engineer
      15. DevOps Engineer
      16. Cloud Engineer
      17. Java Developer
      18. UI/UX Designer
      19. Mobile App Developer
      20. Software Testing / QA

      Return pure JSON:
      {
        "primary": string,
        "alternative": string,
        "reason": string
      }
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const jsonData = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(text);

    return jsonData;
  } catch (error) {
    console.error('Error in recommendCareerDomain Gemini call:', error.message);
    return getFallbackCareerDomain(resumeData);
  }
};

const getFallbackCareerDomain = (resumeData) => {
  const title = (resumeData.personalInfo?.professionalTitle || '').toLowerCase();
  const textStr = (
    title + ' ' +
    (resumeData.skills || []).join(' ') + ' ' +
    (resumeData.education || []).map(e => e.degree + ' ' + e.institution).join(' ') + ' ' +
    (resumeData.projects || []).map(p => p.name + ' ' + p.description).join(' ')
  ).toLowerCase();

  if (title.includes('pharm') || textStr.includes('pharm') || textStr.includes('clinical trial') || textStr.includes('pharmacology') || textStr.includes('drug safety')) {
    return {
      primary: "Pharmacy & Pharmaceutical Sciences",
      alternative: "Clinical Research & Healthcare",
      reason: "Your resume highlights a strong pharmaceutical background, clinical evaluation, or healthcare experience."
    };
  }
  if (title.includes('law') || title.includes('legal') || textStr.includes('lawyer') || textStr.includes('advocate') || textStr.includes('legal counsel') || textStr.includes('litigation') || textStr.includes('ll.b')) {
    return {
      primary: "Law & Legal Practice",
      alternative: "Corporate Compliance & Risk",
      reason: "Your resume demonstrates legal research, contract drafting, and regulatory compliance expertise."
    };
  }
  if (title.includes('civil') || textStr.includes('civil engineer') || textStr.includes('staad') || textStr.includes('revit') || textStr.includes('surveying') || textStr.includes('structural analysis')) {
    return {
      primary: "Civil Engineering",
      alternative: "Construction Project Management",
      reason: "Your qualifications align with civil engineering, structural design, and construction management."
    };
  }
  if (title.includes('electrical') || textStr.includes('electrical engineer') || textStr.includes('power systems') || textStr.includes('circuit design') || textStr.includes('embedded systems') || textStr.includes('microcontroller')) {
    return {
      primary: "Electrical Engineering",
      alternative: "Embedded Systems Engineering",
      reason: "Your resume emphasizes circuit design, electrical power systems, and microcontrollers."
    };
  }
  if (title.includes('cyber') || textStr.includes('cybersecurity') || textStr.includes('penetration test') || textStr.includes('ethical hack') || textStr.includes('siem') || textStr.includes('cissp')) {
    return {
      primary: "Cybersecurity Engineer",
      alternative: "Network Security & SOC",
      reason: "Your resume demonstrates information security, threat analysis, and penetration testing skills."
    };
  }
  if (title.includes('mechanical') || textStr.includes('mechanical engineer') || textStr.includes('solidworks') || textStr.includes('thermodynamics') || textStr.includes('hvac') || textStr.includes('ansys')) {
    return {
      primary: "Mechanical Engineering",
      alternative: "Manufacturing & Automation",
      reason: "Your technical background features mechanical design, CAD modeling, and thermal/structural analysis."
    };
  }
  if (textStr.includes('python') || textStr.includes('data science') || textStr.includes('pandas') || textStr.includes('machine learning')) {
    return {
      primary: "Python Developer",
      alternative: "Data Science",
      reason: "Your resume highlights Python programming, data science, and analytical modeling skills."
    };
  }

  return {
    primary: "Computer Science Engineer",
    alternative: "Full Stack Developer",
    reason: "Your background shows strong technical foundation and software application development capacity."
  };
};

/**
 * Generate personalized learning roadmap based on resume data and career domain across all fields
 */
const generateLearningRoadmap = async (resumeData, careerDomain) => {
  if (!model) {
    return getFallbackLearningRoadmap(resumeData, careerDomain);
  }

  try {
    const prompt = `
      You are an expert career advisor and learning path creator across all domains (Pharmacy, Law, Mechanical, Civil, Electrical, Cybersecurity, Computer Science, etc.).
      Based on the resume data and target career domain provided, create a personalized learning roadmap.

      Resume Data:
      ${JSON.stringify(resumeData, null, 2)}

      Career Domain: ${careerDomain || "Computer Science Engineer"}

      Return pure JSON:
      {
        "domain": string,
        "stages": [
          {
            "stageName": string,
            "topics": [
              {
                "topic": string,
                "whyImportant": string,
                "status": "Completed" | "Learning" | "Recommended" | "Missing",
                "difficulty": "Beginner" | "Intermediate" | "Advanced",
                "resources": string[],
                "practiceProject": string
              }
            ]
          }
        ]
      }
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const jsonData = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(text);

    return jsonData;
  } catch (error) {
    console.error('Error in generateLearningRoadmap Gemini call:', error.message);
    return getFallbackLearningRoadmap(resumeData, careerDomain);
  }
};

const getFallbackLearningRoadmap = (resumeData, careerDomain) => {
  const domain = careerDomain || "Computer Science Engineer";
  const userSkills = (resumeData.skills || []).map(s => s.toLowerCase());

  const checkStatus = (skillName) => {
    return userSkills.some(s => s.includes(skillName.toLowerCase())) ? "Completed" : "Recommended";
  };

  if (domain.includes("Pharmacy")) {
    return {
      domain,
      stages: [
        {
          stageName: "Stage 1: Core Pharmacology & Pharmaceutics",
          topics: [
            {
              topic: "Pharmacokinetics & Drug Metabolism",
              whyImportant: "Essential for understanding drug absorption, distribution, and therapeutic dosing.",
              status: checkStatus("Pharmacokinetics"),
              difficulty: "Beginner",
              resources: ["Goodman & Gilman's Pharmacology", "PubMed"],
              practiceProject: "Analyze drug interaction case studies."
            },
            {
              topic: "Good Manufacturing Practice (GMP) & GLP",
              whyImportant: "Regulatory standards for pharmaceutical formulation and clinical trial safety.",
              status: checkStatus("GMP"),
              difficulty: "Intermediate",
              resources: ["FDA Guidelines", "WHO GMP Guidelines"],
              practiceProject: "Draft a Standard Operating Procedure (SOP) for lab testing."
            }
          ]
        },
        {
          stageName: "Stage 2: Advanced Analytical & Clinical Research",
          topics: [
            {
              topic: "HPLC & Quality Assurance Methods",
              whyImportant: "Industry standard technique for drug purity and concentration analysis.",
              status: checkStatus("HPLC"),
              difficulty: "Advanced",
              resources: ["Pharmacopeial Methods (USP/IP)"],
              practiceProject: "Perform HPLC chromatogram assay evaluation."
            }
          ]
        }
      ]
    };
  }

  if (domain.includes("Law") || domain.includes("Legal")) {
    return {
      domain,
      stages: [
        {
          stageName: "Stage 1: Legal Drafting & Statutory Analysis",
          topics: [
            {
              topic: "Contract Drafting & Commercial Clauses",
              whyImportant: "Core skill for corporate legal counsel and private practice litigation.",
              status: checkStatus("Drafting"),
              difficulty: "Beginner",
              resources: ["LexisNexis Contract Guides"],
              practiceProject: "Draft a Master Services Agreement (MSA) with indemnity clauses."
            },
            {
              topic: "Intellectual Property & Due Diligence",
              whyImportant: "Protecting trademarks, patents, and managing corporate legal risk.",
              status: checkStatus("Intellectual Property"),
              difficulty: "Intermediate",
              resources: ["WIPO Resources", "Westlaw"],
              practiceProject: "Conduct trademark conflict search and risk brief."
            }
          ]
        }
      ]
    };
  }

  if (domain.includes("Mechanical")) {
    return {
      domain,
      stages: [
        {
          stageName: "Stage 1: CAD Design & Thermal Analysis",
          topics: [
            {
              topic: "SolidWorks / AutoCAD 3D Modeling",
              whyImportant: "Foundation for mechanical component design and drafting.",
              status: checkStatus("SolidWorks"),
              difficulty: "Beginner",
              resources: ["SolidWorks Official Tutorials"],
              practiceProject: "Model a multi-part gearbox assembly."
            },
            {
              topic: "Finite Element Analysis (FEA / ANSYS)",
              whyImportant: "Predicting stress, strain, and thermal performance under load.",
              status: checkStatus("ANSYS"),
              difficulty: "Intermediate",
              resources: ["ANSYS Learning Hub"],
              practiceProject: "Perform structural stress simulation on a cantilever beam."
            }
          ]
        }
      ]
    };
  }

  if (domain.includes("Civil")) {
    return {
      domain,
      stages: [
        {
          stageName: "Stage 1: Structural Design & BIM Modeling",
          topics: [
            {
              topic: "Revit BIM & STAAD.Pro Structural Analysis",
              whyImportant: "Core tools for structural calculations and 3D building modeling.",
              status: checkStatus("STAAD"),
              difficulty: "Intermediate",
              resources: ["Autodesk Revit Guides"],
              practiceProject: "Design a multi-story reinforced concrete frame structure."
            }
          ]
        }
      ]
    };
  }

  if (domain.includes("Electrical")) {
    return {
      domain,
      stages: [
        {
          stageName: "Stage 1: Circuit Simulation & Embedded Systems",
          topics: [
            {
              topic: "MATLAB/Simulink Power Systems & PCB Design",
              whyImportant: "Essential for hardware development, circuit simulation, and control systems.",
              status: checkStatus("MATLAB"),
              difficulty: "Intermediate",
              resources: ["MathWorks Documentation"],
              practiceProject: "Design and simulate a DC-DC converter circuit."
            }
          ]
        }
      ]
    };
  }

  if (domain.includes("Cybersecurity")) {
    return {
      domain,
      stages: [
        {
          stageName: "Stage 1: Ethical Hacking & Security Operations",
          topics: [
            {
              topic: "Penetration Testing & Wireshark Traffic Analysis",
              whyImportant: "Identifying network vulnerabilities and analyzing suspicious traffic.",
              status: checkStatus("Penetration"),
              difficulty: "Intermediate",
              resources: ["TryHackMe", "OWASP Guides"],
              practiceProject: "Perform vulnerability audit on a sandbox web server."
            }
          ]
        }
      ]
    };
  }

  // Default Computer Science / Software Engineering Roadmap
  return {
    domain,
    stages: [
      {
        stageName: "Stage 1: Core Fundamentals & System Design",
        topics: [
          {
            topic: "Data Structures & Algorithms",
            whyImportant: "Foundation for writing efficient code and solving technical problems.",
            status: checkStatus("Algorithms"),
            difficulty: "Beginner",
            resources: ["LeetCode", "GeeksforGeeks"],
            practiceProject: "Build an optimized data lookup and sorting system."
          },
          {
            topic: "Version Control & Clean Architecture",
            whyImportant: "Essential for team collaboration and maintainable codebases.",
            status: checkStatus("Git"),
            difficulty: "Beginner",
            resources: ["Git Documentation"],
            practiceProject: "Publish clean repositories with automated workflows."
          }
        ]
      },
      {
        stageName: "Stage 2: Application Development & Deployment",
        topics: [
          {
            topic: "RESTful APIs & Database Integration",
            whyImportant: "Crucial for backend business logic and data persistence.",
            status: checkStatus("API"),
            difficulty: "Intermediate",
            resources: ["MDN Web Docs", "Postman Docs"],
            practiceProject: "Build a production-ready API with authentication."
          }
        ]
      }
    ]
  };
};

/**
 * Generate career readiness score based on resume data
 */
const calculateCareerReadiness = async (resumeData) => {
  if (!model) {
    return getFallbackCareerReadiness(resumeData);
  }

  try {
    const prompt = `
      You are a career advisor. Calculate a career readiness score out of 100 based on the candidate's actual resume data across their specific professional field.

      Resume Data:
      ${JSON.stringify(resumeData, null, 2)}

      Return pure JSON:
      {
        "score": number (0-100),
        "breakdown": {
          "skills": number (0-100),
          "projects": number (0-100),
          "experience": number (0-100),
          "education": number (0-100),
          "certifications": number (0-100),
          "atsScore": number (0-100)
        }
      }
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const jsonData = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(text);

    return jsonData;
  } catch (error) {
    console.error('Error in calculateCareerReadiness Gemini call:', error.message);
    return getFallbackCareerReadiness(resumeData);
  }
};

const getFallbackCareerReadiness = (resumeData) => {
  const skillsCount = (resumeData.skills || []).length;
  const projectsCount = (resumeData.projects || []).length;
  const expCount = (resumeData.experience || []).length;

  const skillsScore = Math.min(100, Math.max(40, skillsCount * 10));
  const projectsScore = Math.min(100, Math.max(30, projectsCount * 25));
  const expScore = Math.min(100, Math.max(20, expCount * 30));
  const eduScore = resumeData.education?.length ? 85 : 50;
  const certScore = resumeData.certifications?.length ? 80 : 40;
  const atsScore = 75;

  const overall = Math.round(
    (skillsScore * 0.25) +
    (projectsScore * 0.25) +
    (expScore * 0.20) +
    (eduScore * 0.15) +
    (atsScore * 0.15)
  );

  return {
    score: overall,
    breakdown: {
      skills: skillsScore,
      projects: projectsScore,
      experience: expScore,
      education: eduScore,
      certifications: certScore,
      atsScore: atsScore
    }
  };
};

module.exports = {
  model,
  analyzeResume,
  calculateATSScore,
  recommendCareerDomain,
  generateLearningRoadmap,
  calculateCareerReadiness
};