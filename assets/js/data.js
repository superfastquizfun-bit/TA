/* DKSFQ Tech — shared content data (extracted from the original single-file build).
   Exposed on window so every page script can use it. */
window.SHIELD_PILLARS = {
      secure: {
        title: 'SECURE',
        color: '#22d3ee',
        desc: 'Encryption at every layer with strict access control and zero third-party data selling.'
      },
      private: {
        title: 'PRIVATE',
        color: '#c8ee6d',
        desc: 'Minimal data collection, reduced identity exposure, and NDA-backed confidentiality.'
      },
      reliable: {
        title: 'RELIABLE',
        color: '#22d3ee',
        desc: 'Clean, tested engineering built for steady daily operations across schools, shops, and teams.'
      },
      custom: {
        title: 'CUSTOM',
        color: '#22d3ee',
        desc: 'Tailored around your exact workflow—whether a full ERP, website, or wedding invite.'
      },
      innovative: {
        title: 'INNOVATIVE',
        color: '#c8ee6d',
        desc: 'Smart AI workflows, automated bots, and modern digital experiences that save real time.'
      },
      engineered: {
        title: 'ENGINEERED',
        color: '#818cf8',
        desc: 'Structured architecture, clean hosting, and long-term maintainability from day one.'
      }
    };

    window.PROCESS_STEPS = [
      {
        num: '01',
        title: 'Understand',
        short: 'Listen & map your exact goal.',
        detail: 'We start with a friendly, jargon-free conversation to understand your business, users, and constraints—whether you are launching a website, School ERP, or custom app.'
      },
      {
        num: '02',
        title: 'Architect',
        short: 'Plan structure, UI/UX & security.',
        detail: 'We design the screen flow, database blueprint, domain/hosting setup, and security model so you know the exact roadmap before coding starts.'
      },
      {
        num: '03',
        title: 'Build',
        short: 'Develop & share live previews.',
        detail: 'We engineer your platform in clean milestones and share live links along the way so you can test and give feedback early.'
      },
      {
        num: '04',
        title: 'Secure',
        short: 'Harden data, tokens & permissions.',
        detail: 'We verify login flows, token access, encryption, and edge cases so your users and data stay protected.'
      },
      {
        num: '05',
        title: 'Deliver',
        short: 'Launch, train & evolve.',
        detail: 'We deploy to production, train your staff or shop team in plain language, and stay available as your needs grow.'
      }
    ];

    window.PROJECTS = [
      {
        id: 'desira-chat',
        title: 'Desira Private Chat',
        category: 'privacy',
        badge: 'SELECTIVE · PRIVACY',
        accent: 'cyan',
        icon: 'message-square-lock',
        tags: ['E2E Encrypted', 'Low Metadata'],
        topic: 'Privacy & Security',
        summary: 'High-speed communication architecture designed around privacy, encryption, and reduced identity exposure.',
        audience: 'Privacy-conscious teams and security enthusiasts.',
        cta: 'View Architecture'
      },
      {
        id: 'data-secure',
        title: 'Data Secure System',
        category: 'privacy',
        badge: 'SELECTIVE · SECURITY',
        accent: 'cyan',
        icon: 'shield-check',
        tags: ['Zero-Knowledge', 'Isolated Storage'],
        topic: 'Privacy & Security',
        summary: 'Encryption-focused architecture built to isolate sensitive records and enforce strict data minimization.',
        audience: 'Organizations handling confidential or regulated data.',
        cta: 'View Architecture'
      },
      {
        id: 'ai-bots',
        title: 'Automated AI Bots',
        category: 'custom',
        badge: 'SELECTIVE · AI',
        accent: 'indigo',
        icon: 'bot',
        tags: ['Workflow Ops', '24/7 Routing'],
        topic: 'Custom Software',
        summary: 'Conversational and workflow bots that automate repetitive support, lead routing, and reporting tasks.',
        audience: 'Businesses eliminating manual operational work.',
        cta: 'View Details'
      },
      {
        id: 'camera-vision',
        title: 'Camera & Vision',
        category: 'custom',
        badge: 'SPECIALISED R&D',
        accent: 'indigo',
        icon: 'eye',
        tags: ['Computer Vision', 'Edge Processing'],
        topic: 'Custom Software',
        summary: 'Camera-based digital system work engineered for specialised real-world monitoring and vision needs.',
        audience: 'Operations teams with specialised hardware/vision workflows.',
        cta: 'View Details'
      },
      {
        id: 'ad-blocking',
        title: 'Ad-Blocking System',
        category: 'privacy',
        badge: 'UTILITY · PRIVACY',
        accent: 'cyan',
        icon: 'ban',
        tags: ['Tracker Shield', 'Web Utility'],
        topic: 'Privacy & Security',
        summary: 'Specialised web utility research focused on blocking intrusive trackers and unwanted advertising.',
        audience: 'Privacy advocates and clean-web environments.',
        cta: 'View Details'
      },
      {
        id: 'confidential',
        title: 'Confidential Projects',
        category: 'privacy',
        badge: 'NDA PROTECTED',
        accent: 'lime',
        icon: 'lock',
        tags: ['Private Build', 'NDA Only'],
        topic: 'Confidential Project',
        summary: 'Private client systems that remain offline from public portfolios due to strict confidentiality.',
        audience: 'Clients requiring NDA-backed private engineering.',
        cta: 'Discuss Confidentially'
      }
    ];

    const PROJECT_PREVIEWS = {
      'desira-chat': '<div class="mt-4 rounded-xl border border-cyan-400/20 bg-navy-950/90 p-3 text-[11px]"><div class="flex items-center justify-between text-cyan-300"><span class="font-bold">PRIVATE SESSION</span><span class="inline-flex items-center gap-1 text-emerald-400"><span class="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>E2E Active</span></div><p class="mt-1 text-slate-400">Zero-metadata handshake · Ephemeral keys</p></div>',
      'data-secure': '<div class="mt-4 rounded-xl border border-cyan-400/20 bg-navy-950/90 p-3 text-[11px]"><div class="flex items-center justify-between text-slate-300"><span>Encrypted Vault</span><span class="font-bold text-cyan-300">AES-256 + RBAC</span></div><div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10"><div class="h-full w-11/12 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-400"></div></div></div>',
      'ai-bots': '<div class="mt-4 rounded-xl border border-indigo-400/20 bg-navy-950/90 p-3 text-[11px]"><div class="flex items-center justify-between text-indigo-300 font-semibold"><span>Trigger</span><span>→</span><span>AI Router</span><span>→</span><span class="text-limebrand">Resolved</span></div><p class="mt-1 text-slate-400">Automated WhatsApp, Telegram &amp; sheet sync</p></div>',
      'camera-vision': '<div class="mt-4 rounded-xl border border-indigo-400/20 bg-navy-950/90 p-3 text-[11px]"><div class="flex items-center justify-between text-indigo-300"><span class="font-bold">FRAME STREAM</span><span>99.2% Match</span></div><p class="mt-1 text-slate-400">Edge detection · Token gate verification</p></div>',
      'ad-blocking': '<div class="mt-4 rounded-xl border border-cyan-400/20 bg-navy-950/90 p-3 text-[11px]"><div class="flex items-center justify-between text-slate-300"><span>Trackers Blocked</span><span class="font-bold text-cyan-300">DNS + Rule Engine</span></div><p class="mt-1 text-slate-400">Cleaner, faster page loads without clutter</p></div>',
      'confidential': '<div class="mt-4 rounded-xl border border-limebrand/25 bg-navy-950/90 p-3 text-[11px]"><div class="flex items-center justify-between text-limebrand"><span class="font-bold">NDA VAULT</span><span>Offline Archive</span></div><p class="mt-1 text-slate-400">Protected by mutual confidentiality from day one</p></div>'
    };

    window.FAQ_ITEMS = [
      {
        q: 'What kind of projects does DKSFQ Tech take on?',
        a: 'Everything from custom business software, websites, domains/hosting, and mobile-friendly apps to society token-access systems, digital wedding/greeting cards, School ERP, and Shop OS.'
      },
      {
        q: 'Can you improve or upgrade our existing website or software?',
        a: 'Yes. We regularly modernize slow websites, fix security gaps, add WhatsApp/Telegram or AI automation, and connect scattered spreadsheets into one clean system.'
      },
      {
        q: 'Do you work with small shops, schools, and individuals—not just big companies?',
        a: 'Absolutely. Shop OS is built specifically for local retail counters, School ERP is built for school principals and staff, and we also craft single-event digital wedding invites.'
      },
      {
        q: 'How are confidential or sensitive requirements handled?',
        a: 'Confidentiality is built into our workflow from message one. Private client systems stay off public portfolios, and we respect NDAs before any technical details are shared.'
      },
      {
        q: 'What happens after I submit my requirement or message on WhatsApp/Telegram?',
        a: 'We review your goal, ask a few simple clarifying questions, and share a clear roadmap with timeline and scope before writing any code.'
      }
    ];

    window.ERP_TABS = {
      fees: {
        title: 'Fee Collection & Principal Summary',
        rows: [
          ['Today Collected', '₹48,500 (32 receipts)'],
          ['Pending This Month', '₹1,12,000 (Auto-reminder sent)'],
          ['Digital Receipts', 'Instant WhatsApp / PDF']
        ]
      },
      attendance: {
        title: 'Daily Attendance & Timetable',
        rows: [
          ['Class 10-A Marked', '42 / 44 Present (9:05 AM)'],
          ['Absent Alerts', '2 Parent SMS/App notices sent'],
          ['Substitute Teacher', 'Assigned automatically']
        ]
      },
      parents: {
        title: 'Parent & Exam Updates',
        rows: [
          ['Homework & Circulars', 'Delivered in 1 tap'],
          ['Superfast Quiz Score', 'Synced to student profile'],
          ['Report Cards', 'Generated & downloadable']
        ]
      }
    };

    window.SHOP_CATALOG = [
      { id: 'rice', name: 'Basmati Rice 5kg', price: 420, stock: 18 },
      { id: 'oil', name: 'Cooking Oil 1L', price: 155, stock: 24 },
      { id: 'tea', name: 'Premium Tea 250g', price: 130, stock: 12 },
      { id: 'sugar', name: 'Sugar 1kg', price: 48, stock: 30 },
      { id: 'soap', name: 'Bath Soap Pack', price: 110, stock: 15 },
      { id: 'biscuit', name: 'Family Biscuits', price: 40, stock: 22 }
    ];

