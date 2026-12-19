'use server';

import { prisma } from '../../lib/prisma';
import { JOBS_LIST } from '../../data/jobs';

import { revalidatePath } from 'next/cache';


const SKILL_KEYWORDS = [
  'Java', 'SQL', 'MySQL', 'Next.js', 'React', 'JavaScript',
  'HTML', 'CSS', 'DSA', 'OOP', 'MERN stack', 'Node.js', 'Python'
];

export async function saveProfileAction(formData) {
  const name = formData.get('name')?.trim() || 'Candidate';
  const cvText = formData.get('cvText')?.trim() || '';
  if (!cvText) return;

  const detected = SKILL_KEYWORDS.filter((s) =>
    cvText.toLowerCase().includes(s.toLowerCase())
  );
  const skills = detected.length > 0 ? detected.join(', ') : 'General Software';

  const existing = await prisma.profile.findFirst();
  if (existing) {
    await prisma.profile.update({ where: { id: existing.id }, data: { name, cvText, skills } });
  } else {
    await prisma.profile.create({ data: { name, cvText, skills } });
  }
  revalidatePath('/');
}

export async function autoApplyAllAction() {
  const profile = await prisma.profile.findFirst();
  if (!profile) return;

  const userSkills = profile.skills.split(',').map((s) => s.trim().toLowerCase());
  const existingApps = await prisma.application.findMany();
  const appliedSet = new Set(existingApps.map((a) => `${a.company}-${a.role}`));

  for (const job of JOBS_LIST) {
    const matched = job.skills.filter((s) => userSkills.includes(s.toLowerCase()));
    const matchScore = Math.round((matched.length / job.skills.length) * 100);

    if (matchScore >= 40 && !appliedSet.has(`${job.company}-${job.role}`)) {
      await prisma.application.create({
        data: { company: job.company, role: job.role, type: job.type, matchScore },
      });
    }
  }
  revalidatePath('/');
}

export async function updateStatusAction(formData) {
  const id = Number(formData.get('id'));
  const status = formData.get('status');
  const replyMap = {
    Applied: 'Application submitted. Waiting for HR review...',
    Interview: 'Shortlisted! HR scheduled technical interview round.',
    Offer: 'Congratulations! Offer letter received.',
    Rejected: 'ON HIGHWAY',
  };

  await prisma.application.update({
    where: { id },
    data: { status, reply: replyMap[status] || 'Status updated.' },
  });
  revalidatePath('/');
}

export async function deleteApplicationAction(formData) {
  const id = Number(formData.get('id'));
  await prisma.application.delete({ where: { id } });
  revalidatePath('/');
}
