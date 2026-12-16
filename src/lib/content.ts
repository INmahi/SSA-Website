/**
 * Editable site copy. Defaults live here; the upcoming admin CMS will store
 * overrides in Supabase and merge them over these, so every text and image
 * on the homepage stays editable without code.
 */
export const HOME_DEFAULTS = {
  hero: {
    kicker: "SUST Science Arena",
    titleLines: ["Science,", "out of the"],
    titleAccent: "lecture hall.",
    intro:
      "We are the student science club of Shahjalal University of Science and Technology. Study circles, school programs, hackathons, festivals, and a magazine anyone can write for.",
    ctaPrimary: "Explore",
    ctaSecondary: "SSA Magazine",
    photos: [
      { img: "fb-import/photos/1442003784628343.jpg", title: "Seminar day", text: "Closing a seminar with our speaker Sk Faisal Ahmed at the Mini Auditorium, SUST." },
      { img: "fb-import/photos/1507545891407465.jpg", title: "Prize giving", text: "Winners and organisers with their trophies at the Physics building." },
      { img: "fb-import/photos/1554212263407494.jpg", title: "Members together", text: "SSA members and volunteers after a program on campus." },
      { img: "fb-import/photos/1181975387297852.jpg", title: "On campus", text: "The team gathered in front of the department building." },
      { img: "fb-import/photos/786546236840771.jpg", title: "Festival stage", text: "Organisers and guests on stage at an SSA science festival." },
      { img: "fb-import/photos/697234179105311.jpg", title: "After the session", text: "Participants and members after a day-long session." },
      { img: "fb-import/photos/693836672778395.jpg", title: "Workshop day", text: "Everyone who joined the workshop, in one frame." },
      { img: "fb-import/photos/686821926813203.jpg", title: "The SSA stall", text: "Our volunteers at the SUST Science Arena stall." },
      { img: "fb-import/photos/742404414588287.jpg", title: "Victory Day", text: "Members paying tribute on Victory Day." },
      { img: "fb-import/photos/1583694573792596.jpg", title: "Science fair", text: "Visitors at our stall during the science fair." },
      { img: "fb-import/photos/1145523937609664.jpg", title: "Event day", text: "Two of our organisers during an SSA event." },
      { img: "fb-import/photos/686173923544670.jpg", title: "Stall crowd", text: "Students around the SSA stall on campus." },
    ],
  },
  about: {
    title: "What we do",
    intro: "Six ways we bring science to students, schools and the public in Sylhet.",
    items: [
      { img: "fb-import/events/556277210792185.jpg", icon: "circle", t: "Study Circle", d: "Small, regular sessions where members take one idea, from paradoxes to string theory, and argue it through together.", more: "Each circle meets weekly in a small group. One member opens with a question, the rest bring readings, and by the end everyone can explain the idea in their own words. Past circles covered Zeno's paradoxes, entropy, quantum measurement and string theory." },
      { img: "fb-import/events/3814130092184051.jpg", icon: "talk", t: "Science Talks", d: "Talks and webinars with researchers and students, on topics from Ramanujan to bioinformatics.", more: "We invite researchers, faculty and senior students to speak, in person on campus or online. Topics have ranged from Ramanujan's mathematics to bioinformatics and climate models, and every talk ends with open questions from the audience." },
      { img: "fb-import/events/1055389068954353.jpg", icon: "school", t: "School Programs", d: "We visit schools across Sylhet with demonstrations and projects, and teach the terms behind them.", more: "Our members travel to schools across Sylhet with hands-on demonstrations, small experiments and project fairs. We explain the scientific terms behind each one, so students leave with words for what they saw, not only the wow." },
      { img: "fb-import/events/1381346766754448.jpg", icon: "code", t: "Hackathons", d: "Science hackathons where teams build working answers to real problems in a weekend.", more: "Teams of students spend a weekend building working answers to real local problems, with mentors on hand. Judges look for sound science and a prototype that runs, not just slides." },
      { img: "fb-import/events/1059142933723952.jpg", icon: "telescope", t: "Sky & Earth", d: "Telescope workshops, sky observation and earth science, the fields the club started with.", more: "Astronomy and earth science are where the club began. We run telescope-building workshops, night-sky observation sessions and field talks on earthquakes, rivers and the land around Sylhet." },
      { img: "fb-import/events/1391697595402371.jpg", icon: "festival", t: "Festivals", d: "Inter-university science and technology festivals, carnivals, olympiads and competitions.", more: "We organise and join inter-university science and technology festivals, carnivals and olympiads, with project shows, quizzes and competitions that bring students from across the country to SUST." },
    ],
  },
  events: { title: "Events", intro: "Talks, workshops, festivals and hackathons from our archive." },
  magazine: {
    title: "SSA Magazine",
    intro: "Science writing by students and faculty, checked by our reviewers and open to every reader.",
    steps: [
      ["Write", "Pick one of 24 fields and write what you know well, in English or Bangla."],
      ["Review", "An SSA reviewer reads it, asks for changes if needed, and approves it."],
      ["Publish", "It goes live in the feed, where readers follow the fields they like."],
    ] as [string, string][],
  },
  join: {
    title: "Get involved",
    cards: [
      { label: "For schools and partners", title: "Invite us to your school", href: "/contact" },
      { label: "For writers", title: "Write for SSA Magazine", href: "/magazine/write" },
      { label: "For SUST students", title: "Follow recruitment news", href: "https://www.facebook.com/SUSTScienceArena" },
    ],
  },
  contact: {
    title: "Meet us, or write to us",
    text: "See the people behind SSA, or send us a message about events, school visits or partnerships.",
    teamCta: "View our team",
    contactCta: "Contact us",
  },
  people: {
    teamTitle: "Meet the team",
    teamText: "The 21st Executive Committee and the wings that run SSA this year.",
    teamCta: "See the team",
    alumniTitle: "Our alumni",
    alumniText: "Previous executive committees who built SUST Science Arena.",
    alumniCta: "See the alumni",
  },
};

export type HomeContent = typeof HOME_DEFAULTS;

/** Deep-merges saved overrides over defaults. Arrays from overrides replace defaults whole. */
export function mergeContent<T>(defaults: T, override: unknown): T {
  if (override === null || override === undefined) return defaults;
  if (Array.isArray(defaults)) return (Array.isArray(override) ? override : defaults) as T;
  if (typeof defaults === "object" && defaults !== null) {
    if (typeof override !== "object" || Array.isArray(override)) return defaults;
    const out: Record<string, unknown> = { ...(defaults as Record<string, unknown>) };
    for (const k of Object.keys(out)) {
      out[k] = mergeContent((defaults as Record<string, unknown>)[k], (override as Record<string, unknown>)[k]);
    }
    return out as T;
  }
  return (typeof override === typeof defaults ? override : defaults) as T;
}
