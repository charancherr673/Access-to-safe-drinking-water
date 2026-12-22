/**
 * AQUAGUARD Community Service Project
 * Feature 1: Raise & Track Water Complaints (Google Sheets + Local Fallback)
 * Feature 2: Offline-Ready Chatbot (JSON Knowledge Base + LocalStorage History)
 */
(function () {
  'use strict';

  /* =========================================================================
     CONFIGURATION
     Paste your deployed Google Apps Script Web App URL below after following
     the deployment steps in README.md. Leave empty ('') for local-only mode.
     ========================================================================= */
  const APPS_SCRIPT_URL = '';

  const STORAGE_COMPLAINTS_KEY = 'aquaguard_complaints_v1';
  const STORAGE_CHAT_KEY = 'aquaguard_chat_history_v1';

  /* =========================================================================
     UTILITIES
     ========================================================================= */
  function loadJSONStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveJSONStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* Storage quota or private mode; ignore gracefully */
    }
  }

  function formatTimestamp(isoString) {
    try {
      const d = new Date(isoString);
      return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return isoString;
    }
  }

  function formatTimeOnly(isoString) {
    try {
      return new Date(isoString).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return '';
    }
  }

  function generateComplaintId(existingList) {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const existingIds = new Set(existingList.map((item) => item.id));
    let candidate = '';
    do {
      const rand = Math.floor(1000 + Math.random() * 9000);
      candidate = `AQG-${yyyy}${mm}${dd}-${rand}`;
    } while (existingIds.has(candidate));
    return candidate;
  }

  /* =========================================================================
     FEATURE 1: RAISE & TRACK A COMPLAINT
     ========================================================================= */
  const complaintForm = document.getElementById('complaintForm');
  const nameInput = document.getElementById('complaintName');
  const mobileInput = document.getElementById('complaintMobile');
  const villageInput = document.getElementById('complaintVillage');
  const categorySelect = document.getElementById('complaintCategory');
  const descInput = document.getElementById('complaintDescription');
  const descCount = document.getElementById('descCount');
  const submitBtn = document.getElementById('submitComplaintBtn');
  const resetBtn = document.getElementById('resetComplaintBtn');
  const formFeedback = document.getElementById('formFeedback');

  const confirmationBox = document.getElementById('complaintConfirmation');
  const generatedIdEl = document.getElementById('generatedComplaintId');
  const confirmationNote = document.getElementById('confirmationNote');
  const confirmationSummary = document.getElementById('confirmationSummary');
  const copyIdBtn = document.getElementById('copyComplaintIdBtn');
  const trackNewIdBtn = document.getElementById('trackNewIdBtn');
  const submitAnotherBtn = document.getElementById('submitAnotherBtn');

  const trackForm = document.getElementById('trackForm');
  const trackInput = document.getElementById('trackComplaintId');
  const trackBtn = document.getElementById('trackComplaintBtn');
  const errorTrackId = document.getElementById('errorTrackId');
  const recentIdsWrap = document.getElementById('recentIdsWrap');
  const recentChips = document.getElementById('recentChips');
  const trackResult = document.getElementById('trackResult');
  const trackEmpty = document.getElementById('trackEmpty');
  const trackResultId = document.getElementById('trackResultId');
  const trackStatusBadge = document.getElementById('trackStatusBadge');
  const trackMeta = document.getElementById('trackMeta');

  let lastSubmittedId = '';

  function setFieldError(inputEl, errorElId, message) {
    const errorEl = document.getElementById(errorElId);
    const fieldWrap = inputEl.closest('.form-field');
    if (message) {
      fieldWrap.classList.add('invalid');
      inputEl.setAttribute('aria-invalid', 'true');
      errorEl.textContent = message;
    } else {
      fieldWrap.classList.remove('invalid');
      inputEl.removeAttribute('aria-invalid');
      errorEl.textContent = '';
    }
  }

  function showFormFeedback(message, isSuccess) {
    formFeedback.textContent = message;
    formFeedback.className = 'form-feedback' + (isSuccess ? ' success' : '');
    formFeedback.hidden = false;
  }

  function clearFormFeedback() {
    formFeedback.hidden = true;
    formFeedback.textContent = '';
  }

  function validateComplaintForm() {
    let valid = true;

    const fullName = nameInput.value.trim();
    if (fullName.length < 2) {
      setFieldError(nameInput, 'errorName', 'Please enter your full name (at least 2 characters).');
      valid = false;
    } else {
      setFieldError(nameInput, 'errorName', '');
    }

    const mobile = mobileInput.value.trim();
    if (!/^\d{10}$/.test(mobile)) {
      setFieldError(mobileInput, 'errorMobile', 'Please enter a valid 10-digit mobile number.');
      valid = false;
    } else {
      setFieldError(mobileInput, 'errorMobile', '');
    }

    const village = villageInput.value.trim();
    if (village.length < 2) {
      setFieldError(villageInput, 'errorVillage', 'Please enter your village name.');
      valid = false;
    } else {
      setFieldError(villageInput, 'errorVillage', '');
    }

    const category = categorySelect.value.trim();
    if (!category) {
      setFieldError(categorySelect, 'errorCategory', 'Please select a complaint category.');
      valid = false;
    } else {
      setFieldError(categorySelect, 'errorCategory', '');
    }

    const description = descInput.value.trim();
    if (description.length < 10) {
      setFieldError(descInput, 'errorDescription', 'Please describe the issue in at least 10 characters.');
      valid = false;
    } else {
      setFieldError(descInput, 'errorDescription', '');
    }

    return valid;
  }

  function saveComplaintLocally(complaint) {
    const list = loadJSONStorage(STORAGE_COMPLAINTS_KEY, []);
    const idx = list.findIndex((item) => item.id === complaint.id);
    if (idx >= 0) {
      list[idx] = complaint;
    } else {
      list.unshift(complaint);
    }
    saveJSONStorage(STORAGE_COMPLAINTS_KEY, list.slice(0, 30));
    renderRecentChips();
  }

  async function submitToGoogleSheets(complaint) {
    if (!APPS_SCRIPT_URL) {
      return { synced: false, reason: 'not-configured' };
    }
    const response = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        complaintId: complaint.id,
        fullName: complaint.fullName,
        mobile: complaint.mobile,
        village: complaint.village,
        category: complaint.category,
        description: complaint.description,
        submittedAt: complaint.submittedAt
      })
    });
    if (!response.ok) {
      throw new Error('Server returned status ' + response.status);
    }
    const data = await response.json();
    if (!data.success) {
      throw new Error(data.error || 'Submission failed');
    }
    return { synced: true, data };
  }

  async function fetchComplaintFromGoogleSheets(complaintId) {
    if (!APPS_SCRIPT_URL) return null;
    const url = `${APPS_SCRIPT_URL}?action=track&id=${encodeURIComponent(complaintId)}`;
    const response = await fetch(url, { method: 'GET' });
    if (!response.ok) {
      throw new Error('Unable to reach complaint server');
    }
    const data = await response.json();
    if (data.success && data.found && data.complaint) {
      return data.complaint;
    }
    return null;
  }

  function renderConfirmation(complaint, synced) {
    lastSubmittedId = complaint.id;
    generatedIdEl.textContent = complaint.id;
    confirmationNote.textContent = synced
      ? 'Your complaint has been saved to Google Sheets. Use your Complaint ID to track progress.'
      : 'Your complaint has been registered locally. Save your Complaint ID to track status on this device (connect Google Apps Script URL in js/features.js for cloud sync).';

    confirmationSummary.innerHTML = '';
    const rows = [
      ['Name', complaint.fullName],
      ['Village', complaint.village],
      ['Category', complaint.category],
      ['Status', complaint.status],
      ['Submitted', formatTimestamp(complaint.submittedAt)]
    ];
    rows.forEach(([label, val]) => {
      const row = document.createElement('div');
      const k = document.createElement('span');
      const v = document.createElement('strong');
      k.textContent = label;
      v.textContent = val;
      row.append(k, v);
      confirmationSummary.appendChild(row);
    });

    complaintForm.hidden = true;
    confirmationBox.hidden = false;
  }

  function renderTrackResult(complaint) {
    trackEmpty.hidden = true;
    trackResult.hidden = false;
    trackResultId.textContent = complaint.id;

    const status = complaint.status || 'Pending';
    const normalized = status.toLowerCase();
    trackStatusBadge.textContent = status;
    trackStatusBadge.className = 'status-badge ' + (
      normalized === 'resolved' ? 'resolved' :
      normalized === 'in progress' ? 'in-progress' : 'pending'
    );

    const steps = ['Pending', 'In Progress', 'Resolved'];
    const activeIdx = Math.max(0, steps.findIndex((s) => s.toLowerCase() === normalized));
    const stepEls = trackResult.querySelectorAll('.step');
    const lineEls = trackResult.querySelectorAll('.step-line');

    stepEls.forEach((el, idx) => {
      el.classList.remove('done', 'active');
      if (idx < activeIdx) el.classList.add('done');
      else if (idx === activeIdx) el.classList.add('active');
    });
    lineEls.forEach((line, idx) => {
      line.classList.toggle('filled', idx < activeIdx);
    });

    trackMeta.innerHTML = '';
    const details = [
      ['Name', complaint.fullName],
      ['Village', complaint.village],
      ['Category', complaint.category],
      ['Submitted', formatTimestamp(complaint.submittedAt)],
      ['Description', complaint.description]
    ];
    details.forEach(([label, val]) => {
      const wrap = document.createElement('div');
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = val || '—';
      wrap.append(dt, dd);
      trackMeta.appendChild(wrap);
    });
  }

  function renderRecentChips() {
    const list = loadJSONStorage(STORAGE_COMPLAINTS_KEY, []);
    recentChips.innerHTML = '';
    if (!list.length) {
      recentIdsWrap.hidden = true;
      return;
    }
    recentIdsWrap.hidden = false;
    list.slice(0, 4).forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'recent-chip';
      btn.textContent = item.id;
      btn.addEventListener('click', () => {
        trackInput.value = item.id;
        performTrackLookup(item.id);
      });
      recentChips.appendChild(btn);
    });
  }

  async function performTrackLookup(rawId) {
    const id = rawId.trim().toUpperCase();
    setFieldError(trackInput, 'errorTrackId', '');
    if (!id) {
      setFieldError(trackInput, 'errorTrackId', 'Please enter a Complaint ID.');
      return;
    }

    trackBtn.disabled = true;
    trackBtn.textContent = 'Checking...';

    try {
      let found = null;
      if (APPS_SCRIPT_URL) {
        try {
          found = await fetchComplaintFromGoogleSheets(id);
        } catch (err) {
          /* Fallback to local storage if offline */
        }
      }

      if (!found) {
        const localList = loadJSONStorage(STORAGE_COMPLAINTS_KEY, []);
        found = localList.find((item) => item.id.toUpperCase() === id) || null;
      }

      if (found) {
        renderTrackResult(found);
      } else {
        trackResult.hidden = true;
        trackEmpty.hidden = false;
        setFieldError(trackInput, 'errorTrackId', `No complaint found with ID "${id}".`);
      }
    } finally {
      trackBtn.disabled = false;
      trackBtn.textContent = 'Track';
    }
  }

  if (complaintForm) {
    mobileInput.addEventListener('input', () => {
      mobileInput.value = mobileInput.value.replace(/\D/g, '').slice(0, 10);
      setFieldError(mobileInput, 'errorMobile', '');
    });

    nameInput.addEventListener('input', () => setFieldError(nameInput, 'errorName', ''));
    villageInput.addEventListener('input', () => setFieldError(villageInput, 'errorVillage', ''));
    categorySelect.addEventListener('change', () => setFieldError(categorySelect, 'errorCategory', ''));
    descInput.addEventListener('input', () => {
      descCount.textContent = `${descInput.value.length} / 500`;
      setFieldError(descInput, 'errorDescription', '');
    });

    resetBtn.addEventListener('click', () => {
      clearFormFeedback();
      descCount.textContent = '0 / 500';
      [
        [nameInput, 'errorName'],
        [mobileInput, 'errorMobile'],
        [villageInput, 'errorVillage'],
        [categorySelect, 'errorCategory'],
        [descInput, 'errorDescription']
      ].forEach(([el, errId]) => setFieldError(el, errId, ''));
    });

    complaintForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearFormFeedback();
      if (!validateComplaintForm()) return;

      const existing = loadJSONStorage(STORAGE_COMPLAINTS_KEY, []);
      const complaint = {
        id: generateComplaintId(existing),
        fullName: nameInput.value.trim(),
        mobile: mobileInput.value.trim(),
        village: villageInput.value.trim(),
        category: categorySelect.value.trim(),
        description: descInput.value.trim(),
        status: 'Pending',
        submittedAt: new Date().toISOString()
      };

      submitBtn.disabled = true;
      submitBtn.querySelector('.btn-label').textContent = 'Submitting...';

      let synced = false;
      try {
        const res = await submitToGoogleSheets(complaint);
        synced = res.synced;
      } catch (err) {
        synced = false;
        showFormFeedback('Cloud sync is currently unavailable; your complaint was saved locally on this device.', false);
      } finally {
        saveComplaintLocally(complaint);
        renderConfirmation(complaint, synced);
        submitBtn.disabled = false;
        submitBtn.querySelector('.btn-label').textContent = 'Submit Complaint';
      }
    });

    copyIdBtn.addEventListener('click', async () => {
      const idText = generatedIdEl.textContent;
      try {
        await navigator.clipboard.writeText(idText);
        copyIdBtn.textContent = 'Copied!';
        setTimeout(() => { copyIdBtn.textContent = 'Copy ID'; }, 1800);
      } catch (e) {
        copyIdBtn.textContent = idText;
      }
    });

    trackNewIdBtn.addEventListener('click', () => {
      if (!lastSubmittedId) return;
      trackInput.value = lastSubmittedId;
      performTrackLookup(lastSubmittedId);
      trackInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    submitAnotherBtn.addEventListener('click', () => {
      complaintForm.reset();
      descCount.textContent = '0 / 500';
      clearFormFeedback();
      confirmationBox.hidden = true;
      complaintForm.hidden = false;
      nameInput.focus();
    });

    trackForm.addEventListener('submit', (event) => {
      event.preventDefault();
      performTrackLookup(trackInput.value);
    });

    renderRecentChips();
  }

  /* =========================================================================
     FEATURE 2: OFFLINE CHATBOT
     ========================================================================= */
  const FALLBACK_KB = {
    welcomeMessage: 'Hello! I am the AQUAGUARD Assistant. I work completely offline and can help you with water safety, purification methods, conservation, contamination, water-related diseases, complaint registration, tracking, and AQUAGUARD project details.',
    suggestedQuestions: [
      'How do I check if water is safe?',
      'Best water purification methods?',
      'How to raise a complaint?',
      'How to track my complaint?',
      'Common water-related diseases?',
      'Water conservation tips',
      'About AQUAGUARD project'
    ],
    fallbackMessage: 'I can help with water safety, purification methods, conservation, contamination signs, water-related diseases, raising/tracking complaints, and AQUAGUARD project details. Try tapping one of the suggested questions below!',
    intents: [
      {
        id: 'greeting',
        keywords: ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening', 'namaste', 'help'],
        response: 'Hello! Welcome to AQUAGUARD Community Water Support. Ask me anything about safe drinking water, purification, conservation, diseases, or how to raise and track a water complaint.'
      },
      {
        id: 'thanks',
        keywords: ['thank', 'thanks', 'thank you', 'ok', 'okay', 'great', 'awesome'],
        response: 'You are welcome! Stay hydrated and help keep community water sources clean.'
      },
      {
        id: 'water_safety',
        keywords: ['safe', 'safety', 'check water', 'clean water', 'potable', 'tds', 'ph', 'drinking water', 'quality', 'test water'],
        response: 'Water Safety Guidelines:\n• Safe drinking water should be clear, colorless, odorless, and free from visible particles.\n• Ideal pH is 6.5–8.5 and recommended TDS is 50–300 mg/L (acceptable up to 500 mg/L).\n• Store water in clean, covered containers and use a clean ladle.\n• If water looks cloudy or smells foul, purify it before drinking or report it.'
      },
      {
        id: 'purification',
        keywords: ['purify', 'purification', 'boil', 'boiling', 'filter', 'ro', 'uv', 'chlorine', 'chlorination', 'sodis', 'treat water'],
        response: 'Common Water Purification Methods:\n1. Boiling: Rolling boil for 1–3 minutes kills bacteria, viruses, and parasites.\n2. Chlorination: Use safe chlorine tablets/drops in recommended doses.\n3. RO / UV / UF Filters: RO removes dissolved salts; UV neutralizes microbes; UF removes suspended solids.\n4. SODIS: Leave clear PET bottles in direct sunlight for 6+ hours.\n5. Ceramic/Sand Filtration: Removes turbidity before boiling.'
      },
      {
        id: 'conservation',
        keywords: ['conserve', 'conservation', 'save water', 'wastage', 'waste', 'rainwater', 'harvesting', 'tips', 'tap'],
        response: 'Water Conservation Tips:\n• Turn off public and household taps tightly after use.\n• Fix dripping taps and report leaking pipes immediately.\n• Practice rainwater harvesting to recharge groundwater.\n• Reuse clean rinse water for watering plants.'
      },
      {
        id: 'contamination',
        keywords: ['contamination', 'contaminated', 'dirty', 'polluted', 'pollution', 'smell', 'odor', 'color', 'rust', 'sewage', 'turbid', 'muddy'],
        response: 'Water Contamination Risks & Signs:\n• Causes: Leaking sewage lines, agricultural runoff, open dumping near wells/hand pumps, corroded pipes.\n• Signs: Muddy/yellowish color, foul smell, oily film, or metallic/bitter taste.\n• Action: Do not drink untreated; submit a "Water contamination" complaint in Section 09.'
      },
      {
        id: 'diseases',
        keywords: ['disease', 'diseases', 'sick', 'illness', 'cholera', 'typhoid', 'diarrhea', 'dysentery', 'hepatitis', 'jaundice', 'fluorosis', 'health'],
        response: 'Common Water-Related Diseases:\n• Cholera & Diarrhea: Cause dehydration; prevent with boiled water & handwashing.\n• Typhoid & Hepatitis A: Spread via sewage-contaminated water.\n• Dysentery & Fluorosis: Prevent by drinking safe/filtered water and keeping hand pump surroundings clean.'
      },
      {
        id: 'raise_complaint',
        keywords: ['raise', 'raise complaint', 'register', 'submit', 'report', 'file complaint', 'new complaint', 'leakage', 'unavailable'],
        response: 'How to Raise a Complaint:\n1. Go to Section 09 (Raise & Track a Water Complaint).\n2. Enter Full Name, 10-digit Mobile Number, and Village.\n3. Select a Category and describe the issue.\n4. Click "Submit Complaint" and save your unique Complaint ID (AQG-YYYYMMDD-XXXX).'
      },
      {
        id: 'track_complaint',
        keywords: ['track', 'track complaint', 'track my complaint', 'status', 'complaint status', 'pending', 'in progress', 'resolved', 'complaint id', 'check complaint', 'lookup'],
        response: 'How to Track Your Complaint:\n1. Open the "Track Complaint" panel in Section 09.\n2. Enter your Complaint ID (e.g., AQG-20261222-XXXX).\n3. Click "Track" to see if it is Pending, In Progress, or Resolved.'
      },
      {
        id: 'project_info',
        keywords: ['aquaguard', 'project', 'csp', 'rebala', 'village', 'student', 'sreecharan', 'guide', 'madeena', 'nellore', 'about', 'weeks'],
        response: 'About AQUAGUARD CSP Project:\n• Title: Access to Safe Drinking Water.\n• Location: Rebala Village, Buchireddypalem Mandal, SPSR Nellore District, AP.\n• Duration: 8 Weeks (01 June – 12 July 2026).\n• Student: Dhulipalla Sreecharan Kumar (Reg. No. 24JNA31027, AI Dept).\n• Faculty Guide: Ms. SK. Madeena, M.Tech.'
      }
    ]
  };

  const chatbotToggle = document.getElementById('chatbotToggle');
  const chatbotWindow = document.getElementById('chatbotWindow');
  const chatbotClose = document.getElementById('chatbotClose');
  const chatbotClear = document.getElementById('chatbotClear');
  const chatbotMessages = document.getElementById('chatbotMessages');
  const chatbotSuggestions = document.getElementById('chatbotSuggestions');
  const chatbotForm = document.getElementById('chatbotForm');
  const chatbotInput = document.getElementById('chatbotInput');

  let knowledgeBase = FALLBACK_KB;
  let chatHistory = [];

  async function loadKnowledgeBase() {
    try {
      const response = await fetch('data/chatbot-knowledge.json');
      if (response.ok) {
        const json = await response.json();
        if (json && Array.isArray(json.intents)) {
          knowledgeBase = json;
        }
      }
    } catch (e) {
      /* Use embedded FALLBACK_KB when offline or opened via file:// */
    }
  }

  function findBestResponse(userText) {
    const query = userText.toLowerCase().trim();
    if (!query) return knowledgeBase.fallbackMessage;

    let bestIntent = null;
    let bestScore = 0;

    knowledgeBase.intents.forEach((intent) => {
      let score = 0;
      intent.keywords.forEach((kw) => {
        const keyword = kw.toLowerCase();
        if (query === keyword) {
          score += 10;
        } else if (query.includes(keyword)) {
          score += keyword.includes(' ') ? 5 : 3;
        }
      });
      if (score > bestScore) {
        bestScore = score;
        bestIntent = intent;
      }
    });

    return bestIntent && bestScore > 0 ? bestIntent.response : knowledgeBase.fallbackMessage;
  }

  function appendMessageToDOM(sender, text, timeIso) {
    const bubble = document.createElement('div');
    bubble.className = `chat-msg ${sender}`;
    bubble.textContent = text;

    if (timeIso) {
      const timeEl = document.createElement('time');
      timeEl.textContent = formatTimeOnly(timeIso);
      bubble.appendChild(timeEl);
    }

    chatbotMessages.appendChild(bubble);
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
  }

  function addMessage(sender, text) {
    const entry = { sender, text, time: new Date().toISOString() };
    chatHistory.push(entry);
    saveJSONStorage(STORAGE_CHAT_KEY, chatHistory.slice(-50));
    appendMessageToDOM(sender, text, entry.time);
  }

  function showTypingIndicator() {
    const indicator = document.createElement('div');
    indicator.className = 'typing-indicator';
    indicator.id = 'chatTypingIndicator';
    indicator.setAttribute('aria-label', 'Assistant is typing');
    indicator.innerHTML = '<span></span><span></span><span></span>';
    chatbotMessages.appendChild(indicator);
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
  }

  function removeTypingIndicator() {
    const el = document.getElementById('chatTypingIndicator');
    if (el) el.remove();
  }

  function renderSuggestions() {
    chatbotSuggestions.innerHTML = '';
    (knowledgeBase.suggestedQuestions || []).forEach((q) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'suggestion-chip';
      chip.textContent = q;
      chip.addEventListener('click', () => handleUserMessage(q));
      chatbotSuggestions.appendChild(chip);
    });
  }

  function renderChatHistory() {
    chatbotMessages.innerHTML = '';
    chatHistory = loadJSONStorage(STORAGE_CHAT_KEY, []);
    if (!chatHistory.length) {
      addMessage('bot', knowledgeBase.welcomeMessage);
    } else {
      chatHistory.forEach((msg) => appendMessageToDOM(msg.sender, msg.text, msg.time));
    }
  }

  function handleUserMessage(rawText) {
    const text = rawText.trim();
    if (!text) return;

    addMessage('user', text);
    chatbotInput.value = '';
    showTypingIndicator();

    const reply = findBestResponse(text);
    setTimeout(() => {
      removeTypingIndicator();
      addMessage('bot', reply);
    }, 450);
  }

  function toggleChatbot(forceOpen) {
    const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : chatbotWindow.hidden;
    chatbotWindow.hidden = !shouldOpen;
    chatbotToggle.setAttribute('aria-expanded', String(shouldOpen));
    if (shouldOpen) {
      chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
      chatbotInput.focus();
    }
  }

  if (chatbotToggle && chatbotWindow) {
    chatbotToggle.addEventListener('click', () => toggleChatbot());
    chatbotClose.addEventListener('click', () => toggleChatbot(false));

    chatbotClear.addEventListener('click', () => {
      chatHistory = [];
      saveJSONStorage(STORAGE_CHAT_KEY, []);
      chatbotMessages.innerHTML = '';
      addMessage('bot', knowledgeBase.welcomeMessage);
    });

    chatbotForm.addEventListener('submit', (event) => {
      event.preventDefault();
      handleUserMessage(chatbotInput.value);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !chatbotWindow.hidden) {
        toggleChatbot(false);
      }
    });

    loadKnowledgeBase().then(() => {
      renderSuggestions();
      renderChatHistory();
    });
  }
})();
