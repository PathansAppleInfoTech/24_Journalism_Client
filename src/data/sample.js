
import { CATEGORIES } from './categories';

// --------------------------------------------------
// IMAGE HELPERS
// --------------------------------------------------

const img = (id, width = 1200) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;

const now = Date.now();
const ago = (hours) =>
  new Date(now - hours * 3600e3).toISOString();

const slugify = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const FALLBACK_IMAGE = img(
  'photo-1504711434969-e33886168f5c',
  900
);

// --------------------------------------------------
// CATEGORY IMAGES
// --------------------------------------------------

const CATEGORY_IMAGES = {
  Kerala: 'photo-1593693397690-362cb9666fc2',
  India: 'photo-1524492412937-b28074a5d7da',
  World: 'photo-1495020689067-958852a7765e',
  Politics: 'photo-1529107386315-e1a2ed48a620',
  Business: 'photo-1460925895917-afdab827c52f',
  Economy: 'photo-1611974789855-9c2a0a7236a3',
  Markets: 'photo-1611974789855-9c2a0a7236a3',
  Technology: 'photo-1518770660439-4636190af475',
  Science: 'photo-1532094349884-543bc11b234d',
  Health: 'photo-1505751172876-fa1923c5c528',
  Education: 'photo-1503676260728-1c00da094a0b',
  Sports: 'photo-1461896836934-ffe607ba8211',
  Cricket: 'photo-1531415074968-036ba1b575da',
  Football: 'photo-1522778119026-d647f0596c20',
  Entertainment: 'photo-1489599849927-2ee91cede3ba',
  Cinema: 'photo-1489599849927-2ee91cede3ba',
  Lifestyle: 'photo-1511988617509-a57c8a288659',
  Travel: 'photo-1469474968028-56623f02e42e',
  Environment: 'photo-1441974231531-c6227db76b6e',
  Agriculture: 'photo-1500382017468-9049fed747ef',
  Automobile: 'photo-1492144534655-ae79c964c9d7',
  Jobs: 'photo-1521737711867-e3b97375f902',
  Crime: 'photo-1453873531674-2151bcd01707',
  Gulf: 'photo-1512453979798-5ea266f8880c',
  Opinion: 'photo-1497366754035-f200968a6e72',
};

// --------------------------------------------------
// SAMPLE HEADLINES - 5 PER CATEGORY
// These are fictional demonstration headlines.
// --------------------------------------------------

