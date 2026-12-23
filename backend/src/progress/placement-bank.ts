export const placementVersion = 'english-entry-v1';
export const placementBands = ['A1', 'A2', 'B1', 'B2'] as const;
export type PlacementBand = typeof placementBands[number];
type Skill = 'READING' | 'LISTENING';

type Question = { text: string; options: string[]; answer: number };
type Section = {
  level: PlacementBand;
  skill: Skill;
  passage?: string;
  audioUrl?: string;
  questions: Question[];
};

function question(text: string, options: string[], answer: number): Question {
  return { text, options, answer };
}

// Keep the answer key on the server. Listening recordings use the same versioned filenames as this bank.
const sections: Section[] = [
  {
    level: 'A1', skill: 'READING',
    passage: 'Hi Sam, I am at the park with my sister. Our picnic starts at two. Please bring some water. See you soon! Kim',
    questions: [
      question('Where is Kim?', ['At school', 'At the park', 'At home'], 1),
      question('Who is with Kim?', ['Her sister', 'Her mother', 'Her friend'], 0),
      question('What does Sam need to bring?', ['Some bread', 'A coat', 'Some water'], 2),
    ],
  },
  {
    level: 'A1', skill: 'LISTENING', audioUrl: '/api/media/listening/entry-v1-a1.mp3',
    questions: [
      question('What is the speaker’s name?', ['Lucy', 'Anna', 'Lily'], 0),
      question('What colour is the bag?', ['Red', 'Blue', 'Green'], 2),
      question('Where is the bag?', ['By the door', 'On a chair', 'Under a table'], 1),
    ],
  },
  {
    level: 'A2', skill: 'READING',
    passage: 'The swimming pool usually opens at nine on Saturdays. This Saturday the staff need to clean the changing rooms first, so you can swim from eleven. Your ticket will also give you a free drink at the café afterwards.',
    questions: [
      question('When can people start swimming this Saturday?', ['At nine', 'At ten', 'At eleven'], 2),
      question('Why are the hours different?', ['A team has a competition', 'Part of the building needs cleaning', 'The café is closed'], 1),
      question('What does the ticket include?', ['A drink after swimming', 'A swimming lesson', 'A free lunch before swimming'], 0),
    ],
  },
  {
    level: 'A2', skill: 'LISTENING', audioUrl: '/api/media/listening/entry-v1-a2.mp3',
    questions: [
      question('What is Mia planning to do?', ['Watch a match', 'Go to a film', 'Visit a museum'], 1),
      question('What time should Alex arrive?', ['Quarter to six', 'Half past six', 'Six fifteen'], 2),
      question('Where will Mia wait?', ['Outside the ticket office', 'By the bus stop', 'Near the café'], 0),
    ],
  },
  {
    level: 'B1', skill: 'READING',
    passage: 'When our town proposed turning the old station into a workspace, I expected to find it empty. Most of my neighbours already worked at home. Yet on my first visit every desk was taken. Several people told me they came to exchange ideas rather than to use the equipment. I now reserve a desk every Tuesday, even though my office at home is quieter.',
    questions: [
      question('Why did the writer expect few visitors?', ['Most people had no computers', 'The station was too noisy', 'Many residents already had somewhere to work'], 2),
      question('What attracts the people the writer spoke to?', ['Meeting others to share ideas', 'Cheaper equipment', 'A completely quiet space'], 0),
      question('How has the writer’s behaviour changed?', ['They have stopped working from home altogether', 'They make regular use of the space', 'They now manage the bookings'], 1),
    ],
  },
  {
    level: 'B1', skill: 'LISTENING', audioUrl: '/api/media/listening/entry-v1-b1.mp3',
    questions: [
      question('Why has the meeting point changed?', ['The park will be closed', 'The usual path is under water', 'The bus route has changed'], 1),
      question('What will happen if it rains heavily?', ['The group will work indoors', 'Everyone will go home', 'The group will meet a week later'], 0),
      question('What is the speaker asking volunteers to do now?', ['Bring tools', 'Email a photograph', 'Confirm they have received the update'], 2),
    ],
  },
  {
    level: 'B2', skill: 'READING',
    passage: 'The council calls the trial cycle lane a failure because car journeys on the avenue now take an extra minute. That assessment quietly assumes that saving drivers time was the trial’s sole purpose. Shops report more customers arriving on foot, although a summer festival may account for some of that rise. Rather than claiming victory for either side, we should extend the trial into autumn and record how people actually travel to the shops.',
    questions: [
      question('Which assumption does the writer challenge?', ['That the festival reduced trade', 'That driver journey time is the only meaningful measure', 'That the data were collected in autumn'], 1),
      question('Why does the writer mention the festival?', ['To suggest another explanation for the increase', 'To show that shops opposed the trial', 'To propose a new source of funding'], 0),
      question('What best describes the writer’s position?', ['The council should remove the lane immediately', 'The initial findings prove the lane was a success', 'A decision should wait for broader evidence'], 2),
    ],
  },
  {
    level: 'B2', skill: 'LISTENING', audioUrl: '/api/media/listening/entry-v1-b2.mp3',
    questions: [
      question('What conclusion does the speaker question?', ['That the survey reached customers online', 'That the library changed its hours', 'That most residents favour the new timetable'], 2),
      question('Why bring up the early bus?', ['To illustrate whose views might be missing', 'To argue that buses should run later', 'To explain how staff get to work'], 0),
      question('What would the speaker support?', ['Returning immediately to the old timetable', 'Keeping the trial while gathering different evidence', 'Dropping the survey and judging by visitor totals alone'], 1),
    ],
  },
];

const bank = sections.flatMap(({ questions, ...section }) => questions.map((question, index) => ({
  ...section, ...question, id: `${section.skill.toLowerCase()}-${section.level.toLowerCase()}-${index + 1}`,
})));

export const placementQuestions = bank.map(({ answer: _key, ...item }) => item);

export const placementPrompts = {
  WRITING: 'Write a message in English to a new classmate. Introduce yourself, describe one change you would like to make at your school or workplace, and explain why. Write as much as you can without a translator.',
  SPEAKING: 'Introduce yourself in English. Tell us about a decision you made recently. What other choice did you consider, and why did you choose this one? Say as much as you can in about one minute.',
};

export function scorePlacement(answers: Record<string, number>) {
  if (Object.keys(answers).length !== bank.length || bank.some(q =>
    !Object.hasOwn(answers, q.id) || !Number.isInteger(answers[q.id]) || answers[q.id] < 0 || answers[q.id] >= q.options.length,
  )) return null;

  function mastered(skill: Skill) {
    let reached: PlacementBand = 'A1';
    let passedA1 = false;
    for (const level of placementBands) {
      const items = bank.filter(q => q.skill === skill && q.level === level);
      const correct = items.filter(q => answers[q.id] === q.answer).length;
      if (correct / items.length < 2 / 3) break;
      if (level === 'A1') passedA1 = true;
      reached = level;
    }
    return { level: reached, belowA1: !passedA1 };
  }
  const reading = mastered('READING');
  const listening = mastered('LISTENING');
  return {
    reading: reading.level, listening: listening.level,
    readingBelowA1: reading.belowA1, listeningBelowA1: listening.belowA1,
  };
}

export function startingBand(bands: string[]): PlacementBand {
  return placementBands.find(band => bands.includes(band)) ?? 'A1';
}