window.PROJECT_PREVIEWS = {
      'desira-chat': '<div class="mt-4 rounded-xl border border-cyan-400/20 bg-navy-950/90 p-3 text-[11px]"><div class="flex items-center justify-between text-cyan-300"><span class="font-bold">PRIVATE SESSION</span><span class="inline-flex items-center gap-1 text-emerald-400"><span class="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>E2E Active</span></div><p class="mt-1 text-slate-400">Zero-metadata handshake · Ephemeral keys</p></div>',
      'data-secure': '<div class="mt-4 rounded-xl border border-cyan-400/20 bg-navy-950/90 p-3 text-[11px]"><div class="flex items-center justify-between text-slate-300"><span>Encrypted Vault</span><span class="font-bold text-cyan-300">AES-256 + RBAC</span></div><div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10"><div class="h-full w-11/12 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-400"></div></div></div>',
      'ai-bots': '<div class="mt-4 rounded-xl border border-indigo-400/20 bg-navy-950/90 p-3 text-[11px]"><div class="flex items-center justify-between text-indigo-300 font-semibold"><span>Trigger</span><span>→</span><span>AI Router</span><span>→</span><span class="text-limebrand">Resolved</span></div><p class="mt-1 text-slate-400">Automated WhatsApp, Telegram &amp; sheet sync</p></div>',
      'camera-vision': '<div class="mt-4 rounded-xl border border-indigo-400/20 bg-navy-950/90 p-3 text-[11px]"><div class="flex items-center justify-between text-indigo-300"><span class="font-bold">FRAME STREAM</span><span>99.2% Match</span></div><p class="mt-1 text-slate-400">Edge detection · Token gate verification</p></div>',
      'ad-blocking': '<div class="mt-4 rounded-xl border border-cyan-400/20 bg-navy-950/90 p-3 text-[11px]"><div class="flex items-center justify-between text-slate-300"><span>Trackers Blocked</span><span class="font-bold text-cyan-300">DNS + Rule Engine</span></div><p class="mt-1 text-slate-400">Cleaner, faster page loads without clutter</p></div>',
      'confidential': '<div class="mt-4 rounded-xl border border-limebrand/25 bg-navy-950/90 p-3 text-[11px]"><div class="flex items-center justify-between text-limebrand"><span class="font-bold">NDA VAULT</span><span>Offline Archive</span></div><p class="mt-1 text-slate-400">Protected by mutual confidentiality from day one</p></div>'
    };

window.DKSFQ_DATA = {
  SHIELD_PILLARS: window.SHIELD_PILLARS,
  PROCESS_STEPS: window.PROCESS_STEPS,
  PROJECTS: window.PROJECTS,
  FAQ_ITEMS: window.FAQ_ITEMS,
  ERP_TABS: window.ERP_TABS,
  SHOP_CATALOG: window.SHOP_CATALOG,
  PROJECT_PREVIEWS: window.PROJECT_PREVIEWS
};
