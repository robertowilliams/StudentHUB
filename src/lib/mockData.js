// Seed data used when VITE_USE_SUPABASE is not enabled.
// Shapes mirror the SQL schema in /supabase/schema.sql so the api/* modules
// can switch backends without touching components.

// NOTE: when Supabase auth is added, replace this with the session user.
export const currentUser = {
  id: "11111111-1111-1111-1111-111111111111",
  full_name: "You",
  initials: "U",
  avatar_color: "bg-blue-200 text-blue-800",
};

export const journeys = [
  {
    id: "journey_1",
    user_id: "user_me",
    title: "My Robot Career Journey",
    published: true,
    created_at: "2024-09-01T12:00:00Z",
  },
];

export const journeySteps = [
  {
    id: "step_1",
    journey_id: "journey_1",
    year: 2002,
    title: "Won Science Fair",
    description: "First place in regional science fair. Built a solar-powered water purifier that impressed the judges.",
    emoji: "🏆",
    color: "bg-violet-500",
    mediaUrl: "",
    link: "",
  },
  {
    id: "step_2",
    journey_id: "journey_1",
    year: 2004,
    title: "Won Math Competition",
    description: "State-level mathematics olympiad winner. Solved a famously unsolved local problem in under 10 minutes.",
    emoji: "🚀",
    color: "bg-indigo-500",
    mediaUrl: "",
    link: "",
  },
  {
    id: "step_3",
    journey_id: "journey_1",
    year: 2007,
    title: "My first robot",
    description: "Built my first autonomous robot from scratch using spare parts and a Raspberry Pi.",
    emoji: "🤖",
    color: "bg-emerald-500",
    mediaUrl: "https://media.giphy.com/media/3oEjI6SIIHBdRxXI40/giphy.gif",
    link: "https://github.com",
  },
  {
    id: "step_4",
    journey_id: "journey_1",
    year: 2011,
    title: "Won Best Robot",
    description: "National robotics championship — best design award. Our bot navigated a maze in record time.",
    emoji: "🏅",
    color: "bg-red-500",
    mediaUrl: "",
    link: "",
  },
];

// Friends of the current user
export const friends = [
  {
    id: "user_mj",
    full_name: "Marcus Johnson",
    initials: "MJ",
    avatar_color: "bg-violet-200 text-violet-800",
    headline: "Robotics @ MIT · IEEE chapter lead",
  },
  {
    id: "user_sc",
    full_name: "Sarah Chen",
    initials: "SC",
    avatar_color: "bg-pink-200 text-pink-800",
    headline: "ML researcher · NLP & fairness",
  },
  {
    id: "user_ps",
    full_name: "Priya Sharma",
    initials: "PS",
    avatar_color: "bg-amber-200 text-amber-800",
    headline: "Data scientist · writing on ethics in ML",
  },
];

// Published journeys belonging to friends
export const friendJourneys = [
  {
    id: "fjourney_1",
    user_id: "user_mj",
    title: "Robotics Path",
    published: true,
    created_at: "2024-10-01T10:00:00Z",
  },
  {
    id: "fjourney_2",
    user_id: "user_mj",
    title: "Academic Journey",
    published: true,
    created_at: "2024-11-01T10:00:00Z",
  },
  {
    id: "fjourney_3",
    user_id: "user_sc",
    title: "AI Research Road",
    published: true,
    created_at: "2024-10-15T10:00:00Z",
  },
  {
    id: "fjourney_4",
    user_id: "user_ps",
    title: "Data Science Journey",
    published: true,
    created_at: "2024-09-20T10:00:00Z",
  },
];