const CATEGORY_HEADLINES = {
  Kerala: [
    'Kerala development projects enter a new phase across major districts',
    'Coastal communities call for stronger monsoon preparedness',
    'Tourism sector sees new opportunities for local entrepreneurs',
    'Public transport improvements planned across key Kerala cities',
    'Cultural festivals bring regional artists into the spotlight',
  ],

  India: [
    'India accelerates infrastructure development across major cities',
    'New education initiatives aim to expand learning opportunities',
    'Indian startups explore new opportunities in emerging markets',
    'Urban mobility becomes a priority for growing Indian cities',
    'National policy discussions focus on long-term development',
  ],

  World: [
    'Global leaders discuss cooperation on major international challenges',
    'International markets respond to changing economic conditions',
    'Technology transformation reshapes business across the world',
    'Global climate discussions bring environmental priorities forward',
    'International organisations highlight new development goals',
  ],

  Politics: [
    'Political leaders outline their priorities for the coming session',
    'Policy discussions focus on infrastructure and public services',
    'Regional political developments draw national attention',
    'Public representatives debate proposals for institutional reform',
    'Election preparations bring new conversations across constituencies',
  ],

  Business: [
    'Businesses explore new growth opportunities in emerging markets',
    'Small enterprises look towards digital transformation',
    'Industry leaders discuss innovation and investment priorities',
    'New business strategies reshape the competitive landscape',
    'Entrepreneurs identify fresh opportunities for expansion',
  ],

  Economy: [
    'Economic outlook draws attention as key indicators are reviewed',
    'Infrastructure investment remains central to growth discussions',
    'Consumer demand influences expectations across major sectors',
    'Employment opportunities become a focus of economic planning',
    'Policy decisions shape the outlook for economic development',
  ],

  Markets: [
    'Market participants watch key economic signals and developments',
    'Investors assess changing trends across major market sectors',
    'Market sentiment shifts as companies prepare earnings updates',
    'Global developments influence expectations in financial markets',
    'Analysts examine opportunities across emerging market segments',
  ],

  Technology: [
    'Artificial intelligence continues to transform everyday technology',
    'New digital innovations reshape the future of connected services',
    'Technology companies explore the next generation of computing',
    'Cybersecurity awareness becomes essential for digital businesses',
    'Emerging technology trends attract attention from global industries',
  ],

  Science: [
    'Scientific research opens new possibilities in modern medicine',
    'Researchers explore innovative approaches to renewable energy',
    'New discoveries expand understanding of the natural world',
    'Space research continues to inspire scientific innovation',
    'Laboratories explore technologies for a sustainable future',
  ],

  Health: [
    'Public health awareness remains a priority for communities',
    'Healthcare technology creates new opportunities for patient care',
    'Medical researchers explore advances in preventive healthcare',
    'Hospitals strengthen their focus on modern healthcare services',
    'Experts highlight the importance of everyday healthy habits',
  ],

  Education: [
    'Educational institutions explore new digital learning methods',
    'Students prepare for new opportunities in higher education',
    'Skill development programmes focus on future career needs',
    'Schools explore innovative approaches to classroom learning',
    'Education sector discusses technology and student development',
  ],

  Sports: [
    'Major sporting events bring athletes into the spotlight',
    'Teams prepare for an exciting season of competition',
    'Young athletes gain attention through impressive performances',
    'International sporting events attract global audiences',
    'Sports organisations focus on talent development programmes',
  ],

  Cricket: [
    'Cricket teams prepare for their upcoming international fixtures',
    'Young cricket talents attract attention with impressive performances',
    'Team strategies become a major talking point ahead of matches',
    'Domestic cricket competitions provide a platform for emerging players',
    'Cricket supporters look ahead to an exciting season',
  ],

  Football: [
    'Football clubs prepare for an important stage of the season',
    'Young footballers attract attention from major competitions',
    'Club managers review their strategies ahead of upcoming fixtures',
    'International football continues to attract worldwide attention',
    'Grassroots football programmes encourage young talent',
  ],

  Entertainment: [
    'Entertainment industry explores new digital content opportunities',
    'Popular performers prepare for upcoming projects and events',
    'Streaming platforms bring fresh content to global audiences',
    'Music and entertainment events attract growing audiences',
    'Creative industries explore new ways to connect with fans',
  ],

  Cinema: [
    'New film projects generate interest among cinema audiences',
    'Filmmakers explore fresh storytelling approaches for the big screen',
    'Regional cinema gains attention from wider audiences',
    'Upcoming movie releases create conversations among film enthusiasts',
    'Independent filmmakers explore new opportunities for distribution',
  ],

  Lifestyle: [
    'Modern lifestyle trends bring attention to balanced living',
    'Design and fashion trends influence everyday choices',
    'People explore new approaches to wellness and personal growth',
    'Home design ideas reflect changing lifestyle preferences',
    'Everyday experiences inspire new lifestyle conversations',
  ],

  Travel: [
    'Travel destinations attract visitors seeking new experiences',
    'Tourism businesses explore fresh opportunities for travellers',
    'Domestic travel gains attention among holiday planners',
    'Adventure destinations bring new experiences to travel enthusiasts',
    'Travel industry explores sustainable tourism initiatives',
  ],

  Environment: [
    'Environmental conservation remains a priority for local communities',
    'Renewable energy projects explore sustainable development',
    'Researchers highlight the importance of biodiversity protection',
    'Climate awareness encourages new environmental initiatives',
    'Communities explore practical approaches to waste reduction',
  ],

  Agriculture: [
    'Farmers explore modern techniques to improve agricultural productivity',
    'Agricultural technology creates new opportunities for rural communities',
    'Sustainable farming practices attract growing attention',
    'Food supply and market access remain important farming priorities',
    'New agricultural initiatives focus on farmer development',
  ],

  Automobile: [
    'Automobile manufacturers explore the future of electric mobility',
    'New vehicle technology transforms the driving experience',
    'Electric vehicles gain attention among modern car buyers',
    'Automobile companies focus on innovation and sustainability',
    'The future of mobility brings fresh industry opportunities',
  ],

  Jobs: [
    'Emerging industries create new opportunities for skilled professionals',
    'Job seekers explore changing requirements in the employment market',
    'Professional skill development becomes increasingly important',
    'Companies explore new approaches to talent recruitment',
    'Career opportunities expand across technology and service sectors',
  ],

  Crime: [
    'Public safety awareness remains an important community priority',
    'Authorities highlight the importance of digital fraud prevention',
    'Cybersecurity awareness helps protect people from online scams',
    'Community initiatives focus on public safety and awareness',
    'Legal awareness programmes encourage responsible digital behaviour',
  ],

  Gulf: [
    'Gulf countries explore new opportunities in regional development',
    'Business activity creates fresh opportunities across the Gulf',
    'Infrastructure projects remain a focus across Gulf cities',
    'Tourism and hospitality industries explore new growth opportunities',
    'Regional developments attract attention from expatriate communities',
  ],

  Opinion: [
    'Why responsible journalism matters in the digital information age',
    'The changing relationship between readers and news organisations',
    'How local communities can shape the future of development',
    'The importance of critical thinking in a digital world',
    'Why technology and human creativity should grow together',
  ],
};

