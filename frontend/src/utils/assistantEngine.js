const knowledge = [
  ["greeting", "hi|hello|hey|good morning",
    "Hello! I am your UEI education assistant. Ask me about academics, attendance, placements or interview preparation."],

  ["attendance", "attendance|my attendance|attendance percentage|classes attended|absent",
    "Open the Attendance module to review your attendance records."],

  ["marks", "marks|my marks|grades|results|academic score|average marks",
    "Open the Marks module to review academic results."],

  ["courses", "courses|my courses|subjects|enrolled courses",
    "Open the Courses module to review course information."],

  ["fees", "fees|fee payment|outstanding fees|tuition",
    "Open the Fees module to review payment information."],

  ["timetable", "timetable|class schedule|class timings|lecture schedule",
    "Open the Timetable module to check scheduled classes."],

  ["assignments", "assignments|homework|assignment deadline|submission",
    "Open the Assignments module to review available tasks and deadlines."],

  ["placement", "placement|placement readiness|career guidance|job preparation|campus recruitment",
    "Prepare aptitude, communication, DSA, SQL, OOP and projects. Practice interviews regularly."],

  ["interview", "interview|technical interview|mock interview|hr interview",
    "Practice explaining your projects, problem-solving approach, programming fundamentals and teamwork experiences."],

  ["resume", "resume|cv|resume preparation|resume tips",
    "Include your education, technical skills, projects, achievements and relevant experience. Keep the resume concise and truthful."],

  ["dsa", "dsa|data structures|algorithms|coding preparation",
    "Start with arrays, strings, searching, sorting, stacks and queues. Then practice trees, graphs and dynamic programming."],

  ["python", "python|learn python|python programming",
    "Start with variables, conditions, loops, functions, lists, dictionaries and object-oriented programming."],

  ["database", "sql|dbms|database|mysql|joins",
    "Learn SELECT, WHERE, GROUP BY, JOIN, primary keys, foreign keys and normalization."],

  ["oop", "oop|object oriented programming|encapsulation|inheritance|polymorphism",
    "The four main OOP concepts are encapsulation, abstraction, inheritance and polymorphism."],

  ["aiml", "ai|machine learning|artificial intelligence|aiml|ml",
    "Machine learning learns patterns from data. Common tasks include classification, regression and clustering."],

  ["exams", "exam|examination|exam schedule|exam preparation",
    "Review your examination schedule and prepare a subject-wise study plan."],

  ["library", "library|books|borrow books",
    "Open the Library module to check available resources."],

  ["admission", "admission|admissions|apply admission",
    "Visit the Admissions section for current application information."]
];

const stopWords = new Set([
  "a", "an", "the", "i", "me", "my", "is",
  "are", "of", "to", "for", "in", "on",
  "what", "how", "can", "please", "about",
  "show", "tell", "you", "do", "this"
]);

function tokenize(text) {
  return (String(text).toLowerCase().match(/[a-z0-9]+/g) || [])
    .filter(word => !stopWords.has(word));
}

const documents = knowledge.flatMap(
  ([intent, examples, answer]) =>
    examples.split("|").map(example => ({
      intent,
      answer,
      words: tokenize(example)
    }))
);

const vocabulary = new Set(
  documents.flatMap(document => document.words)
);

const idf = new Map();

for (const word of vocabulary) {
  const frequency = documents.filter(
    document => document.words.includes(word)
  ).length;

  idf.set(
    word,
    Math.log((documents.length + 1) / (frequency + 1)) + 1
  );
}

function vectorize(words) {
  const vector = new Map();

  for (const word of words) {
    if (!idf.has(word)) continue;

    vector.set(
      word,
      (vector.get(word) || 0) + idf.get(word)
    );
  }

  return vector;
}

function cosineSimilarity(a, b) {
  let dot = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (const [word, value] of a) {
    dot += value * (b.get(word) || 0);
    magnitudeA += value * value;
  }

  for (const value of b.values()) {
    magnitudeB += value * value;
  }

  if (!magnitudeA || !magnitudeB) return 0;

  return dot / Math.sqrt(magnitudeA * magnitudeB);
}

const indexedDocuments = documents.map(document => ({
  ...document,
  vector: vectorize(document.words)
}));

const validPercentage = value =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= 100;

export function getAssistantReply(
  message,
  role = "ADMIN",
  context = {}
) {
  const query = vectorize(
    tokenize(String(message).slice(0, 500))
  );

  let best = null;
  let bestScore = 0;

  for (const document of indexedDocuments) {
    const score = cosineSimilarity(query, document.vector);

    if (score > bestScore) {
      bestScore = score;
      best = document;
    }
  }

  if (!best || bestScore < 0.35) {
    return "I could not confidently match your question. Try asking about attendance, marks, courses, placements, interviews, DSA, SQL or Python.";
  }

  if (role === "STUDENT") {
    if (best.intent === "attendance") {
      return validPercentage(context.attendanceRate)
        ? `Your dashboard attendance is ${context.attendanceRate.toFixed(1)}%. Check the Attendance section for details.`
        : "Your attendance percentage is currently unavailable.";
    }

    if (best.intent === "marks") {
      return validPercentage(context.averageMarks)
        ? `Your dashboard average marks are ${context.averageMarks.toFixed(1)}%. Review the Marks section for subject-wise results.`
        : "Your average marks are currently unavailable.";
    }

    if (best.intent === "courses") {
      return Number.isInteger(context.activeCourses)
        ? `You have ${context.activeCourses} active courses. Check the Courses section for details.`
        : best.answer;
    }
  }

  return best.answer;
}