export const friendJourneySteps = [
  // Marcus - Robotics Path
  {
    id: "fs_1",
    journey_id: "fjourney_1",
    year: 2015,
    title: "Built first drone",
    description: "Assembled a quadcopter from scratch and wrote custom PID controllers.",
    emoji: "🚁",
    color: "bg-violet-500",
    mediaUrl: "",
    link: "",
  },
  {
    id: "fs_2",
    journey_id: "fjourney_1",
    year: 2018,
    title: "MIT Robotics Lab",
    description: "Joined the CSAIL robotics lab working on soft robotics and tactile sensing.",
    emoji: "🤖",
    color: "bg-indigo-500",
    mediaUrl: "https://media.giphy.com/media/l0HlNQ03J5JxX6lva/giphy.gif",
    link: "https://csail.mit.edu",
  },
  {
    id: "fs_3",
    journey_id: "fjourney_1",
    year: 2022,
    title: "IEEE Chapter Lead",
    description: "Elected chapter lead for MIT IEEE, organized 20+ workshops and competitions.",
    emoji: "🏆",
    color: "bg-emerald-500",
    mediaUrl: "",
    link: "",
  },
  // Marcus - Academic Journey
  {
    id: "fs_4",
    journey_id: "fjourney_2",
    year: 2019,
    title: "Started at MIT",
    description: "Began undergraduate studies in EECS at MIT on a full scholarship.",
    emoji: "🎓",
    color: "bg-sky-500",
    mediaUrl: "",
    link: "",
  },
  {
    id: "fs_5",
    journey_id: "fjourney_2",
    year: 2023,
    title: "Published first paper",
    description: "Co-authored a paper on adaptive control systems published in ICRA 2023.",
    emoji: "📚",
    color: "bg-amber-500",
    mediaUrl: "",
    link: "",
  },
  // Sarah - AI Research Road
  {
    id: "fs_6",
    journey_id: "fjourney_3",
    year: 2020,
    title: "First NLP project",
    description: "Built a sentiment analysis model achieving 91% accuracy on Twitter data.",
    emoji: "💡",
    color: "bg-pink-500",
    mediaUrl: "",
    link: "",
  },
  {
    id: "fs_7",
    journey_id: "fjourney_3",
    year: 2022,
    title: "Capstone on Transformers",
    description: "Capstone project on real-time sentiment analysis using BERT, achieving 94% accuracy.",
    emoji: "🧠",
    color: "bg-rose-500",
    mediaUrl: "https://media.giphy.com/media/3o7btPCcdNniyf0ArS/giphy.gif",
    link: "",
  },
  {
    id: "fs_8",
    journey_id: "fjourney_3",
    year: 2024,
    title: "PhD Acceptance",
    description: "Accepted into Stanford's AI PhD program, focusing on fairness in large language models.",
    emoji: "🎓",
    color: "bg-purple-500",
    mediaUrl: "",
    link: "",
  },
  // Priya - Data Science Journey
  {
    id: "fs_9",
    journey_id: "fjourney_4",
    year: 2019,
    title: "First Kaggle win",
    description: "Won a Kaggle competition on housing price prediction with an ensemble model.",
    emoji: "🏅",
    color: "bg-amber-500",
    mediaUrl: "",
    link: "",
  },
  {
    id: "fs_10",
    journey_id: "fjourney_4",
    year: 2021,
    title: "Ethics in ML blog",
    description: "Started a widely-read blog on fairness metrics and bias detection in ML models.",
    emoji: "📝",
    color: "bg-orange-500",
    mediaUrl: "",
    link: "https://medium.com",
  },
  {
    id: "fs_11",
    journey_id: "fjourney_4",
    year: 2023,
    title: "Senior Data Scientist",
    description: "Promoted to Senior Data Scientist at a top tech firm leading the fairness team.",
    emoji: "🚀",
    color: "bg-red-500",
    mediaUrl: "",
    link: "",
  },
];

