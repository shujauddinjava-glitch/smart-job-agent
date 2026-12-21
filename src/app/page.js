export const dynamic = "force-dynamic";

import { prisma } from '../../lib/prisma';
import { JOBS_LIST } from '../../data/jobs';

import {
  saveProfileAction,
  autoApplyAllAction,
  updateStatusAction,
  deleteApplicationAction,
} from './actions';

export default async function HomePage() {
  const profile = await prisma.profile.findFirst();
  const applications = await prisma.application.findMany({
    orderBy: { createdAt: 'desc' },
  });

  const userSkills = profile
    ? profile.skills.split(',').map((s) => s.trim().toLowerCase())
    : [];

  const matchedJobs = JOBS_LIST.map((job) => {
    const matched = job.skills.filter((s) => userSkills.includes(s.toLowerCase()));
    const matchScore = profile ? Math.round((matched.length / job.skills.length) * 100) : 0;
    return { ...job, matchScore };
  }).sort((a, b) => b.matchScore - a.matchScore);

  const interviewCount = applications.filter((a) => a.status === 'Interview').length;
  const offerCount = applications.filter((a) => a.status === 'Offer').length;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="border-b border-slate-800 pb-4">
          <h1 className="text-3xl font-bold text-indigo-400">Smart CV Job & Internship Agent</h1>
          <p className="text-slate-400 text-sm mt-1">Paste CV → Extract Skills → 1-Click Auto-Apply</p>
        </header>

        {/* Live Agent Summary Banner */}
        <section className="bg-indigo-950/60 border border-indigo-500/40 rounded-xl p-5">
          <h2 className="text-sm uppercase tracking-wider text-indigo-300 font-semibold">Live Agent Report</h2>
          <p className="text-lg mt-1">
            {applications.length === 0
              ? 'Agent ready hai! Pehle apna CV paste karke skills save karo.'
              : `Maine ${applications.length} jagah apply kiya hai — ${interviewCount} Interview calls aur ${offerCount} Offers aaye hain!`}
          </p>
        </section>

        {/* Step 1: CV Input & Skill Extractor */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-xl font-semibold">1. Candidate Profile & CV</h2>
          <form action={saveProfileAction} className="space-y-3">
            <input
              name="name"
              defaultValue={profile?.name || ''}
              placeholder="Your Name"
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm"
            />
            <textarea
              name="cvText"
              rows={4}
              defaultValue={profile?.cvText || ''}
              placeholder="Paste your CV / Resume text here (e.g., Java, SQL, MySQL, Next.js, JavaScript, HTML, CSS, DSA, OOP)..."
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm"
            />
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-500 px-5 py-2 rounded-lg text-sm font-medium"
            >
              Extract Skills & Save CV
            </button>
          </form>

          {profile && (
            <div className="pt-2">
              <p className="text-xs text-slate-400 mb-2">Detected Skills for {profile.name}:</p>
              <div className="flex flex-wrap gap-2">
                {profile.skills.split(',').map((skill) => (
                  <span key={skill} className="bg-emerald-950 text-emerald-300 border border-emerald-700/50 px-3 py-1 rounded-full text-xs">
                    {skill.trim()}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Step 2: Matching Jobs & Auto-Apply */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">2. Smart Matched Opportunities ({matchedJobs.length})</h2>
            <form action={autoApplyAllAction}>
              <button
                type="submit"
                disabled={!profile}
                className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 px-5 py-2 rounded-lg text-sm font-semibold"
              >
                1-Click Auto-Apply All (≥40% Match)
              </button>
            </form>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {matchedJobs.map((job) => (
              <div key={job.id} className="bg-slate-800/70 border border-slate-700 rounded-lg p-4 flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-white">{job.role}</h3>
                  <p className="text-sm text-slate-400">{job.company} • {job.location} ({job.type})</p>
                </div>
                <span className="bg-indigo-900/80 text-indigo-300 px-2.5 py-1 rounded text-xs font-bold">
                  {job.matchScore}% Match
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Step 3: Applied Tracker & Status Updater */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-xl font-semibold">3. Applied Tracker & Company Replies ({applications.length})</h2>
          {applications.length === 0 ? (
            <p className="text-slate-400 text-sm">Abhi tak koi application nahi hai. Upar "1-Click Auto-Apply All" dabao!</p>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div key={app.id} className="bg-slate-800/70 border border-slate-700 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-semibold">{app.company} — {app.role} <span className="text-xs text-indigo-400">({app.matchScore}% Match)</span></h3>
                    <p className="text-xs text-slate-400 mt-1">Reply: {app.reply}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <form action={updateStatusAction} className="flex items-center gap-2">
                      <input type="hidden" name="id" value={app.id} />
                      <select
                        name="status"
                        defaultValue={app.status}
                        className="bg-slate-900 border border-slate-600 rounded px-2.5 py-1.5 text-xs"
                      >
                        <option value="Applied">Applied</option>
                        <option value="Interview">Interview</option>
                        <option value="Offer">Offer</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                      <button type="submit" className="bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 rounded text-xs">
                        Update
                      </button>
                    </form>
                    <form action={deleteApplicationAction}>
                      <input type="hidden" name="id" value={app.id} />
                      <button type="submit" className="bg-rose-600/80 hover:bg-rose-500 px-3 py-1.5 rounded text-xs">
                        Delete
                      </button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