// --------------------------------------------------
// GENERATE 5 ARTICLES FOR EVERY CATEGORY
// TOTAL: 25 CATEGORIES × 5 ARTICLES = 125 ARTICLES
// --------------------------------------------------

const SAMPLE_VIEW_COUNTS = [
  18420,
  12650,
  9140,
  6370,
  4210,
];

export const SAMPLE_ARTICLES = CATEGORIES.flatMap(
  (category, categoryIndex) => {
    const headlines = CATEGORY_HEADLINES[category] || [
      `Latest developments and important updates from ${category}`,
      `Key developments shaping the future of ${category}`,
      `New opportunities and changes across ${category}`,
      `Important updates readers should know about ${category}`,
      `A closer look at the latest trends in ${category}`,
    ];

    return headlines.map((title, storyIndex) => {
      const id = categoryIndex * 5 + storyIndex + 1;

      const hoursAgo =
        1 + categoryIndex * 4 + storyIndex * 2;

      const views =
        SAMPLE_VIEW_COUNTS[storyIndex] -
        categoryIndex * 83 +
        (categoryIndex % 4) * 127;

      const breaking =
        (category === 'Kerala' || category === 'India') &&
        storyIndex === 0;

      return {
        id,
        slug: `${slugify(category)}-${storyIndex + 1}-${slugify(title).slice(0, 35)}`,
        category,
        author: `${category} Desk`,
        published_at: ago(hoursAgo),
        featured_image: img(
          CATEGORY_IMAGES[category] ||
          'photo-1504711434969-e33886168f5c',
          storyIndex === 0 ? 1500 : 900
        ),

        title,

        excerpt:
          `A closer look at the latest developments, key updates and important stories shaping ${category}.`,

        // Demo analytics only. Not actual reader views.
        views: Math.max(350, views),

        // Used for testing the breaking news carousel.
        is_breaking: Boolean(breaking),
      };
    });
  }
).sort(
  (a, b) =>
    new Date(b.published_at) - new Date(a.published_at)
);

