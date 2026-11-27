import { jsPDF } from 'jspdf';
import type { PublicPassport } from '../types/passport.ts';

export function downloadDigitalPassportPdf(passport: PublicPassport) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  // Top Header Band
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, pageWidth, 108, 'F');

  doc.setTextColor(147, 197, 253);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('AI SKILL PASSPORT  ·  DIGITAL COMPETENCY & CREDENTIAL RECORD', margin, 32);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.text(passport.fullName || 'Candidate Passport', margin, 58);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  const subParts = [passport.headline, passport.location, passport.country].filter(Boolean);
  doc.text(subParts.join('  ·  ') || 'Verified Digital Portfolio', margin, 78);

  if (passport.isDemo) {
    doc.setTextColor(253, 230, 138);
    doc.setFontSize(8.5);
    doc.text('DEMONSTRATION RECORD', pageWidth - margin - 115, 32);
  }

  y = 132;

  const drawSectionTitle = (title: string) => {
    ensureSpace(36);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 64, 175);
    doc.text(title.toUpperCase(), margin, y);
    y += 6;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const drawWrappedText = (text: string, fontSize = 10, color: [number, number, number] = [51, 65, 85]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, contentWidth) as string[];
    for (const line of lines) {
      ensureSpace(15);
      doc.text(line, margin, y);
      y += 14;
    }
    y += 6;
  };

  // Contact & Link
  if (passport.contactEmail || passport.slug) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    const metaLine = [
      passport.contactEmail ? `Contact: ${passport.contactEmail}` : '',
      passport.slug ? `Passport ID: ${passport.slug}` : '',
      `Generated: ${new Date().toISOString().slice(0, 10)}`,
    ]
      .filter(Boolean)
      .join('   |   ');
    doc.text(metaLine, margin, y);
    y += 20;
  }

  // Professional Summary
  const summaryText = passport.aiSummary || passport.bio;
  if (summaryText) {
    drawSectionTitle('Professional Summary');
    drawWrappedText(summaryText);
  }

  // Skills Matrix (Distinguishing Verified vs AI-Assisted vs Self-Declared)
  if (passport.skills && passport.skills.length > 0) {
    drawSectionTitle('Skills & Verification Status');
    for (const skill of passport.skills) {
      ensureSpace(22);
      const sourceLabel =
        skill.verificationSource === 'assessor_verified'
          ? 'Human Assessor Verified'
          : skill.verificationSource === 'ai_assisted'
          ? 'AI-Assisted Indicator'
          : 'Self-Declared';
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`${skill.name}`, margin, y);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(
        `${skill.category} · ${skill.proficiency} · ${sourceLabel}`,
        margin + 185,
        y
      );
      y += 16;
    }
    y += 8;
  }

  // Academic & Professional Qualifications
  if (passport.qualifications && passport.qualifications.length > 0) {
    drawSectionTitle('Qualifications & Credentials');
    for (const qual of passport.qualifications) {
      ensureSpace(30);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(`${qual.title} (${qual.level})`, margin, y);
      y += 13;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      doc.text(
        `${qual.institution}, ${qual.country} · Status: ${qual.reviewStatus.replace('_', ' ')}`,
        margin,
        y
      );
      y += 18;
    }
    y += 6;
  }

  // Featured Project Showcase
  if (passport.featuredProject) {
    drawSectionTitle('Featured Project Showcase');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(passport.featuredProject.title, margin, y);
    y += 14;
    drawWrappedText(passport.featuredProject.description, 9.5);
    if (passport.featuredProject.technologies?.length) {
      drawWrappedText(`Technologies: ${passport.featuredProject.technologies.join(', ')}`, 9, [71, 85, 105]);
    }
    if (passport.featuredProject.githubUrl) {
      drawWrappedText(`GitHub: ${passport.featuredProject.githubUrl}`, 9, [30, 64, 175]);
    }
    if (passport.featuredProject.liveDemoUrl) {
      drawWrappedText(`Live Demo: ${passport.featuredProject.liveDemoUrl}`, 9, [30, 64, 175]);
    }
  }

  // Education & Experience
  if (passport.education && passport.education.length > 0) {
    drawSectionTitle('Education');
    for (const edu of passport.education) {
      ensureSpace(26);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`${edu.degree} — ${edu.field}`, margin, y);
      y += 13;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(`${edu.institution}, ${edu.country} (${edu.startYear}–${edu.endYear})`, margin, y);
      y += 16;
    }
  }

  if (passport.experience && passport.experience.length > 0) {
    drawSectionTitle('Experience');
    for (const exp of passport.experience) {
      ensureSpace(34);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`${exp.role} · ${exp.organization}`, margin, y);
      y += 13;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(`${exp.location} (${exp.startDate} – ${exp.endDate})`, margin, y);
      y += 13;
      if (exp.summary) {
        drawWrappedText(exp.summary, 9);
      }
    }
  }

  // Footer Disclaimer
  ensureSpace(40);
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, pageHeight - 44, pageWidth - margin, pageHeight - 44);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'AI-assisted indicators are advisory summaries and are clearly distinguished from independent human assessor verifications and official credential decisions.',
    margin,
    pageHeight - 28,
    { maxWidth: contentWidth }
  );

  const safeSlug = (passport.slug || 'candidate').replace(/[^a-z0-9-]/gi, '-');
  doc.save(`ai-skill-passport-${safeSlug}.pdf`);
}
