import { useState, type CSSProperties } from 'react';
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, CircleHelp, Orbit, Rocket, RotateCcw, Sparkles } from 'lucide-react';

type Activity = 'lessons' | 'facts' | 'quiz' | 'orbit';

const planets = [
  { name: 'Mercury', fact: 'Mercury is the smallest planet and the closest planet to the Sun.', color: '#a8a29e', distance: 58, year: '88 Earth days' },
  { name: 'Venus', fact: 'Venus is the hottest planet because its thick atmosphere traps heat.', color: '#fbbf24', distance: 86, year: '225 Earth days' },
  { name: 'Earth', fact: 'Earth is the only world currently known to have life on its surface.', color: '#38bdf8', distance: 120, year: '365 Earth days' },
  { name: 'Mars', fact: 'Mars has the largest volcano in the solar system: Olympus Mons.', color: '#fb7185', distance: 158, year: '687 Earth days' },
  { name: 'Jupiter', fact: 'Jupiter is the largest planet and has a long-lasting storm called the Great Red Spot.', color: '#d6a36b', distance: 205, year: 'about 12 Earth years' },
  { name: 'Saturn', fact: 'Saturn’s rings are made mostly of countless pieces of ice and rock.', color: '#fde68a', distance: 252, year: 'about 29 Earth years' },
  { name: 'Uranus', fact: 'Uranus rotates on its side compared with most other planets.', color: '#67e8f9', distance: 300, year: 'about 84 Earth years' },
  { name: 'Neptune', fact: 'Neptune is very far from the Sun and has extremely fast winds.', color: '#818cf8', distance: 348, year: 'about 165 Earth years' },
];

const questions = [
  { q: 'Which planet is known as the Red Planet?', choices: ['Venus', 'Mars', 'Neptune', 'Mercury'], answer: 'Mars', why: 'Iron-rich dust gives Mars much of its reddish appearance.' },
  { q: 'Which planet is the largest?', choices: ['Earth', 'Saturn', 'Jupiter', 'Uranus'], answer: 'Jupiter', why: 'Jupiter is the largest planet in our solar system.' },
  { q: 'What is the Sun?', choices: ['A planet', 'A moon', 'A star', 'An asteroid'], answer: 'A star', why: 'The Sun produces light and heat through nuclear fusion.' },
  { q: 'Which planet has the most famous ring system?', choices: ['Saturn', 'Mars', 'Venus', 'Earth'], answer: 'Saturn', why: 'Saturn’s bright rings are made of ice and rocky material.' },
  { q: 'What force keeps planets in orbit around the Sun?', choices: ['Magnetism', 'Gravity', 'Friction', 'Wind'], answer: 'Gravity', why: 'The Sun’s gravity continually bends each planet’s path into an orbit.' },
];

const lessons = [
  { title: 'Meet the Solar System', text: 'Our solar system has one star, eight planets, dwarf planets, moons, asteroids and comets. The planets travel around the Sun on paths called orbits.', tip: 'Remember: a planet orbits a star; a moon orbits a planet.' },
  { title: 'Gravity & Orbits', text: 'Gravity is the attraction between objects with mass. A planet moves forward while the Sun’s gravity pulls it inward. Together, these motions create an orbit.', tip: 'An orbit is a continuous fall around another object.' },
  { title: 'The Moon', text: 'The Moon is Earth’s natural satellite. It reflects sunlight, and its changing position makes the familiar phases we see from Earth.', tip: 'The Moon does not make its own light; it reflects sunlight.' },
];

