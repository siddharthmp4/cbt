/* ==========================================================================
   Sarv Pariksha — Seeded exam library
   --------------------------------------------------------------------------
   Four ready-to-attempt papers written in the platform's own exam format.
   Nothing here is fetched at runtime; it is imported once by store.js and
   mirrored into localStorage on first boot so the app is usable offline.

   Question shapes
     { type:'mcq',       text, options[4], answer:<index>, ... }
     { type:'numerical', text, answer:<number>, tolerance, unit?, ... }

   Every paper carries its own marking scheme, so a UPSC paper can be
   +2 / -0.67 while a JEE paper is +4 / -1.
   ========================================================================== */

export const SEED_EXAMS = [
  /* ------------------------------------------------------------------ demo */
  {
    id: 'demo-sample-01',
    title: 'Sarv Pariksha Sample Test',
    examType: 'Demo',
    difficulty: 'Mixed',
    language: 'English',
    durationMin: 12,
    marking: { correct: 4, incorrect: -1, unattempted: 0 },
    description:
      'A short mixed-ability paper. Eight questions in twelve minutes — the fastest way to see how the test interface, palette and instant scoring all work.',
    instructions: [
      'The clock starts the moment you enter the test and cannot be paused.',
      'Each correct answer is worth +4; each wrong answer costs −1.',
      'Unattempted questions carry no penalty.',
      'You may flag a question for review and come back to it later.',
      'Responses are saved automatically — a refresh will not lose your work.',
    ],
    sections: [
      {
        id: 'demo-general',
        name: 'General Ability',
        questions: [
          {
            type: 'mcq',
            topic: 'Speed & Distance',
            difficulty: 'easy',
            text: 'A train covers 240 km in 3 hours. What is its average speed?',
            options: ['60 km/h', '70 km/h', '80 km/h', '90 km/h'],
            answer: 2,
            explanation: 'Average speed = total distance ÷ total time = 240 ÷ 3 = 80 km/h.',
          },
          {
            type: 'mcq',
            topic: 'Number System',
            difficulty: 'easy',
            text: 'Which of the following is a prime number?',
            options: ['21', '27', '29', '33'],
            answer: 2,
            explanation:
              '29 has exactly two factors, 1 and 29. The others factorise: 21 = 3 × 7, 27 = 3³, 33 = 3 × 11.',
          },
          {
            type: 'numerical',
            topic: 'Compound Interest',
            difficulty: 'medium',
            text: 'The compound interest on ₹10,000 at 10% per annum for 2 years, compounded annually, is ₹ ______',
            answer: 2100,
            tolerance: 0.5,
            unit: '₹',
            explanation:
              'Amount = 10000 × (1.1)² = 12100, so interest = 12100 − 10000 = ₹2100.',
          },
          {
            type: 'mcq',
            topic: 'Vocabulary',
            difficulty: 'easy',
            text: 'Choose the word most nearly OPPOSITE in meaning to “BENEVOLENT”.',
            options: ['Generous', 'Malevolent', 'Kindly', 'Charitable'],
            answer: 1,
            explanation:
              'Benevolent means well-meaning and kindly; malevolent means wishing harm to others.',
          },
          {
            type: 'mcq',
            topic: 'Profit & Loss',
            difficulty: 'easy',
            text: 'A shopkeeper marks an item at ₹1,200 and offers a 25% discount. What is the selling price?',
            options: ['₹850', '₹875', '₹900', '₹925'],
            answer: 2,
            explanation: 'Selling price = 1200 × (1 − 0.25) = 1200 × 0.75 = ₹900.',
          },
          {
            type: 'mcq',
            topic: 'Logical Deduction',
            difficulty: 'medium',
            text:
              'All roses are flowers. Some flowers fade quickly. Which conclusion necessarily follows?',
            options: [
              'Some roses fade quickly',
              'Some flowers are roses',
              'All flowers are roses',
              'No rose fades quickly',
            ],
            answer: 1,
            explanation:
              '“All roses are flowers” converts validly to “some flowers are roses”. Whether those particular flowers fade quickly is not given, so option 1 does not follow.',
          },
          {
            type: 'numerical',
            topic: 'Averages',
            difficulty: 'easy',
            text: 'The average of the first 10 natural numbers is ______',
            answer: 5.5,
            tolerance: 0.01,
            explanation: 'Sum = 10 × 11 ÷ 2 = 55, so average = 55 ÷ 10 = 5.5.',
          },
          {
            type: 'mcq',
            topic: 'Number Series',
            difficulty: 'medium',
            text: 'Find the next term: 2, 6, 12, 20, 30, …',
            options: ['36', '40', '42', '44'],
            answer: 2,
            explanation:
              'The terms are n(n+1): 1×2, 2×3, 3×4, 4×5, 5×6 — so the next is 6×7 = 42.',
          },
        ],
      },
    ],
  },

  /* ------------------------------------------------------------- jee main */
  {
    id: 'jee-main-mock-01',
    title: 'JEE Main — Mock Test 1',
    examType: 'JEE',
    difficulty: 'Moderate',
    language: 'English',
    durationMin: 45,
    marking: { correct: 4, incorrect: -1, unattempted: 0 },
    description:
      'A condensed JEE Main paper following the real three-section structure: Physics, Chemistry and Mathematics, five questions each. Marking mirrors the actual exam at +4 / −1.',
    instructions: [
      'Three sections — Physics, Chemistry and Mathematics — five questions each.',
      '+4 for a correct answer, −1 for an incorrect one, 0 for unattempted.',
      'Numerical questions are scored to the tolerance shown; no negative marking applies beyond the stated scheme.',
      'You can move freely between sections using the question palette.',
      'The paper auto-submits when the timer reaches zero.',
    ],
    sections: [
      {
        id: 'jee-p',
        name: 'Physics',
        questions: [
          {
            type: 'mcq',
            topic: 'Units & Dimensions',
            difficulty: 'easy',
            text: 'The SI unit of impulse is the same as that of',
            options: ['momentum', 'energy', 'power', 'acceleration'],
            answer: 0,
            explanation:
              'Impulse = force × time = kg·m/s, which is also the unit of momentum (mv).',
          },
          {
            type: 'mcq',
            topic: 'Projectile Motion',
            difficulty: 'easy',
            text:
              'For a given initial speed, the horizontal range of a projectile is maximum when the angle of projection is',
            options: ['30°', '45°', '60°', '90°'],
            answer: 1,
            explanation:
              'Range R = u² sin 2θ / g, which is maximum when sin 2θ = 1, i.e. θ = 45°.',
          },
          {
            type: 'numerical',
            topic: 'Current Electricity',
            difficulty: 'easy',
            text: 'A 5 Ω resistor carries a steady current of 2 A. The power dissipated in it is ______ W.',
            answer: 20,
            tolerance: 0.01,
            unit: 'W',
            explanation: 'P = I²R = (2)² × 5 = 20 W.',
          },
          {
            type: 'mcq',
            topic: 'Oscillations',
            difficulty: 'medium',
            text: 'The time period of a simple pendulum is independent of',
            options: [
              'the mass of the bob',
              'the length of the pendulum',
              'acceleration due to gravity',
              'the place where it is set up',
            ],
            answer: 0,
            explanation:
              'T = 2π√(L/g) contains no mass term, so the bob’s mass does not affect the period.',
          },
          {
            type: 'numerical',
            topic: 'Wave Optics',
            difficulty: 'medium',
            text:
              'Light of wavelength 600 nm travels in vacuum. Its frequency is ______ × 10¹⁴ Hz.',
            answer: 5,
            tolerance: 0.05,
            explanation:
              'ν = c / λ = (3 × 10⁸) / (600 × 10⁻⁹) = 5 × 10¹⁴ Hz.',
          },
        ],
      },
      {
        id: 'jee-c',
        name: 'Chemistry',
        questions: [
          {
            type: 'mcq',
            topic: 'Mole Concept',
            difficulty: 'easy',
            text: 'How many moles are present in 22 g of CO₂? (Molar mass = 44 g/mol)',
            options: ['0.25', '0.5', '1.0', '2.0'],
            answer: 1,
            explanation: 'Moles = mass ÷ molar mass = 22 ÷ 44 = 0.5 mol.',
          },
          {
            type: 'mcq',
            topic: 'Periodic Properties',
            difficulty: 'easy',
            text: 'Which element has the highest electronegativity?',
            options: ['Oxygen', 'Fluorine', 'Chlorine', 'Nitrogen'],
            answer: 1,
            explanation:
              'Fluorine is the most electronegative element on the Pauling scale (3.98).',
          },
          {
            type: 'mcq',
            topic: 'Organic Nomenclature',
            difficulty: 'medium',
            text: 'The IUPAC name of CH₃–CH(OH)–CH₃ is',
            options: ['propan-1-ol', 'propan-2-ol', 'propionaldehyde', '2-methylpropan-2-ol'],
            answer: 1,
            explanation:
              'A three-carbon chain with –OH on the middle carbon gives propan-2-ol (isopropanol).',
          },
          {
            type: 'numerical',
            topic: 'Ionic Equilibrium',
            difficulty: 'easy',
            text: 'The pH of a 0.001 M aqueous HCl solution at 25 °C is ______',
            answer: 3,
            tolerance: 0.01,
            explanation:
              'HCl is a strong acid, so [H⁺] = 10⁻³ M and pH = −log(10⁻³) = 3.',
          },
          {
            type: 'mcq',
            topic: 'Chemical Bonding',
            difficulty: 'medium',
            text: 'The hybridisation of carbon in ethyne (C₂H₂) is',
            options: ['sp³', 'sp²', 'sp', 'sp³d'],
            answer: 2,
            explanation:
              'Each carbon forms one σ bond to H and one σ plus two π bonds to the other carbon — two σ domains, hence sp.',
          },
        ],
      },
      {
        id: 'jee-m',
        name: 'Mathematics',
        questions: [
          {
            type: 'mcq',
            topic: 'Differentiation',
            difficulty: 'easy',
            text: 'The derivative of sin(x²) with respect to x is',
            options: ['cos(x²)', '2x cos(x²)', '2x sin(x²)', '−2x cos(x²)'],
            answer: 1,
            explanation: 'By the chain rule, d/dx sin(x²) = cos(x²) × 2x = 2x cos(x²).',
          },
          {
            type: 'mcq',
            topic: 'Matrices & Determinants',
            difficulty: 'easy',
            text: 'If A = [[1, 2], [3, 4]], then det(A) equals',
            options: ['−2', '2', '−10', '10'],
            answer: 0,
            explanation: 'det(A) = (1)(4) − (2)(3) = 4 − 6 = −2.',
          },
          {
            type: 'numerical',
            topic: 'Sequences & Series',
            difficulty: 'easy',
            text: 'The sum of the first 20 natural numbers is ______',
            answer: 210,
            tolerance: 0.01,
            explanation: 'S = n(n+1)/2 = 20 × 21 ÷ 2 = 210.',
          },
          {
            type: 'mcq',
            topic: 'Limits',
            difficulty: 'medium',
            text: 'The value of lim(x→0) sin(3x)/x is',
            options: ['0', '1', '3', 'does not exist'],
            answer: 2,
            explanation:
              'Write it as 3 × [sin(3x)/(3x)]; the bracket tends to 1, so the limit is 3.',
          },
          {
            type: 'mcq',
            topic: 'Permutations & Combinations',
            difficulty: 'medium',
            text: 'In how many distinct ways can the letters of the word “LEVEL” be arranged?',
            options: ['120', '60', '30', '20'],
            answer: 2,
            explanation:
              'Five letters with L twice and E twice: 5! / (2! × 2!) = 120 ÷ 4 = 30.',
          },
        ],
      },
    ],
  },

  /* ------------------------------------------------------------------ neet */
  {
    id: 'neet-mock-01',
    title: 'NEET — Mock Test 1',
    examType: 'NEET',
    difficulty: 'Moderate',
    language: 'English',
    durationMin: 50,
    marking: { correct: 4, incorrect: -1, unattempted: 0 },
    description:
      'A NEET-format paper split into Physics, Chemistry, Botany and Zoology with four questions each, scored at the real +4 / −1.',
    instructions: [
      'Four sections — Physics, Chemistry, Botany and Zoology — four questions each.',
      '+4 for correct, −1 for incorrect, 0 for unattempted.',
      'All questions are single-correct MCQs.',
      'Use “Mark for Review” to park a question without losing your place.',
      'The paper auto-submits at zero.',
    ],
    sections: [
      {
        id: 'neet-p',
        name: 'Physics',
        questions: [
          {
            type: 'mcq',
            topic: 'Magnetism',
            difficulty: 'easy',
            text: 'The SI unit of magnetic flux density is the',
            options: ['weber', 'tesla', 'henry', 'gauss'],
            answer: 1,
            explanation:
              'Magnetic flux density B is measured in tesla (T) = Wb/m². Weber is the unit of flux itself.',
          },
          {
            type: 'numerical',
            topic: 'Current Electricity',
            difficulty: 'medium',
            text:
              'A cell of emf 2 V and internal resistance 0.5 Ω is connected across an external resistance of 1.5 Ω. The current in the circuit is ______ A.',
            answer: 1,
            tolerance: 0.01,
            unit: 'A',
            explanation: 'I = E / (R + r) = 2 / (1.5 + 0.5) = 2 / 2 = 1 A.',
          },
          {
            type: 'mcq',
            topic: 'Optics',
            difficulty: 'medium',
            text: 'A rainbow is formed primarily because of',
            options: [
              'reflection alone',
              'dispersion and total internal reflection of light',
              'diffraction of light',
              'interference of light',
            ],
            answer: 1,
            explanation:
              'Water droplets disperse white light into its colours and internally reflect it back towards the observer.',
          },
          {
            type: 'mcq',
            topic: 'Work, Energy & Power',
            difficulty: 'easy',
            text: 'The kinetic energy of a body becomes four times its initial value when its velocity becomes',
            options: ['twice the initial value', 'four times the initial value', 'half the initial value', 'unchanged'],
            answer: 0,
            explanation: 'KE = ½mv², so doubling v multiplies KE by 2² = 4.',
          },
        ],
      },
      {
        id: 'neet-c',
        name: 'Chemistry',
        questions: [
          {
            type: 'mcq',
            topic: 'Chemical Bonding',
            difficulty: 'medium',
            text: 'The total number of sigma (σ) bonds in a molecule of ethane (C₂H₆) is',
            options: ['5', '6', '7', '8'],
            answer: 2,
            explanation:
              'Six C–H σ bonds plus one C–C σ bond gives seven σ bonds and no π bonds.',
          },
          {
            type: 'mcq',
            topic: 'Environment',
            difficulty: 'easy',
            text: 'The most abundant gas in the Earth’s atmosphere is',
            options: ['oxygen', 'carbon dioxide', 'nitrogen', 'argon'],
            answer: 2,
            explanation: 'Nitrogen makes up about 78% of dry air; oxygen is about 21%.',
          },
          {
            type: 'mcq',
            topic: 'Electrochemistry',
            difficulty: 'easy',
            text: 'Which of the following is a strong electrolyte?',
            options: ['Acetic acid', 'Sodium chloride', 'Ammonia', 'Glucose'],
            answer: 1,
            explanation:
              'NaCl dissociates almost completely in water. Glucose is a non-electrolyte; acetic acid and ammonia are weak.',
          },
          {
            type: 'mcq',
            topic: 'Redox Reactions',
            difficulty: 'medium',
            text: 'The oxidation state of sulphur in H₂SO₄ is',
            options: ['+2', '+4', '+6', '−2'],
            answer: 2,
            explanation:
              'With H at +1 and O at −2: 2(+1) + x + 4(−2) = 0 → x = +6.',
          },
        ],
      },
      {
        id: 'neet-bot',
        name: 'Botany',
        questions: [
          {
            type: 'mcq',
            topic: 'Cell Biology',
            difficulty: 'easy',
            text: 'Photosynthesis in a plant cell takes place in the',
            options: ['mitochondrion', 'chloroplast', 'ribosome', 'vacuole'],
            answer: 1,
            explanation:
              'Chloroplasts contain the thylakoid membranes and stroma where the light and dark reactions occur.',
          },
          {
            type: 'mcq',
            topic: 'Transpiration',
            difficulty: 'easy',
            text: 'The loss of water as vapour through stomata is called',
            options: ['guttation', 'transpiration', 'osmosis', 'plasmolysis'],
            answer: 1,
            explanation:
              'Transpiration is stomatal water-vapour loss. Guttation is the exudation of liquid water at leaf margins.',
          },
          {
            type: 'mcq',
            topic: 'Plant Hormones',
            difficulty: 'medium',
            text: 'Which plant hormone is chiefly responsible for fruit ripening?',
            options: ['Auxin', 'Gibberellin', 'Ethylene', 'Cytokinin'],
            answer: 2,
            explanation:
              'Ethylene is a gaseous hormone that triggers and accelerates ripening of climacteric fruit.',
          },
          {
            type: 'mcq',
            topic: 'Plant Anatomy',
            difficulty: 'easy',
            text: 'Water is transported upward in plants mainly through the',
            options: ['phloem', 'xylem', 'cambium', 'epidermis'],
            answer: 1,
            explanation:
              'Xylem vessels and tracheids conduct water and minerals; phloem transports organic food.',
          },
        ],
      },
      {
        id: 'neet-zoo',
        name: 'Zoology',
        questions: [
          {
            type: 'mcq',
            topic: 'Human Physiology',
            difficulty: 'easy',
            text: 'The human heart has how many chambers?',
            options: ['Two', 'Three', 'Four', 'Five'],
            answer: 2,
            explanation:
              'Two atria and two ventricles — a fully four-chambered heart that keeps oxygenated and deoxygenated blood separate.',
          },
          {
            type: 'mcq',
            topic: 'Digestion',
            difficulty: 'easy',
            text: 'The largest gland in the human body is the',
            options: ['pancreas', 'thyroid', 'liver', 'salivary gland'],
            answer: 2,
            explanation:
              'The liver is the largest gland and the largest internal organ, producing bile among many other functions.',
          },
          {
            type: 'mcq',
            topic: 'Immunity',
            difficulty: 'easy',
            text: 'Which blood cells are primarily responsible for fighting infection?',
            options: [
              'Red blood cells',
              'White blood cells',
              'Platelets',
              'Plasma cells only',
            ],
            answer: 1,
            explanation:
              'Leukocytes (white blood cells) carry out both innate and adaptive immune responses. RBCs transport oxygen; platelets clot blood.',
          },
          {
            type: 'numerical',
            topic: 'Human Physiology',
            difficulty: 'easy',
            text: 'The normal core body temperature of a healthy adult human is ______ °C.',
            answer: 37,
            tolerance: 0.3,
            unit: '°C',
            explanation: 'Normal core temperature is about 37 °C (98.6 °F).',
          },
        ],
      },
    ],
  },

  /* ------------------------------------------------------------------ upsc */
  {
    id: 'upsc-prelims-mini-01',
    title: 'UPSC Prelims — Polity Mini Test',
    examType: 'UPSC',
    difficulty: 'Moderate',
    language: 'English',
    durationMin: 20,
    marking: { correct: 2, incorrect: -0.67, unattempted: 0 },
    description:
      'A focused Indian Polity drill using authentic UPSC marking: +2 for a correct answer and −⅓ for a wrong one, so guessing is genuinely costly.',
    instructions: [
      'Single section, ten questions, twenty minutes.',
      'UPSC marking applies: +2 correct, −0.67 (−⅓ of the credit) incorrect.',
      'Because the penalty is steep, skipping is often the better play than guessing.',
      'Review your flagged questions before submitting — there is no re-entry.',
    ],
    sections: [
      {
        id: 'upsc-polity',
        name: 'Indian Polity',
        questions: [
          {
            type: 'mcq',
            topic: 'Making of the Constitution',
            difficulty: 'medium',
            text: 'The Directive Principles of State Policy in the Indian Constitution were borrowed from the constitution of',
            options: ['the United Kingdom', 'the United States', 'Ireland', 'Canada'],
            answer: 2,
            explanation:
              'The DPSPs were modelled on the Irish Constitution, which itself drew on the Spanish nationalist movement.',
          },
          {
            type: 'mcq',
            topic: 'Parliament',
            difficulty: 'easy',
            text: 'Who is the ex-officio Chairman of the Rajya Sabha?',
            options: ['The President', 'The Vice-President', 'The Prime Minister', 'The senior-most member'],
            answer: 1,
            explanation:
              'Article 89(1) makes the Vice-President of India the ex-officio Chairman of the Rajya Sabha.',
          },
          {
            type: 'mcq',
            topic: 'Amendments',
            difficulty: 'medium',
            text: 'The words “Socialist” and “Secular” were added to the Preamble by which amendment?',
            options: ['24th Amendment', '42nd Amendment', '44th Amendment', '73rd Amendment'],
            answer: 1,
            explanation:
              'The 42nd Amendment Act, 1976 inserted both words. It is often called the “Mini Constitution”.',
          },
          {
            type: 'mcq',
            topic: 'Fundamental Rights',
            difficulty: 'medium',
            text: 'Which Article of the Constitution provides the Right to Constitutional Remedies?',
            options: ['Article 19', 'Article 21', 'Article 32', 'Article 44'],
            answer: 2,
            explanation:
              'Article 32 lets a citizen move the Supreme Court directly to enforce Fundamental Rights — Ambedkar called it the heart and soul of the Constitution.',
          },
          {
            type: 'mcq',
            topic: 'Freedom Struggle',
            difficulty: 'easy',
            text: 'The Dandi March began in which year?',
            options: ['1919', '1929', '1930', '1942'],
            answer: 2,
            explanation:
              'Gandhi set out from Sabarmati on 12 March 1930 and broke the salt law at Dandi on 6 April 1930.',
          },
          {
            type: 'mcq',
            topic: 'Fundamental Duties',
            difficulty: 'medium',
            text: 'The Fundamental Duties were added to the Constitution on the recommendation of which committee?',
            options: [
              'Sardar Swaran Singh Committee',
              'Sarkaria Commission',
              'Balwantrai Mehta Committee',
              'Nehru Committee',
            ],
            answer: 0,
            explanation:
              'The Sardar Swaran Singh Committee’s recommendation led to the 42nd Amendment inserting Part IV-A in 1976.',
          },
          {
            type: 'mcq',
            topic: 'Fundamental Rights',
            difficulty: 'medium',
            text: 'Which of the following is NOT a Fundamental Right today?',
            options: [
              'Right to Equality',
              'Right to Freedom of Speech',
              'Right to Property',
              'Right against Exploitation',
            ],
            answer: 2,
            explanation:
              'The 44th Amendment, 1978 removed the Right to Property from Part III; it survives as a legal right under Article 300A.',
          },
          {
            type: 'mcq',
            topic: 'Constitutional Sources',
            difficulty: 'hard',
            text:
              'The “Instrument of Instructions” of the Government of India Act, 1935 was incorporated into our Constitution as',
            options: [
              'the Fundamental Rights',
              'the Directive Principles of State Policy',
              'the Fundamental Duties',
              'the Seventh Schedule',
            ],
            answer: 1,
            explanation:
              'Those instructions to the Governor-General were re-cast as the DPSPs, addressing the same role of guiding the State.',
          },
          {
            type: 'numerical',
            topic: 'Structure of the Constitution',
            difficulty: 'easy',
            text: 'The Constitution of India currently contains ______ Schedules.',
            answer: 12,
            tolerance: 0,
            explanation:
              'There were 8 Schedules originally; the 1st, 73rd and 74th Amendment Acts took the count to 12.',
          },
          {
            type: 'mcq',
            topic: 'Local Self-Government',
            difficulty: 'medium',
            text: 'The Panchayati Raj system was given constitutional status by which amendment?',
            options: ['42nd Amendment', '61st Amendment', '73rd Amendment', '86th Amendment'],
            answer: 2,
            explanation:
              'The 73rd Amendment Act, 1992 added Part IX and the Eleventh Schedule. The 74th did the same for municipalities.',
          },
        ],
      },
    ],
  },
];

/* Handy aggregates so views do not have to recount on every render. */
export function examMeta(exam) {
  const questions = exam.sections.reduce((n, s) => n + s.questions.length, 0);
  const mcq = exam.sections.reduce(
    (n, s) => n + s.questions.filter((q) => q.type === 'mcq').length,
    0
  );
  return {
    questions,
    mcq,
    numerical: questions - mcq,
    sections: exam.sections.length,
    totalMarks: questions * exam.marking.correct,
    perQuestion: Math.round(((exam.durationMin * 60) / questions) * 10) / 10,
  };
}