// --------------------------------------------------
// INSTAGRAM-STYLE STORIES
// --------------------------------------------------

const makeStory = (id, title, coverImage, slides) => ({
  id,
  title,
  cover: img(coverImage, 500),
  slides: slides.map(([image, caption]) => ({
    image: img(image, 1080),
    caption,
  })),
});

export const STORIES = [

  // Politics
  makeStory('s9', 'Politics', 'photo-1529107386315-e1a2ed48a620', [
    ['photo-1529107386315-e1a2ed48a620', 'Political developments shaping the nation'],
    ['photo-1529107386315-e1a2ed48a620', 'Important decisions and public policy updates'],
  ]),

  // Economy
  makeStory('s10', 'Economy', 'photo-1611974789855-9c2a0a7236a3', [
    ['photo-1611974789855-9c2a0a7236a3', 'Economic trends and developments to follow'],
    ['photo-1460925895917-afdab827c52f', 'Business activity and changing market conditions'],
  ]),

  // Markets
  makeStory('s11', 'Markets', 'photo-1460925895917-afdab827c52f', [
    ['photo-1460925895917-afdab827c52f', 'Financial markets and investment developments'],
    ['photo-1611974789855-9c2a0a7236a3', 'What investors are watching this week'],
  ]),

  // Science
  makeStory('s12', 'Science', 'photo-1532094349884-543bc11b234d', [
    ['photo-1532094349884-543bc11b234d', 'Discoveries expanding scientific knowledge'],
    ['photo-1518770660439-4636190af475', 'Innovation and research shaping tomorrow'],
  ]),

  // Health
  makeStory('s13', 'Health', 'photo-1505751172876-fa1923c5c528', [
    ['photo-1505751172876-fa1923c5c528', 'Healthcare developments and medical research'],
    ['photo-1532938911079-1b06ac7ceec7', 'The latest conversations in public health'],
  ]),

  // Education
  makeStory('s14', 'Education', 'photo-1503676260728-1c00da094a0b', [
    ['photo-1503676260728-1c00da094a0b', 'Education, learning and student development'],
    ['photo-1523240795612-9a054b0db644', 'New opportunities for the next generation'],
  ]),

  // Cricket
  makeStory('s15', 'Cricket', 'photo-1531415074968-036ba1b575da', [
    ['photo-1531415074968-036ba1b575da', 'Cricket updates, matches and team developments'],
    ['photo-1540747913346-19e32dc3e97e', 'The performances cricket fans are following'],
    ['photo-1517466787929-bc90951d0974', 'A closer look at the world of cricket'],
  ]),

  // Football
  makeStory('s16', 'Football', 'photo-1522778119026-d647f0596c20', [
    ['photo-1522778119026-d647f0596c20', 'Football news from around the world'],
    ['photo-1574629810360-7efbbe195018', 'Clubs, players and upcoming fixtures'],
  ]),

  // Cinema
  makeStory('s17', 'Cinema', 'photo-1489599849927-2ee91cede3ba', [
    ['photo-1489599849927-2ee91cede3ba', 'New films and cinema industry updates'],
    ['photo-1517604931442-7e0c8ed2963c', 'Reviews, releases and entertainment news'],
  ]),

  // Lifestyle
  makeStory('s18', 'Lifestyle', 'photo-1511988617509-a57c8a288659', [
    ['photo-1511988617509-a57c8a288659', 'Lifestyle trends and everyday inspiration'],
    ['photo-1490481651871-ab68de25d43d', 'Fashion, culture and modern living'],
  ]),

  // Travel
  makeStory('s19', 'Travel', 'photo-1469474968028-56623f02e42e', [
    ['photo-1469474968028-56623f02e42e', 'Explore beautiful destinations around the world'],
    ['photo-1476514525535-07fb3b4ae5f1', 'Travel inspiration for your next getaway'],
    ['photo-1500530855697-b586d89ba3ee', 'Discover new experiences and adventures'],
  ]),

  // Environment
  makeStory('s20', 'Environment', 'photo-1441974231531-c6227db76b6e', [
    ['photo-1441974231531-c6227db76b6e', 'Environmental stories and conservation updates'],
    ['photo-1470071459604-3b5ec3a7fe05', 'Exploring the future of our natural world'],
  ]),

  // Agriculture
  makeStory('s21', 'Agriculture', 'photo-1500382017468-9049fed747ef', [
    ['photo-1500382017468-9049fed747ef', 'Agriculture and farming developments'],
    ['photo-1499529112087-3cb3b73cec95', 'New opportunities for farming communities'],
  ]),

  // Automobile
  makeStory('s22', 'Automobile', 'photo-1492144534655-ae79c964c9d7', [
    ['photo-1492144534655-ae79c964c9d7', 'Automobile industry and vehicle updates'],
    ['photo-1503376780353-7e6692767b70', 'The future of mobility and modern cars'],
  ]),

  // Jobs
  makeStory('s23', 'Jobs & Careers', 'photo-1521737711867-e3b97375f902', [
    ['photo-1521737711867-e3b97375f902', 'Career opportunities and employment updates'],
    ['photo-1521791136064-7986c2920216', 'Skills and opportunities for professionals'],
  ]),

  // Crime
  makeStory('s24', 'Crime & Safety', 'photo-1453873531674-2151bcd01707', [
    ['photo-1453873531674-2151bcd01707', 'Crime prevention and public safety updates'],
    ['photo-1516321318423-f06f85e504b3', 'Digital safety and cybersecurity awareness'],
  ]),

  // Gulf
  makeStory('s25', 'Gulf News', 'photo-1512453979798-5ea266f8880c', [
    ['photo-1512453979798-5ea266f8880c', 'Latest developments across the Gulf region'],
    ['photo-1512632578888-169bbbc64f33', 'Business and community updates from the Gulf'],
    ['photo-1518684079-3c830dcef090', 'Stories and developments for Gulf expatriates'],
  ]),

  // Opinion
  makeStory('s26', 'Opinion', 'photo-1497366754035-f200968a6e72', [
    ['photo-1497366754035-f200968a6e72', 'Ideas, perspectives and informed discussions'],
    ['photo-1455390582262-044cdead277a', 'Thought-provoking views on current affairs'],
  ]),

];
export const ADVERTISEMENTS = [
  {
    id: 1,
    advertiser: 'TechSpace',
    title: 'Discover the Future of Technology',
    description: 'Explore the latest technology, gadgets and innovations.',
    image_url: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=85',
    alt_text: 'Modern laptop workspace',
    target_url: 'https://example.com',
    placement: 'homepage_banner',
    width: 1200,
    height: 300,
    is_active: true,
  },
  {
    id: 2,
    advertiser: 'Business Solutions',
    title: 'Grow Your Business',
    description: 'Explore professional business solutions.',
    image_url: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=600&q=85',
    alt_text: 'Modern professional office',
    target_url: 'https://example.com',
    placement: 'sidebar_rectangle',
    width: 300,
    height: 250,
    is_active: true,
  },
  {
    id: 3,
    advertiser: 'Travel World',
    title: 'Explore Beautiful Destinations',
    description: 'Discover your next travel destination.',
    image_url: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1200&q=85',
    alt_text: 'Beautiful mountain landscape',
    target_url: 'https://example.com',
    placement: 'article_inline',
    width: 1200,
    height: 300,
    is_active: true,
  },

  {
    id: 4,
    advertiser: 'Learning Hub',
    title: 'Learn Something New',
    description: 'Explore opportunities for learning and professional development.',
    image_url: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1200&q=85',
    alt_text: 'Student learning at a desk',
    target_url: 'https://example.com',
    placement: 'search_banner',
    width: 1200,
    height: 300,
    is_active: true,
  },

];
