const demoTimestamp = (daysAgo) => ({
  toMillis: () => Date.now() - daysAgo * 24 * 60 * 60 * 1000,
});

export const DEMO_MATERIALS = [
  {
    id: 'demo-material-dsa',
    title: 'Data Structures - Unit 4 Notes',
    description: 'Trees, graphs, traversal methods, and practice problems with worked examples.',
    contentType: 'url',
    contentUrl: 'https://www.gitam.edu/',
    uploaderName: 'Dr. Anitha Rao',
    createdAt: demoTimestamp(2),
  },
  {
    id: 'demo-material-dbms',
    title: 'DBMS Lecture Slides',
    description: 'Normalization, SQL joins, indexing, transactions, and ACID properties.',
    contentType: 'url',
    contentUrl: 'https://www.gitam.edu/',
    uploaderName: 'Prof. Rahul Verma',
    createdAt: demoTimestamp(5),
  },
  {
    id: 'demo-material-java',
    title: 'Java Programming Lab Manual',
    description: 'Object-oriented programming lab exercises and mini-project guidelines.',
    contentType: 'url',
    contentUrl: 'https://www.gitam.edu/',
    uploaderName: 'Ms. Sneha Patel',
    createdAt: demoTimestamp(8),
  },
];

export const DEMO_ASSIGNMENTS = [
  {
    id: 'demo-assignment-dbms',
    title: 'DBMS Mini Assignment',
    description: 'Create an ER diagram for a library management system and convert it into normalized tables.',
    subject: 'Database Management Systems',
    contentType: 'url',
    contentUrl: 'https://www.gitam.edu/',
    uploaderName: 'Prof. Rahul Verma',
    createdAt: demoTimestamp(1),
    deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'demo-assignment-dsa',
    title: 'Graph Algorithms Problem Set',
    description: 'Implement BFS and Dijkstra algorithms and submit a short complexity analysis.',
    subject: 'Data Structures and Algorithms',
    contentType: 'url',
    contentUrl: 'https://www.gitam.edu/',
    uploaderName: 'Dr. Anitha Rao',
    createdAt: demoTimestamp(4),
    deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'demo-assignment-java',
    title: 'Java OOP Case Study',
    description: 'Build a student course registration model using inheritance and polymorphism.',
    subject: 'Java Programming',
    contentType: 'url',
    contentUrl: 'https://www.gitam.edu/',
    uploaderName: 'Ms. Sneha Patel',
    createdAt: demoTimestamp(6),
    deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

export const DEMO_HACKATHONS = [
  {
    id: 'demo-hackathon-innovate',
    title: 'InnovateX 2026',
    description: 'A 24-hour hackathon for building technology solutions to real-world campus problems.',
    contentType: 'url',
    contentUrl: 'https://www.gitam.edu/',
    uploaderName: 'Innovation Council',
    createdAt: demoTimestamp(1),
  },
  {
    id: 'demo-hackathon-ai',
    title: 'AI Build Sprint',
    description: 'Create an AI-powered prototype in teams of 2-4 students. Beginner-friendly mentoring is available.',
    contentType: 'url',
    contentUrl: 'https://www.gitam.edu/',
    uploaderName: 'Department of CSE',
    createdAt: demoTimestamp(4),
  },
  {
    id: 'demo-hackathon-web',
    title: 'WebVerse Challenge',
    description: 'Design and develop a responsive web application using any modern frontend stack.',
    contentType: 'url',
    contentUrl: 'https://www.gitam.edu/',
    uploaderName: 'GITAM Tech Club',
    createdAt: demoTimestamp(9),
  },
];