export default function Launchpad() {
  const [activity, setActivity] = useState<Activity>('lessons');
  const [lesson, setLesson] = useState(0);
  const [fact, setFact] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [question, setQuestion] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [distance, setDistance] = useState(3);
  const [speed, setSpeed] = useState(1);
  const [showOrbitInfo, setShowOrbitInfo] = useState(false);

  const selectedPlanet = planets[distance - 1];
  const answerQuestion = (choice: string) => {
    if (selected) return;
    setSelected(choice);
    if (choice === questions[question].answer) setScore((s) => s + 1);
  };
  const nextQuestion = () => {
    setQuestion((q) => (q + 1) % questions.length);
    setSelected(null);
  };
  const resetQuiz = () => { setQuestion(0); setSelected(null); setScore(0); };

  const tabs: { id: Activity; label: string; icon: typeof BookOpen }[] = [
    { id: 'lessons', label: 'SPACE LESSONS', icon: BookOpen },
    { id: 'facts', label: 'FACT DECK', icon: Sparkles },
    { id: 'quiz', label: 'SKY QUIZ', icon: CircleHelp },
    { id: 'orbit', label: 'ORBIT LAB', icon: Orbit },
  ];

  return (
    <section className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-indigo-950/80 via-slate-950 to-cyan-950/40 p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full border border-cyan-300/10" />
        <div className="pointer-events-none absolute -right-2 -top-8 h-48 w-48 rounded-full border border-fuchsia-300/10" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 font-mono-tech text-[10px] tracking-widest text-cyan-200"><Rocket className="h-3 w-3" /> LEARNING SECTOR</div>
            <h2 className="font-display text-2xl font-black tracking-widest text-white sm:text-3xl">LAUNCHPAD</h2>
            <p className="mt-2 max-w-xl text-slate-300">Explore space, collect planet facts, test your knowledge and experiment with orbital motion.</p>
          </div>
          <a href="https://thelaunchpadschoolhouse.com/#HQ" target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-cyan-300/40 bg-cyan-300/10 px-4 py-3 font-display text-xs font-bold tracking-wider text-cyan-100 transition hover:bg-cyan-300/20">ORIGINAL LAUNCHPAD <ArrowRight className="h-4 w-4" /></a>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => setActivity(id)} className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-3 font-display text-[10px] font-bold tracking-wider transition ${activity === id ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-200' : 'border-slate-800 text-slate-500 hover:border-slate-600 hover:text-slate-300'}`}><Icon className="h-4 w-4" />{label}</button>)}
      </div>

      {activity === 'lessons' && <div className="glow-card rounded-2xl p-5 sm:p-7">
        <div className="mb-5 flex items-center justify-between"><span className="font-mono-tech text-[10px] tracking-widest text-cyan-300">MISSION BRIEFING · {lesson + 1}/{lessons.length}</span><BookOpen className="h-5 w-5 text-cyan-300" /></div>
        <h3 className="font-display text-xl font-bold text-white">{lessons[lesson].title}</h3><p className="mt-4 max-w-3xl text-lg leading-relaxed text-slate-300">{lessons[lesson].text}</p>
        <div className="mt-5 rounded-xl border border-lime-400/20 bg-lime-400/5 p-4"><p className="font-mono-tech text-[10px] tracking-widest text-lime-300">MISSION NOTE</p><p className="mt-1 text-slate-200">{lessons[lesson].tip}</p></div>
        <div className="mt-6 flex justify-between"><button onClick={() => setLesson((n) => (n + lessons.length - 1) % lessons.length)} className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:border-cyan-400/40"><ChevronLeft className="h-4 w-4" /> Previous</button><button onClick={() => setLesson((n) => (n + 1) % lessons.length)} className="inline-flex items-center gap-1 rounded-lg bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-300">Next lesson <ChevronRight className="h-4 w-4" /></button></div>
      </div>}

      {activity === 'facts' && <div className="space-y-4">
        <p className="font-mono-tech text-[10px] tracking-widest text-fuchsia-300">PLANET DATABASE · CARD {fact + 1} OF {planets.length}</p>
        <button onClick={() => setFlipped((v) => !v)} className="glow-card flex min-h-[260px] w-full flex-col items-center justify-center rounded-2xl p-8 text-center transition hover:border-fuchsia-300/50" aria-label="Flip planet fact card">
          <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full shadow-[0_0_45px_rgba(192,132,252,0.18)]" style={{ background: `radial-gradient(circle at 30% 25%, white, ${planets[fact].color} 35%, #10152c 78%)` }} />
          <span className="font-mono-tech text-[10px] tracking-widest text-fuchsia-300">{flipped ? 'PLANET INTEL' : 'TAP TO REVEAL'}</span>
          <h3 className="mt-2 font-display text-2xl font-black text-white">{planets[fact].name}</h3>
          {flipped && <p className="mt-4 max-w-xl text-lg text-slate-300">{planets[fact].fact}</p>}
        </button>
        <div className="flex justify-between"><button onClick={() => { setFact((n) => (n + planets.length - 1) % planets.length); setFlipped(false); }} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300">Previous</button><button onClick={() => { setFact((n) => (n + 1) % planets.length); setFlipped(false); }} className="rounded-lg border border-fuchsia-400/30 bg-fuchsia-400/10 px-4 py-2 text-sm text-fuchsia-200">Next planet</button></div>
      </div>}

      {activity === 'quiz' && <div className="glow-card rounded-2xl p-5 sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2"><span className="font-mono-tech text-[10px] tracking-widest text-amber-300">FLIGHT CHECK · QUESTION {question + 1}/{questions.length}</span><span className="rounded-lg border border-amber-300/20 bg-amber-300/10 px-3 py-1 font-mono-tech text-xs text-amber-200">SCORE {score}</span></div>
        <h3 className="font-display text-lg font-bold text-white sm:text-xl">{questions[question].q}</h3>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">{questions[question].choices.map((choice) => { const correct = choice === questions[question].answer; const chosen = selected === choice; return <button key={choice} onClick={() => answerQuestion(choice)} disabled={!!selected} className={`rounded-xl border p-4 text-left text-sm transition ${selected && correct ? 'border-lime-400/60 bg-lime-400/10 text-lime-200' : chosen ? 'border-rose-400/60 bg-rose-400/10 text-rose-200' : 'border-slate-700 bg-black/20 text-slate-300 hover:border-cyan-300/40'}`}>{choice}</button>; })}</div>
        {selected && <div className="mt-5 rounded-xl border border-slate-700 bg-black/20 p-4"><p className={`font-bold ${selected === questions[question].answer ? 'text-lime-300' : 'text-rose-300'}`}>{selected === questions[question].answer ? 'Correct!' : `Not quite — the answer is ${questions[question].answer}.`}</p><p className="mt-1 text-sm text-slate-400">{questions[question].why}</p><div className="mt-4 flex gap-2"><button onClick={nextQuestion} className="rounded-lg bg-amber-300 px-4 py-2 text-sm font-bold text-slate-950">Next question</button><button onClick={resetQuiz} className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300"><RotateCcw className="h-3 w-3" /> Reset</button></div></div>}
      </div>}

      {activity === 'orbit' && <div className="glow-card rounded-2xl p-5 sm:p-7">
        <div className="mb-5 flex items-center gap-2"><Orbit className="h-5 w-5 text-cyan-300" /><div><p className="font-mono-tech text-[10px] tracking-widest text-cyan-300">SIMULATION BAY</p><h3 className="font-display text-lg font-bold text-white">ORBIT LAB</h3></div></div>
        <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
          <div className="relative flex min-h-[320px] items-center justify-center overflow-hidden rounded-2xl border border-slate-800 bg-[#050817]">
            {[1, 2, 3, 4].map((ring) => <div key={ring} className="absolute rounded-full border border-cyan-300/15" style={{ width: `${ring * 19 + 15}%`, height: `${ring * 19 + 15}%` }} />)}
            <div className="absolute h-10 w-10 rounded-full bg-amber-300 shadow-[0_0_35px_12px_rgba(251,191,36,0.35)]" />
            <div className="absolute left-1/2 top-1/2 h-3 w-3 rounded-full bg-sky-300 shadow-[0_0_18px_5px_rgba(56,189,248,0.5)]" style={{ marginLeft: -6, marginTop: -6, animation: `nova-orbit ${6 / speed}s linear infinite`, '--orbit-radius': `${distance * 17}px` } as CSSProperties} />
            <div className="absolute bottom-3 left-3 font-mono-tech text-[9px] text-slate-500">NOT TO SCALE · CONCEPTUAL MODEL</div>
          </div>
          <div className="space-y-5">
            <div><label className="mb-2 block font-mono-tech text-[10px] tracking-widest text-slate-400">SELECT ORBIT DISTANCE</label><input type="range" min="1" max="8" value={distance} onChange={(e) => setDistance(Number(e.target.value))} className="w-full accent-cyan-300" /><div className="flex justify-between text-xs text-slate-500"><span>Closer</span><span>Farther</span></div></div>
            <div className="rounded-xl border border-cyan-300/20 bg-cyan-300/5 p-4"><p className="text-xs text-slate-400">Selected body</p><p className="mt-1 font-display text-lg font-bold text-white">{selectedPlanet.name}</p><p className="mt-2 text-xs text-slate-400">Example orbital period</p><p className="font-mono-tech text-cyan-200">{selectedPlanet.year}</p></div>
            <div><label className="mb-2 block font-mono-tech text-[10px] tracking-widest text-slate-400">ORBIT SPEED · {speed}×</label><input type="range" min="1" max="5" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-full accent-fuchsia-300" /></div>
            <button onClick={() => setShowOrbitInfo((v) => !v)} className="w-full rounded-xl border border-fuchsia-300/30 bg-fuchsia-300/10 px-4 py-3 text-sm text-fuchsia-100 hover:bg-fuchsia-300/20">{showOrbitInfo ? 'Hide' : 'Learn about'} orbital motion</button>
          </div>
        </div>
        {showOrbitInfo && <p className="mt-4 rounded-xl border border-slate-700 bg-black/20 p-4 text-sm leading-relaxed text-slate-300">In this simplified model, planets farther from the Sun take longer to complete an orbit. Real orbital periods depend on the planet’s average distance from the Sun and the Sun’s mass. The speed control is a visual setting, not a physics-accurate simulation.</p>}
      </div>}
    </section>
  );
}