export const posts = [
  {
    id: "post_1",
    author: {
      id: "user_mj",
      full_name: "Marcus Johnson",
      initials: "MJ",
      avatar_color: "bg-violet-200 text-violet-800",
    },
    created_at: daysAgo(11),
    content:
      "Excited to share that our IEEE robotics team placed 2nd at the national competition! 🤖 Our autonomous navigation system performed flawlessly under pressure. Nothing beats the feeling of seeing months of work come together.\n\nBig shoutout to the whole team!",
    likes: 2,
    liked_by_me: true,
    comments: 1,
  },
  {
    id: "post_2",
    author: {
      id: "user_mj",
      full_name: "Marcus Johnson",
      initials: "MJ",
      avatar_color: "bg-violet-200 text-violet-800",
    },
    created_at: daysAgo(11),
    content:
      "Just published a tutorial on building a Bluetooth mesh network with ESP32 modules. Perfect for smart home enthusiasts and IoT beginners! Check it out on my GitHub.\n\n#IoT #ESP32 #Tutorial",
    likes: 1,
    liked_by_me: true,
    comments: 1,
  },
  {
    id: "post_3",
    author: {
      id: "user_sc",
      full_name: "Sarah Chen",
      initials: "SC",
      avatar_color: "bg-pink-200 text-pink-800",
    },
    created_at: daysAgo(11),
    content:
      "Just finished my capstone project on real-time sentiment analysis using transformers! 🎉 The model achieves 94% accuracy on the benchmark dataset. Huge thanks to my advisor and teammates for the support. Paper submission coming soon!\n\n#NLP #MachineLearning #Capstone",
    likes: 3,
    liked_by_me: false,
    comments: 2,
  },
  {
    id: "post_4",
    author: {
      id: "user_ps",
      full_name: "Priya Sharma",
      initials: "PS",
      avatar_color: "bg-amber-200 text-amber-800",
    },
    created_at: daysAgo(11),
    content:
      "New blog post: 'Why Every ML Engineer Should Care About Fairness Metrics' 📊\n\nI break down the most common pitfalls in model evaluation and share practical techniques for detecting bias in your datasets. Link in my profile!\n\n#DataScience #Ethics #MachineLearning",
    likes: 3,
    liked_by_me: false,
    comments: 2,
  },
];

export const projects = [
  {
    id: "project_1",
    user_id: "user_me",
    title: "Autonomous Delivery Bot",
    description:
      "ROS2-based indoor delivery robot with SLAM and obstacle avoidance.",
    tags: ["ROS2", "Python", "SLAM"],
    cover_emoji: "🤖",
    updated_at: daysAgo(3),
  },
  {
    id: "project_2",
    user_id: "user_me",
    title: "Campus Events App",
    description:
      "React Native app that aggregates university club events with personalized recommendations.",
    tags: ["React Native", "Supabase"],
    cover_emoji: "🎓",
    updated_at: daysAgo(14),
  },
  {
    id: "project_3",
    user_id: "user_me",
    title: "Mesh IoT Sensors",
    description:
      "ESP32 mesh network of environmental sensors with a real-time dashboard.",
    tags: ["ESP32", "IoT", "MQTT"],
    cover_emoji: "📡",
    updated_at: daysAgo(28),
  },
];

export const discoverPeople = [
  {
    id: "user_mj",
    full_name: "Marcus Johnson",
    initials: "MJ",
    avatar_color: "bg-violet-200 text-violet-800",
    headline: "Robotics @ MIT · IEEE chapter lead",
    tags: ["Robotics", "IoT", "ESP32"],
  },
  {
    id: "user_sc",
    full_name: "Sarah Chen",
    initials: "SC",
    avatar_color: "bg-pink-200 text-pink-800",
    headline: "ML researcher · NLP & fairness",
    tags: ["NLP", "Transformers", "Capstone"],
  },
  {
    id: "user_ps",
    full_name: "Priya Sharma",
    initials: "PS",
    avatar_color: "bg-amber-200 text-amber-800",
    headline: "Data scientist · writing on ethics in ML",
    tags: ["DataScience", "Ethics"],
  },
  {
    id: "user_an",
    full_name: "Aiden Nakamura",
    initials: "AN",
    avatar_color: "bg-emerald-200 text-emerald-800",
    headline: "Full-stack dev · loves Postgres",
    tags: ["Supabase", "Postgres", "React"],
  },
];

export const profile = null; // user has not set up profile yet

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}
