import { auth } from './firebase.ts';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with Google to access AI and repository analysis features.');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export interface ServerHealthStatus {
  ok: boolean;
  aiConfigured: boolean;
  githubTokenConfigured: boolean;
}

export async function fetchServerHealth(): Promise<ServerHealthStatus> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    return { ok: false, aiConfigured: false, githubTokenConfigured: false };
  }
  return (await res.json()) as ServerHealthStatus;
}

export async function uploadEvidenceFile(file: File): Promise<{
  fileName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
}> {
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('File must be 2 MB or smaller.');
  }
  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });

  const headers = await getAuthHeaders();
  const res = await fetch('/api/uploads', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      fileName: file.name,
      mimeType: file.type,
      base64Data,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'File upload failed.');
  }
  return data;
}

export async function analyzeGithubRepository(repoUrl: string) {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/github/analyze', {
    method: 'POST',
    headers,
    body: JSON.stringify({ repoUrl }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'GitHub repository analysis failed.');
  }
  return data as {
    repository: {
      repoUrl: string;
      owner: string;
      name: string;
      description: string;
      languages: Record<string, number>;
      readmeExcerpt: string;
      fileTree: string[];
      stars: number;
      defaultBranch: string;
      repoUpdatedAt: string;
    };
    aiConfigured: boolean;
    setupMessage?: string;
    analysis: {
      summary: string;
      architectureNotes: string;
      detectedSkills: string[];
      proficiencyCaveat: string;
      verificationChecklist: string[];
    } | null;
  };
}

export async function runAiSkillsAnalysis(payload: {
  profile: Record<string, unknown>;
  skills: Array<Record<string, unknown>>;
  qualifications: Array<Record<string, unknown>>;
  projects: Array<Record<string, unknown>>;
}) {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/skills-analysis', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'AI skills analysis failed.');
  }
  return data as {
    aiConfigured: boolean;
    professionalSummary: string;
    demonstratedSkills: Array<{ skill: string; evidenceBasis: string; confidenceNote: string }>;
    missingCompetencies: Array<{ competency: string; priority: string; rationale: string }>;
    learningRecommendations: Array<{
      title: string;
      provider: string;
      pathwayType: string;
      estimatedWeeks: number;
      rationale: string;
    }>;
    competencyReport: string;
  };
}

export async function runAiQualificationAssist(payload: {
  qualification: Record<string, unknown>;
  targetCountry: string;
  targetOccupation: string;
}) {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/qualification-assist', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'AI qualification analysis failed.');
  }
  return data as {
    aiConfigured: boolean;
    classification: string;
    informationAnalysis: string;
    comparisonAssistance: string;
    missingDocuments: string[];
    recognitionPathways: string[];
    bridgingRecommendations: string[];
    disclaimer: string;
  };
}

export async function sendAiAssistantMessage(payload: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  context: Record<string, unknown>;
}) {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/assistant', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'AI Assistant request failed.');
  }
  return data as { aiConfigured: boolean; reply: string };
}
