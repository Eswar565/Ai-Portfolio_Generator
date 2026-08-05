/* ==========================================================================
   AI Career Portfolio - Dashboard Logic (Dashboard.js)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initGlobalThemeMode();
  DashboardApp.init();
});

function initGlobalThemeMode() {
  const savedMode = localStorage.getItem('theme-mode') || 'dark';
  applyGlobalThemeMode(savedMode);

  const toggleBtns = document.querySelectorAll('#nav-mode-toggle, #mode-toggle-btn');
  toggleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const isLight = document.body.classList.contains('light-mode');
      const newMode = isLight ? 'dark' : 'light';
      localStorage.setItem('theme-mode', newMode);
      applyGlobalThemeMode(newMode);
    });
  });
}

function applyGlobalThemeMode(mode) {
  if (mode === 'light') {
    document.body.classList.add('light-mode');
  } else {
    document.body.classList.remove('light-mode');
  }

  const toggleBtns = document.querySelectorAll('#nav-mode-toggle, #mode-toggle-btn');
  toggleBtns.forEach(btn => {
    const sun = btn.querySelector('.sun-icon');
    const moon = btn.querySelector('.moon-icon');
    if (mode === 'light') {
      if (sun) sun.style.display = 'none';
      if (moon) moon.style.display = 'inline-block';
      btn.setAttribute('title', 'Switch to Dark Mode');
    } else {
      if (sun) sun.style.display = 'inline-block';
      if (moon) moon.style.display = 'none';
      btn.setAttribute('title', 'Switch to Light Mode');
    }
  });
}

const DashboardApp = {
  resumeData: null,
  atsData: null,
  readinessData: null,
  roadmapData: null,
  selectedDomain: "Full Stack Development",
  selectedTheme: "midnight-purple",
  currentPortfolio: null,

  domainsList: [
    { name: "Pharmacy & Pharmaceutical Sciences", icon: "fa-prescription-bottle-medical" },
    { name: "Law & Legal Practice", icon: "fa-scale-balanced" },
    { name: "Mechanical Engineering", icon: "fa-gears" },
    { name: "Civil Engineering", icon: "fa-compass-drafting" },
    { name: "Electrical Engineering", icon: "fa-bolt" },
    { name: "Cybersecurity Engineer", icon: "fa-shield-halved" },
    { name: "Computer Science Engineer", icon: "fa-laptop-code" },
    { name: "Full Stack Developer", icon: "fa-layer-group" },
    { name: "Python Developer", icon: "fa-brands fa-python" },
    { name: "Backend Developer", icon: "fa-server" },
    { name: "Frontend Developer", icon: "fa-code" },
    { name: "Data Analyst", icon: "fa-chart-pie" },
    { name: "Data Scientist", icon: "fa-brain-circuit" },
    { name: "AI/ML Engineer", icon: "fa-robot" },
    { name: "DevOps Engineer", icon: "fa-infinity" },
    { name: "Cloud Engineer", icon: "fa-cloud" },
    { name: "Java Developer", icon: "fa-brands fa-java" },
    { name: "UI/UX Designer", icon: "fa-pen-ruler" },
    { name: "Mobile App Developer", icon: "fa-mobile-screen" },
    { name: "Software Testing / QA", icon: "fa-vial" }
  ],

  async init() {
    this.loadSessionData();
    this.setupTabs();
    this.setupChatbot();
    this.renderDomainCards();
    this.setupThemeSelector();

    if (this.resumeData) {
      await this.runAllAnalysis();
    } else {
      this.resumeData = this.getSampleResumeData();
      await this.runAllAnalysis();
    }
  },

  loadSessionData() {
    const raw = sessionStorage.getItem('currentResumeData');
    if (raw) {
      try {
        // Trust the parsed data from the backend directly — no overrides
        this.resumeData = JSON.parse(raw);
        const userName = this.resumeData.personalInfo?.fullName || 'Candidate';
        const welcomeEl = document.getElementById('user-welcome-name');
        if (welcomeEl) welcomeEl.innerHTML = `<i class="fa-solid fa-user-circle"></i> ${userName}`;
      } catch (e) {
        console.error("Failed to parse session resume data", e);
      }
    }
  },

  /**
   * Pass-through — education is now extracted correctly from the resume by the backend.
   * No hardcoded overrides: every resume type (CS, Pharmacy, Law, etc.) is handled by aiService.
   */
  normalizeResumeEducation(data) {
    return data;
  },

  async runAllAnalysis() {
    try {
      // 1. Calculate ATS Score
      const atsRes = await fetch('/api/resume/ats-score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeData: this.resumeData, careerDomain: this.selectedDomain })
      });
      this.atsData = await atsRes.json();
      this.renderATSStats();

      // 2. Calculate Career Readiness Score
      const readinessRes = await fetch('/api/resume/readiness', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeData: this.resumeData })
      });
      this.readinessData = await readinessRes.json();
      this.renderReadinessStats();

      // 3. Generate Learning Roadmap
      const roadmapRes = await fetch('/api/resume/roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeData: this.resumeData, careerDomain: this.selectedDomain })
      });
      this.roadmapData = await roadmapRes.json();
      this.renderRoadmap();

      // Update basic counts
      this.renderCounts();
    } catch (err) {
      console.error("Error during analysis:", err);
    }
  },

  renderATSStats() {
    if (!this.atsData) return;
    const score = this.atsData.score || 70;
    const circle = document.getElementById('ats-progress-circle');
    const scoreNum = document.getElementById('ats-score-num');
    const statusText = document.getElementById('ats-score-status');

    if (scoreNum) scoreNum.textContent = score;

    if (circle) {
      const radius = 40;
      const circumference = 2 * Math.PI * radius;
      const offset = circumference - (score / 100) * circumference;
      circle.style.strokeDasharray = `${circumference}`;
      circle.style.strokeDashoffset = `${offset}`;
    }

    if (statusText) {
      if (score >= 80) statusText.textContent = 'Excellent ATS Compatibility';
      else if (score >= 60) statusText.textContent = 'Good ATS Score — Room to Improve';
      else statusText.textContent = 'Requires Priority Improvements';
    }

    this.renderCategoryBreakdown();
    this.renderSuggestions();
  },

  renderReadinessStats() {
    if (!this.readinessData) return;
    const score = this.readinessData.score || 68;
    const circle = document.getElementById('readiness-progress-circle');
    const scoreNum = document.getElementById('readiness-score-num');
    const statusText = document.getElementById('readiness-status');

    if (scoreNum) scoreNum.textContent = score;

    if (circle) {
      const radius = 40;
      const circumference = 2 * Math.PI * radius;
      const offset = circumference - (score / 100) * circumference;
      circle.style.strokeDasharray = `${circumference}`;
      circle.style.strokeDashoffset = `${offset}`;
    }

    if (statusText) {
      statusText.textContent = score >= 75 ? 'High Industry Readiness' : 'Moderate Job Readiness';
    }
  },

  renderCategoryBreakdown() {
    const list = document.getElementById('overview-breakdown-list');
    const catGrid = document.getElementById('ats-category-details');
    if (!this.atsData || !this.atsData.breakdown) return;

    const breakdown = this.atsData.breakdown;
    const maxMap = {
      contactInformation: 5,
      professionalSummary: 10,
      skills: 15,
      education: 10,
      workExperience: 15,
      projects: 15,
      certifications: 5,
      jobKeywords: 15,
      resumeStructure: 5
    };

    const labelMap = {
      contactInformation: 'Contact Information',
      professionalSummary: 'Professional Summary',
      skills: 'Technical Skills',
      education: 'Education',
      workExperience: 'Work & Internship Experience',
      projects: 'Projects',
      certifications: 'Certifications',
      jobKeywords: 'Job-role Keyword Matching',
      resumeStructure: 'Resume Structure & Readability'
    };

    if (list) {
      list.innerHTML = Object.keys(breakdown).map(key => {
        const val = breakdown[key] || 0;
        const max = maxMap[key] || 10;
        const pct = Math.round((val / max) * 100);
        return `
          <div class="breakdown-item-bar">
            <div class="breakdown-item-header">
              <span>${labelMap[key] || key}</span>
              <span>${val} / ${max} pts</span>
            </div>
            <div class="progress-track">
              <div class="progress-bar-fill" style="width: ${pct}%;"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    if (catGrid) {
      catGrid.innerHTML = Object.keys(breakdown).map(key => {
        const val = breakdown[key] || 0;
        const max = maxMap[key] || 10;
        const pct = Math.round((val / max) * 100);
        return `
          <div class="category-card">
            <h4>
              <span>${labelMap[key] || key}</span>
              <span class="gradient-text">${val} / ${max}</span>
            </h4>
            <div class="progress-track mt-2">
              <div class="progress-bar-fill" style="width: ${pct}%;"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    this.renderKeywordAnalysis();
  },

  renderKeywordAnalysis() {
    const container = document.getElementById('ats-keyword-analysis-content');
    if (!container || !this.atsData) return;

    const kw = this.atsData.keywordAnalysis || {
      targetRole: this.selectedDomain,
      matchedKeywords: [],
      missingKeywords: [],
      supportedSkills: [],
      unsupportedSkills: []
    };

    container.innerHTML = `
      <div class="keyword-analysis-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; margin-top: 1rem;">
        <div class="glass-card p-3">
          <h5 class="text-emerald mb-2"><i class="fa-solid fa-circle-check"></i> Matched Role Keywords (${(kw.matchedKeywords || []).length})</h5>
          <div class="tags-flex" style="display:flex; flex-wrap:wrap; gap:0.4rem;">
            ${(kw.matchedKeywords || []).length > 0 ? (kw.matchedKeywords || []).map(k => `<span class="badge glow-emerald" style="font-size:0.8rem;">${k}</span>`).join('') : '<span class="text-muted font-sm">No matched keywords found</span>'}
          </div>
        </div>

        <div class="glass-card p-3">
          <h5 class="text-rose mb-2"><i class="fa-solid fa-circle-xmark"></i> Missing Role Keywords (${(kw.missingKeywords || []).length})</h5>
          <div class="tags-flex" style="display:flex; flex-wrap:wrap; gap:0.4rem;">
            ${(kw.missingKeywords || []).length > 0 ? (kw.missingKeywords || []).map(k => `<span class="badge" style="background:rgba(244,63,94,0.15); color:#f43f5e; font-size:0.8rem;">${k}</span>`).join('') : '<span class="text-emerald font-sm">All key domain keywords present!</span>'}
          </div>
        </div>

        <div class="glass-card p-3">
          <h5 class="text-purple mb-2"><i class="fa-solid fa-award"></i> Skills Supported by Evidence (${(kw.supportedSkills || []).length})</h5>
          <p class="text-muted font-xs mb-2">Verified in Projects or Work Experience bullet points</p>
          <div class="tags-flex" style="display:flex; flex-wrap:wrap; gap:0.4rem;">
            ${(kw.supportedSkills || []).length > 0 ? (kw.supportedSkills || []).map(s => `<span class="badge glow-purple" style="font-size:0.8rem;"><i class="fa-solid fa-check-double"></i> ${s}</span>`).join('') : '<span class="text-muted font-sm">No project evidence found yet</span>'}
          </div>
        </div>

        <div class="glass-card p-3">
          <h5 class="text-amber mb-2"><i class="fa-solid fa-triangle-exclamation"></i> Skills Needing Project Proof (${(kw.unsupportedSkills || []).length})</h5>
          <p class="text-muted font-xs mb-2">Listed in Skills section but missing in project/work descriptions</p>
          <div class="tags-flex" style="display:flex; flex-wrap:wrap; gap:0.4rem;">
            ${(kw.unsupportedSkills || []).length > 0 ? (kw.unsupportedSkills || []).map(s => `<span class="badge" style="background:rgba(245,158,11,0.15); color:#f59e0b; font-size:0.8rem;">${s}</span>`).join('') : '<span class="text-emerald font-sm">All listed skills have project proof!</span>'}
          </div>
        </div>
      </div>
    `;
  },

  renderSuggestions() {
    const overviewList = document.getElementById('overview-suggestions-list');
    const mainContainer = document.getElementById('suggestions-container');
    const curScoreEl = document.getElementById('current-score-val');
    const potScoreEl = document.getElementById('potential-score-val');

    if (!this.atsData) return;

    if (curScoreEl) curScoreEl.textContent = this.atsData.score || 72;
    if (potScoreEl) potScoreEl.textContent = this.atsData.estimatedPotentialScore || 88;

    const suggestions = this.atsData.suggestions || [];

    if (overviewList) {
      if (suggestions.length === 0) {
        overviewList.innerHTML = `<p class="text-muted">Your resume meets core ATS best practices! No critical issues found.</p>`;
      } else {
        overviewList.innerHTML = suggestions.slice(0, 3).map(s => `
          <div class="suggestion-card ${s.priority || 'medium'} mt-2">
            <div class="suggestion-header">
              <strong>${s.category || 'Resume Formatting'}</strong>
              <span class="suggestion-priority-tag ${s.priority || 'medium'}">${s.priority || 'Medium'}</span>
            </div>
            <p class="text-muted font-sm">${s.problem}</p>
          </div>
        `).join('');
      }
    }

    if (mainContainer) {
      if (suggestions.length === 0) {
        mainContainer.innerHTML = `
          <div class="card glass-card text-center py-5">
            <i class="fa-solid fa-circle-check text-emerald font-large mb-3"></i>
            <h3>Great Job! No High-Priority ATS Errors Found</h3>
            <p class="text-muted">Your resume formatted cleanly. You can proceed to launch your portfolio.</p>
          </div>
        `;
      } else {
        mainContainer.innerHTML = suggestions.map(s => `
          <div class="suggestion-card ${s.priority || 'medium'}">
            <div class="suggestion-header">
              <h4 class="m-0">${s.category || 'ATS Optimization'}</h4>
              <span class="suggestion-priority-tag ${s.priority || 'medium'}">${s.priority || 'Medium Priority'}</span>
            </div>

            <p><strong>Problem:</strong> ${s.problem}</p>
            <p class="text-muted mt-1"><strong>Why it matters:</strong> ${s.whyItMatters}</p>

            <div class="suggestion-box-content">
              <strong>How to fix:</strong> ${s.howToFix}
              ${s.example ? `<div class="example-box"><strong>Example:</strong> ${s.example}</div>` : ''}
            </div>
          </div>
        `).join('');
      }
    }
  },

  renderRoadmap() {
    const container = document.getElementById('roadmap-stages-container');
    const domainText = document.getElementById('roadmap-domain-name');

    if (domainText) domainText.textContent = this.selectedDomain;

    if (!container || !this.roadmapData || !this.roadmapData.stages) return;

    container.innerHTML = this.roadmapData.stages.map((stage, idx) => `
      <div class="stage-block">
        <h3 class="stage-title"><i class="fa-solid fa-layer-group"></i> ${stage.stageName || `Stage ${idx + 1}`}</h3>
        <div class="topics-grid">
          ${(stage.topics || []).map(t => `
            <div class="topic-card">
              <div>
                <div class="topic-header">
                  <span class="topic-name">${t.topic}</span>
                  <span class="status-badge-chip ${t.status || 'Recommended'}">${t.status || 'Recommended'}</span>
                </div>
                <p class="topic-why">${t.whyImportant || ''}</p>
              </div>
              <div class="topic-footer">
                <span class="practice-project-tag"><i class="fa-solid fa-code-fork"></i> Practice: ${t.practiceProject || 'Build a demo app'}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `).join('');
  },

  renderCounts() {
    const skillsCountEl = document.getElementById('skills-count');
    const missingEl = document.getElementById('missing-skills-count');
    const domainEl = document.getElementById('selected-domain-text');

    const skills = this.resumeData?.skills || [];
    if (skillsCountEl) skillsCountEl.textContent = skills.length;
    if (domainEl) domainEl.textContent = this.selectedDomain;

    let missingCount = 0;
    if (this.roadmapData && this.roadmapData.stages) {
      missingCount = this.roadmapData.stages.flatMap(s => s.topics || []).filter(t => t.status === 'Missing' || t.status === 'Recommended').length;
    }
    if (missingEl) missingEl.textContent = `${missingCount} Target Skills to Master`;
  },

  renderDomainCards() {
    const grid = document.getElementById('domains-grid');
    if (!grid) return;

    grid.innerHTML = this.domainsList.map(d => `
      <div class="domain-select-card ${d.name === this.selectedDomain ? 'selected' : ''}" data-domain="${d.name}">
        <div class="domain-icon"><i class="fa-solid ${d.icon}"></i></div>
        <div class="domain-name">${d.name}</div>
      </div>
    `).join('');

    grid.querySelectorAll('.domain-select-card').forEach(card => {
      card.addEventListener('click', async () => {
        grid.querySelectorAll('.domain-select-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        this.selectedDomain = card.dataset.domain;
        await this.runAllAnalysis();
      });
    });

    const recommendBtn = document.getElementById('ai-recommend-domain-btn');
    const resultBox = document.getElementById('ai-recommendation-result');

    if (recommendBtn) {
      recommendBtn.addEventListener('click', async () => {
        recommendBtn.disabled = true;
        recommendBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Analyzing Resume...`;

        try {
          const res = await fetch('/api/resume/career-domain', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ resumeData: this.resumeData })
          });

          const rec = await res.json();
          this.selectedDomain = rec.primary || "Full Stack Development";

          if (resultBox) {
            resultBox.innerHTML = `
              <div class="mt-3">
                <span class="badge glow-purple">Primary Match</span>
                <h4 class="gradient-text font-large mt-1">${rec.primary}</h4>
                <p class="text-muted mt-2">${rec.reason}</p>
                <div class="mt-2 text-dim font-sm">Alternative suggestion: <strong>${rec.alternative}</strong></div>
              </div>
            `;
            resultBox.classList.remove('hidden');
          }

          this.renderDomainCards();
          await this.runAllAnalysis();
        } catch (err) {
          console.error("Failed to get recommendation", err);
        } finally {
          recommendBtn.disabled = false;
          recommendBtn.innerHTML = `<i class="fa-solid fa-robot"></i> Recommend Domain`;
        }
      });
    }
  },

  setupTabs() {
    const tabs = document.querySelectorAll('.dashboard-tabs-nav .tab-btn[data-tab]');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        const target = tab.dataset.tab;
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        const activeContent = document.getElementById(`tab-${target}`);
        if (activeContent) activeContent.classList.add('active');
      });
    });

    const changeDomainBtn = document.getElementById('change-domain-btn');
    if (changeDomainBtn) {
      changeDomainBtn.addEventListener('click', () => {
        const domainTab = document.querySelector('[data-tab="domain"]');
        if (domainTab) domainTab.click();
      });
    }

    const modal = document.getElementById('generate-portfolio-modal');
    const closeModalBtn = document.getElementById('close-portfolio-modal');
    const generateBannerBtn = document.getElementById('generate-portfolio-banner-btn');

    if (generateBannerBtn && modal) {
      generateBannerBtn.addEventListener('click', () => {
        modal.classList.add('active');
      });
    }

    if (closeModalBtn && modal) {
      closeModalBtn.addEventListener('click', () => {
        modal.classList.remove('active');
      });
    }

    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('active');
        }
      });
    }
  },

  setupThemeSelector() {
    const themeCards = document.querySelectorAll('.theme-card');
    themeCards.forEach(card => {
      card.addEventListener('click', () => {
        themeCards.forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        this.selectedTheme = card.dataset.theme;
      });
    });

    const generateBtn = document.getElementById('final-generate-btn');
    const resultBox = document.getElementById('portfolio-url-result');
    const urlInput = document.getElementById('shareable-url-input');
    const copyBtn = document.getElementById('copy-url-btn');
    const viewBtn = document.getElementById('view-portfolio-btn');

    if (generateBtn) {
      generateBtn.addEventListener('click', async () => {
        generateBtn.disabled = true;
        generateBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Generating Portfolio...`;

        try {
          const payload = {
            theme: this.selectedTheme,
            personalInfo: this.resumeData.personalInfo,
            careerDomain: {
              selected: this.selectedDomain,
              recommended: this.selectedDomain,
              reason: "AI Analyzed Fit"
            },
            skills: this.resumeData.skills || [],
            projects: this.resumeData.projects || [],
            education: this.resumeData.education || [],
            experience: this.resumeData.experience || [],
            certifications: this.resumeData.certifications || [],
            languages: this.resumeData.languages || [],
            achievements: this.resumeData.achievements || [],
            atsAnalysis: this.atsData || {},
            careerReadiness: this.readinessData || {},
            learningRoadmap: this.roadmapData || {},
            socialLinks: this.resumeData.socialLinks || {},
            profilePhoto: this.resumeData.profilePhoto || null
          };

          const API_BASE = window.API_BASE_URL || '';
          const res = await fetch(`${API_BASE}/api/portfolio/create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });

          this.currentPortfolio = await res.json();
          sessionStorage.setItem('currentResumeData', JSON.stringify(this.currentPortfolio));
          localStorage.setItem('currentResumeData', JSON.stringify(this.currentPortfolio));
          const portfolioUrl = `${window.location.origin}/portfolio/${this.currentPortfolio.slug}`;

          if (urlInput) urlInput.value = portfolioUrl;
          if (viewBtn) viewBtn.href = `/portfolio/${this.currentPortfolio.slug}`;
          if (resultBox) resultBox.classList.remove('hidden');

          resultBox.scrollIntoView({ behavior: 'smooth' });
        } catch (err) {
          console.error("Failed to generate portfolio:", err);
        } finally {
          generateBtn.disabled = false;
          generateBtn.innerHTML = `<i class="fa-solid fa-rocket"></i> Generate & Save Portfolio Now`;
        }
      });
    }

    if (copyBtn && urlInput) {
      copyBtn.addEventListener('click', () => {
        urlInput.select();
        navigator.clipboard.writeText(urlInput.value);
        copyBtn.innerHTML = `<i class="fa-solid fa-check"></i> Copied!`;
        setTimeout(() => copyBtn.innerHTML = `<i class="fa-solid fa-copy"></i> Copy Link`, 2000);
      });
    }
  },

  setupChatbot() {
    const trigger = document.getElementById('chatbot-trigger');
    const windowEl = document.getElementById('chatbot-window');
    const closeBtn = document.getElementById('chatbot-close');
    const input = document.getElementById('chat-input');
    const sendBtn = document.getElementById('chat-send-btn');
    const messagesBox = document.getElementById('chat-messages');

    if (trigger && windowEl) {
      trigger.addEventListener('click', () => windowEl.classList.toggle('hidden'));
    }
    if (closeBtn && windowEl) {
      closeBtn.addEventListener('click', () => windowEl.classList.add('hidden'));
    }

    const sendMessage = async (userText) => {
      const msg = userText || input.value.trim();
      if (!msg) return;

      if (input) input.value = '';

      const userBubble = document.createElement('div');
      userBubble.className = 'chat-msg user';
      userBubble.innerHTML = `<div class="msg-bubble">${msg}</div>`;
      messagesBox.appendChild(userBubble);
      messagesBox.scrollTop = messagesBox.scrollHeight;

      const typingBubble = document.createElement('div');
      typingBubble.className = 'chat-msg bot';
      typingBubble.innerHTML = `<div class="msg-bubble"><i class="fa-solid fa-circle-notch fa-spin"></i> Career AI is thinking...</div>`;
      messagesBox.appendChild(typingBubble);
      messagesBox.scrollTop = messagesBox.scrollHeight;

      try {
        const contextPayload = {
          careerDomain: { selected: this.selectedDomain },
          atsAnalysis: this.atsData,
          skills: this.resumeData?.skills,
          personalInfo: this.resumeData?.personalInfo,
          projects: this.resumeData?.projects,
          learningRoadmap: this.roadmapData
        };

        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: msg, context: contextPayload })
        });

        const data = await res.json();
        typingBubble.remove();

        const botBubble = document.createElement('div');
        botBubble.className = 'chat-msg bot';
        
        let formattedMsg = data.message || "I'm here to guide your career path!";
        formattedMsg = formattedMsg.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

        botBubble.innerHTML = `<div class="msg-bubble">${formattedMsg}</div>`;
        messagesBox.appendChild(botBubble);
        messagesBox.scrollTop = messagesBox.scrollHeight;
      } catch (err) {
        typingBubble.remove();
        const errBubble = document.createElement('div');
        errBubble.className = 'chat-msg bot';
        errBubble.innerHTML = `<div class="msg-bubble text-rose">Sorry, I ran into an error. Please try again.</div>`;
        messagesBox.appendChild(errBubble);
      }
    };

    if (sendBtn) {
      sendBtn.addEventListener('click', () => sendMessage());
    }
    if (input) {
      input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
      });
    }

    document.querySelectorAll('.chat-quick-chips .chip-btn').forEach(chip => {
      chip.addEventListener('click', () => {
        if (windowEl.classList.contains('hidden')) {
          windowEl.classList.remove('hidden');
        }
        sendMessage(chip.dataset.prompt);
      });
    });
  },

  getSampleResumeData() {
    return {
      personalInfo: {
        fullName: "Eswar M S",
        professionalTitle: "Software Developer",
        email: "eswarms565@gmail.com",
        phone: "6379084809",
        location: "Chennai, TamilNadu",
        shortBio: "Software Developer with experience in developing and maintaining responsive web applications."
      },
      skills: ["Python", "JavaScript", "HTML5", "CSS3", "ReactJS", "Django", "Flask", "MySQL", "Git", "Machine Learning"],
      projects: [
        {
          name: "Sentify: Emotion Detection",
          description: "Developed a real-time emotion recognition system using CNN (Convolutional Neural Network) for facial expression classification. Implemented face detection using OpenCV Haar Cascade and emotion analysis using DeepFace. Classified emotions into Happy, Sad, Angry, Fear, Surprise, and Neutral states. Integrated Gemini AI to deliver personalized recommendations for activities, music, movies, and motivation based on detected emotions. Built a web-based application using Python, Flask, HTML, CSS, JavaScript. Optimized real-time processing latency to approximately 0.5–1.5 seconds per frame.",
          technologies: ["Python", "Flask", "OpenCV", "DeepFace", "CNN", "Gemini AI", "HTML", "CSS", "JavaScript"],
          githubUrl: "https://github.com/Eswar565/sentify",
          liveDemo: null
        },
        {
          name: "URL Phishing: Real-Time Network Traffic Analysis and Intrusion Detection",
          description: "Enhanced a machine learning–based phishing URL detection system capable of identifying malicious and legitimate websites by analyzing URL structures, domain-related features, and security indicators. Built a complete web application using Flask, integrating frontend and backend components to provide real-time URL prediction through an interactive and user-friendly interface. Performed data preprocessing, feature extraction, and model training using Python libraries such as Pandas, NumPy, and Scikit-learn to improve prediction accuracy and model performance. Implemented version control and project management using Git and GitHub.",
          technologies: ["Python", "Machine Learning", "Flask", "Pandas", "NumPy", "Scikit-learn", "Git", "HTML", "CSS", "JavaScript"],
          githubUrl: "https://github.com/Eswar565/URLphishing",
          liveDemo: null
        },
        {
          name: "AI-Portfolio Generator",
          description: "Developed an AI-powered portfolio generator that automatically creates professional portfolios from a user's resume and GitHub profile. Extracts skills, projects, education, experience, and profile information from uploaded resumes, eliminating the need for users to enter the same information manually. Integrates GitHub data and AI-generated content to create an attractive, personalized, and dynamically generated portfolio with an optional profile photo. Implemented version control and project management using GitHub.",
          technologies: ["Node.js", "Express", "JavaScript", "LLM", "API", "AI", "HTML", "CSS", "Python"],
          githubUrl: "https://github.com/Eswar565/AI-Portfolio-Generator",
          liveDemo: null
        }
      ],
      education: [
        {
          degree: "B.E. Computer Science Engineering",
          institution: "K.L.N. College of Engineering",
          location: "Madurai / Chennai",
          startYear: "2022",
          endYear: "2026",
          cgpa: "7.4/10",
          description: "Graduated with 7.4/10 GPA in Computer Science Engineering."
        }
      ],
      experience: [
        {
          jobTitle: "Software Developer",
          company: "VIAR1 Innovations",
          location: "Chennai, TamilNadu",
          startDate: "July 2026",
          endDate: "Present",
          employmentType: "Full-time",
          responsibilities: [
            "Develop and maintain responsive web applications, building intuitive user interfaces with modern JavaScript.",
            "Integrate front-end components with back-end Python services, ensuring seamless data flow and system stability.",
            "Design and optimize relational database queries using SQL to efficiently store and retrieve application data."
          ],
          technologies: ["JavaScript", "Python", "SQL"]
        },
        {
          jobTitle: "Web Development Intern",
          company: "FrontierWox Tech Private Limited",
          location: "Trichy, TamilNadu",
          startDate: "Oct 2025",
          endDate: "Nov 2025",
          employmentType: "Internship",
          responsibilities: [
            "Built and maintained responsive web applications using HTML, CSS, JavaScript, and modern web development concepts.",
            "Worked on frontend development, debugging, and improving user interface design for better user experience.",
            "Gained hands-on experience with Git, GitHub, project deployment, and collaborative development workflows."
          ],
          technologies: ["HTML", "CSS", "JavaScript", "Git"]
        }
      ],
      certifications: [
        "Python Full Stack Course",
        "AI Fundamentals: Foundations for Understanding AI (IBM SkillsBuild)"
      ],
      languages: [{ language: "English", proficiency: "Fluent" }],
      socialLinks: {
        linkedin: "https://www.linkedin.com/in/eswar-dev-/",
        github: "https://github.com/Eswar565"
      }
    };
  }
};
