export interface DigitalIndiaSetupItem {
  id: string;
  number: string;
  shortLabel: string;
  title: string;
  hindiSubtitle: string;
  tagline: string;
  description: string;
  image: string;
  imageAlt: string;
  imageFit: 'cover' | 'contain';
  idealFor: string[];
  whatsIncluded: string[];
  whatsappMessage: string;
}

export const DIGITAL_INDIA_HERO_IMAGE =
  '/assets/aistudio/1_-Tiyaso_638ae180.jpg';

export const DIGITAL_INDIA_SETUPS: DigitalIndiaSetupItem[] = [
  {
    id: 'setup-01',
    number: '01',
    shortLabel: 'Digital Classroom',
    title: 'Digital Classroom Setup for School, College & Coaching',
    hindiSubtitle: 'स्कूल, कॉलेज एवं कोचिंग के लिए कम्पलीट डिजिटल क्लासरूम सेटअप',
    tagline: 'Interactive 4K smart flat panel classroom engineered for hybrid and in-person learning.',
    description:
      'Transform traditional blackboards into engaging smart classrooms with complete hardware supply, wall mounting, electrical cabling, teaching software configuration, and faculty onboarding.',
    image: '/assets/aistudio/1_-Tiyaso_638ae180.jpg',
    imageAlt:
      'Modern digital classroom setup with teacher and students interacting on a large 4K smart flat panel',
    imageFit: 'cover',
    idealFor: ['Schools & Play Schools', 'Colleges & Universities', 'Coaching Institutes', 'Training Centres'],
    whatsIncluded: [
      '4K Interactive Flat Panel (65" / 75" / 86") with multi-touch writing',
      'Built-in Android / OPS Windows module with smart annotation & whiteboard apps',
      'Heavy-duty wall mount or movable stand with concealed cabling & power strip',
      'Audio soundbar / collar microphone integration for clear classroom acoustics',
      'Live lecture recording & screen-sharing software setup for hybrid classes',
      'On-site installation, calibration, faculty demo & post-setup support',
    ],
    whatsappMessage:
      'Hello TiyaSo Advisory, I want a quotation for 01. Digital Classroom Setup for School, College & Coaching.',
  },
  {
    id: 'setup-02',
    number: '02',
    shortLabel: 'Conference Room',
    title: 'Video Conference Room & Meeting Setup',
    hindiSubtitle: 'कॉर्पोरेट ऑफिस एवं संस्थानों के लिए वीडियो कॉन्फ्रेंस रूम / मीटिंग सेटअप',
    tagline: 'Boardroom-grade audio, video, and wireless presentation systems ready for instant calls.',
    description:
      'Equip executive boardrooms, government offices, and institutional meeting halls with crystal-clear conferencing cameras, tabletop beamforming microphones, large displays, and one-touch Zoom / Meet / Teams integration.',
    image: '/assets/aistudio/2_-_Tiyaso_meeting_room_6665ecef.jpg',
    imageAlt:
      'Corporate video conference meeting room setup with large display, PTZ camera bar, tabletop speakerphone, and remote participants',
    imageFit: 'cover',
    idealFor: ['Corporate Offices', 'Boardrooms & Huddle Rooms', 'Educational Administration', 'NGO & Institutional Halls'],
    whatsIncluded: [
      'Large-format 4K commercial display or interactive board with slim wall mount',
      'Auto-framing 4K PTZ / soundbar conferencing camera for crisp remote video',
      '360° tabletop speakerphone / ceiling mic array with echo cancellation',
      'Wireless presentation hub for laptop, tablet & smartphone screen casting',
      'Clean cable management, HDMI/USB room matrix & power backup routing',
      'End-to-end Zoom, Google Meet & Microsoft Teams room setup and staff training',
    ],
    whatsappMessage:
      'Hello TiyaSo Advisory, I want a quotation for 02. Video Conference Room / Meeting Setup.',
  },
  {
    id: 'setup-03',
    number: '03',
    shortLabel: 'Online Teaching Studio',
    title: 'Complete Digital Setup for Online Teaching & Video Creator',
    hindiSubtitle: 'ऑनलाइन टीचिंग और वीडियो क्रिएटर के लिए कम्पलीट डिजिटल स्टूडियो सेटअप',
    tagline: 'Turnkey broadcast-ready studio combining interactive teaching panel, PTZ camera, lighting, acoustics & audio.',
    description:
      'Launch high-retention live classes, YouTube lectures, and recorded courses from a dedicated studio room. Every visual, audio, lighting, server, and acoustic element is supplied, integrated, and tuned together.',
    image: '/src/assets/images/online_teaching_studio_setup_1797947918086.jpg',
    imageAlt:
      'Photorealistic online teaching and video creator studio featuring an Indian educator with wireless lapel mic beside a 4K interactive smart flat panel on a rolling stand, ceiling-mounted 4K PTZ camera, dual preview and live-chat monitors, all-in-one computer, acoustic wall panels, and studio ceiling lighting',
    imageFit: 'cover',
    idealFor: ['Online Educators & Coaching', 'YouTube & Course Creators', 'EdTech Platforms', 'Live Webinar Hosts'],
    whatsIncluded: [
      '4K Interactive Flat Panel with heavy-duty movable studio floor stand',
      '4K PTZ Tracking Camera with ceiling / tripod mount for sharp instructor framing',
      'Dual Monitoring Desk — Monitor 1 (Preview) & Monitor 2 (Live Chat feed)',
      'All-In-One PC / Streaming Server configured with OBS & broadcast presets',
      'Dual Wireless Microphone kit (transmitter & receiver) for noise-free voice',
      'Acoustic wall treatment panels & glare-free studio ceiling lighting installation',
    ],
    whatsappMessage:
      'Hello TiyaSo Advisory, I want a quotation for 03. Complete Digital Setup for Online Teaching & Video Creator Studio.',
  },
  {
    id: 'setup-04',
    number: '04',
    shortLabel: 'Digital Ad Board',
    title: 'Digital Advertising Board Setup',
    hindiSubtitle: 'मॉल, शोरूम, हॉस्पिटल एवं संस्थानों के लिए डिजिटल एडवरटाइजिंग बोर्ड',
    tagline: 'Commercial-grade vertical kiosks and wall-mounted signage displays with remote content control.',
    description:
      'Capture attention inside malls, retail showrooms, hospitals, banks, and campuses with vibrant commercial digital signage boards. Update offers, announcements, videos, and schedules remotely from one dashboard.',
    image: '/assets/aistudio/4_-_AdvertisingDisplay-Boards_by_tiyaso_12382312.jpg',
    imageAlt:
      'Free-standing vertical digital advertising display kiosk inside a modern shopping mall',
    imageFit: 'cover',
    idealFor: ['Shopping Malls & Retail', 'Hospitals & Clinics', 'Hotels & Restaurants', 'Schools, Banks & Showrooms'],
    whatsIncluded: [
      'Commercial-grade floor-standing A-frame / totemic kiosk or wall-mounted LED board',
      'High-brightness IPS display rated for continuous daily commercial operation',
      'Toughened anti-glare front glass & powder-coated metal enclosure',
      'Cloud / USB CMS player for scheduling images, reels, menus & ticker notices',
      'Wi-Fi / LAN networking, electrical setup & secure base anchoring',
      'On-site deployment, template layout walkthrough & maintenance guidance',
    ],
    whatsappMessage:
      'Hello TiyaSo Advisory, I want a quotation for 04. Digital Advertising Board Setup.',
  },
  {
    id: 'setup-05',
    number: '05',
    shortLabel: '3D Building Panel',
    title: '3D Advertisement Panel Setup for Building',
    hindiSubtitle: 'कमर्शियल बिल्डिंग एवं ब्रांडिंग के लिए 3D एडवरटाइजमेंट पैनल सेटअप',
    tagline: 'Landmark curved outdoor anamorphic LED facades engineered for maximum city-wide visibility.',
    description:
      'Turn commercial corners, plazas, and corporate towers into unmistakable city landmarks with weatherproof 3D anamorphic LED advertisement panels—covering structural engineering, fabrication, display mounting, calibration, and content playback.',
    image: '/assets/aistudio/5_-_3d_advertising_pannal_by_Tiyaso_5bd2a341.jpg',
    imageAlt:
      'Curved outdoor 3D anamorphic LED advertisement panel mounted on the corner facade of a commercial building',
    imageFit: 'cover',
    idealFor: ['Commercial Complexes & Malls', 'Corporate Headquarters', 'Real Estate & Builders', 'Outdoor Media & Transit Hubs'],
    whatsIncluded: [
      'Site structural survey, viewing-angle mapping & facade sizing blueprint',
      'Custom curved / flat L-shape weatherproof outdoor LED cabinets (IP65 rated)',
      'High-refresh, sunlight-readable LED modules built for 3D anamorphic visuals',
      'MS steel fabrication frame, heavy-duty anchoring & surge-protected power panel',
      'Media processor, fiber data link & remote playback controller configuration',
      '3D content specification guidance, commissioning test & AMC support option',
    ],
    whatsappMessage:
      'Hello TiyaSo Advisory, I want a quotation for 05. 3D Advertisement Panel Setup for Building.',
  },
  {
    id: 'setup-06',
    number: '06',
    shortLabel: 'Bulk Computer Lab',
    title: 'Bulk Computer Setup for Schools, Colleges, Offices & Training Centers',
    hindiSubtitle:
      'स्कूल, कॉलेज, ऑफिस एवं ट्रेनिंग सेंटर के लिए कम्पलीट बल्क कंप्यूटर लैब सेटअप',
    tagline:
      'Ready-to-use multi-seat computer labs and office IT floors with networking, power backup, desks & OS imaging.',
    description:
      'Deploy 10 to 200+ synchronized desktop or all-in-one computer workstations for school computer labs, college exam halls, corporate offices, and skill training centers—covering hardware supply, LAN networking, server rack setup, cabling, power backup, and bulk software configuration.',
    image: '/src/assets/images/bulk_computer_lab_setup_1797948185844.jpg',
    imageAlt:
      'Modern bulk computer lab and IT workstation setup for schools, colleges, offices, and training centers with parallel rows of desktop computers, ergonomic chairs, smart display, and glass-enclosed network server rack',
    imageFit: 'cover',
    idealFor: [
      'Schools & Computer Labs',
      'Colleges & Exam Centres',
      'Corporate Offices & BPOs',
      'Skill & Coaching Training Centres',
    ],
    whatsIncluded: [
      'Bulk desktop PC / All-In-One systems with slim monitors, keyboards & mice',
      'Modular computer lab desks, ergonomic seating & concealed power strip layout',
      'Structured Cat6 LAN cabling, managed switches, Wi-Fi router & server rack setup',
      'Central UPS / inverter power backup sizing & surge-protected floor wiring',
      'Bulk OS installation, MS Office / lab software imaging, antivirus & admin controls',
      'Front instructor desk, smart board linking, full testing & warranty/AMC support',
    ],
    whatsappMessage:
      'Hello TiyaSo Advisory, I want a quotation for 06. Bulk Computer Setup for Schools, Colleges, Offices & Training Centers.',
  },
];

export const DIGITAL_INDIA_PROCESS_STEPS = [
  {
    number: '01',
    title: 'Site Survey & Requirement Blueprint',
    description:
      'We inspect room dimensions, lighting, viewing distance, acoustics, power points, and building elevation to recommend the right screen size and hardware stack.',
  },
  {
    number: '02',
    title: 'Complete Supply, Fabrication & Installation',
    description:
      'Hardware, mounts, acoustic panels, lighting, structural frames, concealed cabling, and cloud CMS/streaming software are delivered and fitted by our team.',
  },
  {
    number: '03',
    title: 'Testing, Team Training & Support',
    description:
      'Every display, camera, mic, and controller is live-tested on site. Your faculty, staff, or marketing team gets hands-on training plus ongoing technical guidance.',
  },
];
