// Each word opens an anonymous report excerpt or an editorial takeaway from the team’s work.
export const usageInsights = {
  "rework": { takeaway: "After several revisions, the AI-drafted interview guide still missed what the team wanted to learn about KELVIN. A teammate finished the questions by hand." },
  "natural-voice": { quote: "Limiting AI to reorganizing and flagging problems, rather than rewriting, kept the message honest while making it readable." },
  "learning": { takeaway: "One teammate used 39 thermodynamics lecture files to turn a refresher into a quiz. When a question exposed a gap in their understanding, they asked for an explanation." },
  "editing": { takeaway: "For KELVIN’s design report, a teammate drafted the text and asked AI to fix run-on sentences and punctuation. They found AI more useful for proofreading than for writing the report from scratch." },
  "scheduling": { takeaway: "AI turned the KELVIN team’s shared availability into interview slots that students could book. A student could pick a time when an interviewer was free." },
  "responsibility": { quote: "AI was effective at turning a rough physical sketch into a clean visual. Because the diagram describes the team’s design, the accuracy check still belongs to the people who drew it." },
  "prompting": { quote: "AI did not initially have enough information to create strong questions. I had to provide more context about the project and what we wanted to learn." },
  "organization": { takeaway: "AI sorted project files into named folders and pulled recruitment counts from several classes into one workbook. That gave the team one place to look up the figures." },
  "consent": { takeaway: "AI helped draft the interview consent wording. The team kept permission to record separate from the choice to participate, so students could give feedback on KELVIN without agreeing to be filmed." },
  "coordination": { takeaway: "AI gathered the booking, consent and meeting links in one shared document. The team could use the same record to send each student the right form for their interview or discussion group." },
  "context": { takeaway: "The first interview questions were too generic. Once a teammate explained that the interviews were meant to find out whether students needed a tutor, AI suggested questions that better fit the study." },
  "skill-practice": { takeaway: "One teammate learned enough HTML to edit the project’s designs. They also noticed that dictating drafts for AI to organize gave them fewer chances to practice writing from scratch." },
  "accuracy": { takeaway: "AI counted one entry twice when adding up the weights in KELVIN’s design decision table. Checking the total against the original rows caught the error." },
  "problem-solving": { takeaway: "The design report asked about physical parts, but KELVIN was software. A teammate used AI to brainstorm ways to explain the team’s software design decisions against the same requirements." },
  "clarity": { quote: "The initial flyer provided a useful starting point, but it needed several rounds of wording, spacing, and layout changes." },
  "prototyping": { quote: "In general, AI helps at the starting point because it builds the first version very fast, and after that it takes a lot of time to make the small edits." },
  "judgment": { quote: "I chose to retain one survey so responses would remain easier to manage and analyze. I evaluated the recommendations against the overall data-collection plan rather than applying every suggestion." },
  "dictation": { quote: "I give everything in my own words by recording (voice to text), let AI organize my speech a little using the exact same words, and then edit it myself." },
  "privacy": { takeaway: "While setting up interview booking alerts, the team noticed that sponsors could see the selected Teams channel. They moved the alerts to a private channel to honor the privacy promise in the consent form." },
  "feedback": { quote: "Asking for a change list before edits worked well. It caught errors in both directions, mine and the AI’s, before they reached the sponsors." },
  "human-review": { takeaway: "An AI draft of a weekly progress report left out work that teammates had done. A team member checked the project record and put the missing contributions back before reporting progress to sponsors." },
  "troubleshooting": { takeaway: "KELVIN sent an API key to the wrong model provider. After correcting the setup, the team ran 29 tests and tried a live unit conversion to check that the tutor worked." },
  "dependence": { takeaway: "One teammate noticed they had begun turning to AI even for tasks they already knew how to do. Drafting text became something they routinely handed off." },
  "active-effort": { takeaway: "A teammate let AI rebuild the project schedule in the background. They estimated it took about as long as doing it themselves, but they could step away while it ran." },
  "testing": { takeaway: "The team tried 17 thermodynamics questions in KELVIN, including prompts with wrong numbers. Looking beyond the final answers turned up overlapping graph labels that made the diagrams difficult to read." },
  "communication": { takeaway: "AI drafted interview invitations and a thank-you to the students who took KELVIN’s survey. The team shortened the drafts and removed answers to questions the recipients hadn’t asked." },
  "permissions": { takeaway: "While preparing KELVIN’s interview guide, a teammate tried an AI assistant that asked them to sign in through Teams. They wanted to know which apps and information that sign-in would let it access." },
  "planning": { quote: "Ask AI for a plan or questions before it builds anything." },
  "understanding": { takeaway: "A developer asked AI to trace what happens inside KELVIN after a student sends a message. Seeing each step made it easier to question where the tutor slowed down and which parts it needed." },
  "documentation": { takeaway: "A teammate recommended asking AI to record code changes from the start of each session. If something broke later, the team could trace the problem back through those changes." },
  "collaboration": { takeaway: "The team wrote the original interview questions. AI helped expand them into a shared guide with backup questions interviewers could use when students finished early." },
  "iteration": { takeaway: "Across four rounds of simulated conversations, KELVIN stopped inventing property-table values and giving away answers too early. The team still found confident errors in its reasoning after each round." },
  "automation": { takeaway: "Each new interview booking triggered a Teams message showing who was free. A later version assigned an interviewer and sent a calendar invitation, saving someone from coordinating each booking by hand." },
  "reflection": { takeaway: "One teammate used AI to organize the weekly record of tasks, then recorded their own account of what helped and what went wrong. The assessment came from the person who did the work." },
  "verification": { quote: "I requested a detailed list of wording changes so I could check that the revisions preserved the intended meaning." },
  "research": { quote: "Three attempts to supply one specific paper produced three different wrong papers, two of them plausible-looking. The fix was a rule: read page one before trusting any filename." },
  "summarization": { takeaway: "The team asked an AI tool to summarize ten interview transcripts in one batch. When it stopped midway, they processed the interviews one at a time to get a summary for each." },
  "coding": { takeaway: "AI helped build a whiteboard for the KELVIN prototype so students could see a thermodynamics diagram and its equations appear step by step. The new code included automated tests." },
  "evaluation": { takeaway: "The team gave ten simulated students different misconceptions to bring to KELVIN. Two AI graders reviewed the conversations for tutoring problems the developers could investigate in the next round." },
  "writing": { quote: "I've found that AI is useful for organizing reports in general, while I still write the report." }
};

export const interview = [
  ['Guided help with control over detail', 10, 10, 'Help ranged from a hint or check to a fuller explanation. Students wanted to decide how much to see.'],
  ['Turning a problem into the right setup', 9, 10, 'Choosing assumptions, boundaries, and equations was often harder than executing the calculation.'],
  ['Finding and using property data', 9, 10, 'Students wanted help choosing a table, identifying the state, and checking interpolation.'],
  ['Using both course resources and AI', 9, 10, 'Students combined AI with notes, textbooks, worked examples, peers, and office hours.'],
  ['Understanding diagrams and processes', 7, 10, 'Students struggled to draw and interpret P–v and T–v diagrams and tie process paths to physical meaning.'],
  ['Step-by-step reasoning or whiteboard helped', 5, 10, 'The report identifies five interviews where guided reasoning, tracked assumptions, or a narrated whiteboard helped.'],
  ['Check My Work supported error finding', 5, 10, 'Five interview summaries cited this mode as useful for finding mistakes or seeing alternative approaches.']
];

export const faculty = [
  ['Start with the physical situation', 'Ask learners to sketch the system and explain what is happening before choosing a balance or equation.'],
  ['Make assumptions explicit', 'Give feedback on why a term can be neglected and when that simplification would break down.'],
  ['Stay within the course sequence', 'Use current course methods, notation, and assigned resources. Keep guidance short and incremental.'],
  ['Use diagrams to support reasoning', 'Draw attention to phase change, the vapor dome, and entropy. Check labels, state locations, and process paths.'],
  ['Preserve independent practice', 'Use AI for hints and feedback, then ask students to solve or explain a parallel task independently.'],
  ['Protect trust and classroom participation', 'Position the tutor alongside class and office hours. Use class-level trends when permitted and avoid identifiable chat reporting.']
];

export const guides = {
  student: [
    ['Make a first attempt', 'Sketch the system, list knowns and unknowns, and write one possible assumption. Ask for a hint where you get stuck.', 'I drew this boundary and assumed steady flow. Ask me one question that helps me check whether the assumption fits.'],
    ['Choose how much help you need', 'Start with a hint or a check of one step. Use a worked example for a similar problem when you need a fuller explanation, then return to your own problem.', 'Check my first energy-balance step. If I missed a term, point to it and let me revise before showing the next step.'],
    ['Verify numbers and diagrams', 'Check units, sign conventions, property values, and chart labels against course materials. Ask AI to show where a value came from.', 'Name the table and state you would use. Show which entries bracket this value so I can verify the interpolation.'],
    ['Check whether you can transfer', 'Close the tool and solve a similar problem independently. Explain your boundary and assumptions in your own words. Follow course rules for AI use and disclosure.', 'Give me a similar practice problem at the same difficulty. Hold feedback until I explain my setup.']
  ],
  faculty: [
    ['Make course expectations explicit', 'Explain where AI help is permitted and how to disclose it. Show an example of checking a step, an appropriate worked example, and an independent assignment.', 'On practice problems, use AI to ask for a hint or check a step. On independent assessments, follow the rules given with the assessment.'],
    ['Design for the moment students get stuck', 'Many surveyed students first turn to AI when blocked. Demonstrate a hint that asks for a sketch or assumption, and use approved course materials and current-week methods.', 'Ask which quantity is fixed by the physical setup. Wait for the student to explain before moving to the equation.'],
    ['Measure independent understanding', 'Pair guided practice with a parallel problem students solve independently. Ask students to justify assumptions, read a diagram, and identify a property source.', 'After the AI-supported example, students choose a boundary and justify one discarded term on a new problem.'],
    ['Set review and privacy boundaries', 'Check reference problems and visuals before sharing an AI activity. Use approved systems and class-level trends where permitted. Track rework as well as any time saved.', 'Review anonymized patterns of confusion, then use the next class to revisit the most common setup error.']
  ]
};

export const sources = {
  needs: ['ME 300 Student Needs Assessment final report', 'https://pennstateoffice365.sharepoint.com/sites/CapstoneAITutor/Shared%20Documents/Deliverable%203%20%E2%80%94%20Needs%20Assessment/Needs%20Assessment%20Final%20Report'],
  prototypes: ['AI Horizons presentation', 'https://pennstateoffice365.sharepoint.com/sites/CapstoneAITutor/Shared%20Documents/General/Kelvin%20AI%20-%20AI%20Horizons%20Presentation.pptx']
};

export const prototypes = {
  app: 'https://thermo-tutor-mock.vercel.app/',
  mcp: 'https://kelvin-mcp.vercel.app/mcp'
};
