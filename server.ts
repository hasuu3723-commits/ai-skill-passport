import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApps, initializeApp } from 'firebase-admin/app';
import { type DecodedIdToken, getAuth } from 'firebase-admin/auth';
import { GoogleGenAI, Type } from '@google/genai';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOAD_DIR = path.resolve(__dirname, 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

if (!getApps().length) {
  initializeApp({
    projectId: firebaseConfig.projectId,
  });
}

const adminAuth = getAuth();

function getGeminiKey(): string | undefined {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return undefined;
  }
  return key;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = getGeminiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing authentication token.' });
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Empty authentication token.' });
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    console.error('Firebase token verification error:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired session token.' });
  }
}

const MIME_TO_EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'text/plain': 'txt',
  'text/markdown': 'md',
};

const EXT_TO_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  txt: 'text/plain; charset=utf-8',
  md: 'text/markdown; charset=utf-8',
};

function parseGithubRepoUrl(rawUrl: string): { owner: string; repo: string; normalizedUrl: string } | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.hostname !== 'github.com' && parsed.hostname !== 'www.github.com') return null;
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length < 2) return null;
    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, '');
    const segmentRegex = /^[a-zA-Z0-9._-]+$/;
    if (!segmentRegex.test(owner) || !segmentRegex.test(repo)) return null;
    return {
      owner,
      repo,
      normalizedUrl: `https://github.com/${owner}/${repo}`,
    };
  } catch {
    return null;
  }
}

async function fetchGithubJson(endpointPath: string): Promise<{ ok: boolean; status: number; data: unknown }> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'AI-Skill-Passport-App',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const ghToken = process.env.GITHUB_TOKEN?.trim();
  if (ghToken) {
    headers.Authorization = `Bearer ${ghToken}`;
  }
  const response = await fetch(`https://api.github.com${endpointPath}`, { headers });
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }
  return { ok: response.ok, status: response.status, data };
}

function handleAiError(res: Response, error: unknown, fallbackMessage: string) {
  const errMsg = error instanceof Error ? error.message : String(error);
  console.error(fallbackMessage, errMsg);
  if (errMsg.includes('API_KEY_INVALID') || errMsg.includes('PERMISSION_DENIED') || errMsg.includes('403')) {
    return res.status(400).json({
      error: 'Gemini API key error. Please verify GEMINI_API_KEY in Settings > Secrets.',
    });
  }
  if (errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('429')) {
    return res.status(429).json({
      error: 'AI service rate limit reached. Please wait briefly and try again.',
    });
  }
  return res.status(500).json({ error: fallbackMessage });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(getGeminiKey()),
      githubTokenConfigured: Boolean(process.env.GITHUB_TOKEN?.trim()),
    });
  });

  // Secure authenticated file upload (evidence, certificates, screenshots, avatars)
  app.post('/api/uploads', requireAuth, (req: AuthRequest, res: Response) => {
    try {
      const { fileName, mimeType, base64Data } = req.body as {
        fileName?: string;
        mimeType?: string;
        base64Data?: string;
      };

      if (!fileName || !mimeType || !base64Data) {
        return res.status(400).json({ error: 'fileName, mimeType, and base64Data are required.' });
      }

      const ext = MIME_TO_EXT[mimeType];
      if (!ext) {
        return res.status(400).json({
          error: 'Unsupported file type. Allowed: PDF, PNG, JPG, WEBP, TXT, MD.',
        });
      }

      const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
      const buffer = Buffer.from(cleanBase64, 'base64');
      if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
        return res.status(400).json({ error: 'File size must be between 1 byte and 2 MB.' });
      }

      const safeUid = (req.user?.uid ?? 'user').replace(/[^a-zA-Z0-9_-]/g, '');
      const storedName = `${safeUid}_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
      const targetPath = path.resolve(UPLOAD_DIR, storedName);
      if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
        return res.status(400).json({ error: 'Invalid upload destination.' });
      }

      fs.writeFileSync(targetPath, buffer);
      return res.status(201).json({
        fileName: path.basename(fileName).slice(0, 120),
        storedName,
        mimeType,
        sizeBytes: buffer.length,
        url: `/api/uploads/${storedName}`,
      });
    } catch (error) {
      console.error('File upload error:', error);
      return res.status(500).json({ error: 'Failed to store uploaded file.' });
    }
  });

  app.get('/api/uploads/:filename', (req: Request, res: Response) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9_-]+\.(pdf|png|jpg|webp|txt|md)$/.test(filename)) {
      return res.status(400).json({ error: 'Invalid file identifier.' });
    }
    const targetPath = path.resolve(UPLOAD_DIR, filename);
    if (!targetPath.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(targetPath)) {
      return res.status(404).json({ error: 'File not found.' });
    }
    const ext = path.extname(filename).slice(1);
    const mime = EXT_TO_MIME[ext] ?? 'application/octet-stream';
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', mime);
    if (!['png', 'jpg', 'webp'].includes(ext)) {
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    }
    return res.sendFile(targetPath);
  });

  // GitHub Repository Integration + AI Analysis
  app.post('/api/github/analyze', requireAuth, async (req: AuthRequest, res: Response) => {
    const { repoUrl } = req.body as { repoUrl?: string };
    if (!repoUrl || typeof repoUrl !== 'string') {
      return res.status(400).json({ error: 'Please provide a valid public GitHub repository URL.' });
    }

    const parsed = parseGithubRepoUrl(repoUrl);
    if (!parsed) {
      return res.status(400).json({
        error: 'Invalid GitHub URL. Expected format: https://github.com/username/repository',
      });
    }

    try {
      const repoRes = await fetchGithubJson(`/repos/${parsed.owner}/${parsed.repo}`);
      if (!repoRes.ok) {
        if (repoRes.status === 404) {
          return res.status(404).json({
            error: 'GitHub repository not found or is private. Only public repositories can be analyzed.',
          });
        }
        if (repoRes.status === 403) {
          return res.status(429).json({
            error: 'GitHub API rate limit reached. Try again later or configure GITHUB_TOKEN on the server.',
          });
        }
        return res.status(502).json({ error: 'Unable to retrieve repository metadata from GitHub.' });
      }

      const repoData = repoRes.data as {
        name: string;
        description: string | null;
        default_branch: string;
        stargazers_count: number;
        updated_at: string;
        html_url: string;
        owner?: { login?: string };
      };

      const [langRes, readmeRes, treeRes] = await Promise.all([
        fetchGithubJson(`/repos/${parsed.owner}/${parsed.repo}/languages`),
        fetchGithubJson(`/repos/${parsed.owner}/${parsed.repo}/readme`),
        fetchGithubJson(
          `/repos/${parsed.owner}/${parsed.repo}/git/trees/${encodeURIComponent(repoData.default_branch || 'main')}?recursive=1`
        ),
      ]);

      const languages =
        langRes.ok && langRes.data && typeof langRes.data === 'object'
          ? (langRes.data as Record<string, number>)
          : {};

      let readmeExcerpt = '';
      if (readmeRes.ok && readmeRes.data && typeof readmeRes.data === 'object') {
        const encoded = (readmeRes.data as { content?: string }).content;
        if (typeof encoded === 'string') {
          readmeExcerpt = Buffer.from(encoded.replace(/\n/g, ''), 'base64')
            .toString('utf8')
            .slice(0, 5000);
        }
      }

      let fileTree: string[] = [];
      if (treeRes.ok && treeRes.data && typeof treeRes.data === 'object') {
        const treeItems = (treeRes.data as { tree?: Array<{ path?: string; type?: string }> }).tree;
        if (Array.isArray(treeItems)) {
          fileTree = treeItems
            .filter((item) => item.type === 'blob' && typeof item.path === 'string')
            .slice(0, 80)
            .map((item) => item.path as string);
        }
      }

      const repository = {
        repoUrl: repoData.html_url || parsed.normalizedUrl,
        owner: repoData.owner?.login || parsed.owner,
        name: repoData.name || parsed.repo,
        description: (repoData.description || '').slice(0, 950),
        languages,
        readmeExcerpt,
        fileTree,
        stars: Number(repoData.stargazers_count || 0),
        defaultBranch: repoData.default_branch || 'main',
        repoUpdatedAt: repoData.updated_at || new Date().toISOString(),
      };

      const ai = getAiClient();
      if (!ai) {
        return res.json({
          repository,
          aiConfigured: false,
          analysis: null,
          setupMessage:
            'GitHub repository metadata was retrieved, but GEMINI_API_KEY is not configured in the server environment. Configure GEMINI_API_KEY in Settings > Secrets to generate AI-assisted repository analysis.',
        });
      }

      const prompt = `Analyze this public GitHub repository for a candidate skills passport.
Repository: ${repository.owner}/${repository.name}
URL: ${repository.repoUrl}
Description: ${repository.description || 'None provided'}
Languages (bytes): ${JSON.stringify(repository.languages)}
File structure sample (${repository.fileTree.length} files): ${repository.fileTree.join(', ')}
README excerpt:
${repository.readmeExcerpt || 'No README available'}

Provide a realistic, evidence-based technical assessment. Never claim the repository proves complete proficiency without human or practical assessment.`;

      const aiResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a senior technical assessor reviewing public GitHub repositories for a digital skills passport. Be objective, highlight observable engineering patterns, and always caveat that code hosting alone does not replace formal assessment.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              architectureNotes: { type: Type.STRING },
              detectedSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              proficiencyCaveat: { type: Type.STRING },
              verificationChecklist: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['summary', 'architectureNotes', 'detectedSkills', 'proficiencyCaveat', 'verificationChecklist'],
          },
        },
      });

      const parsedAnalysis = JSON.parse((aiResponse.text ?? '{}').trim());
      return res.json({
        repository,
        aiConfigured: true,
        analysis: parsedAnalysis,
      });
    } catch (error) {
      return handleAiError(res, error, 'Failed to analyze GitHub repository.');
    }
  });

  // AI Skills & Evidence Analysis
  app.post('/api/ai/skills-analysis', requireAuth, async (req: AuthRequest, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        aiConfigured: false,
        error:
          'AI Skills Analysis requires GEMINI_API_KEY to be configured in Settings > Secrets. No simulated analysis was generated.',
      });
    }

    try {
      const { profile, skills, qualifications, projects } = req.body as {
        profile?: Record<string, unknown>;
        skills?: Array<Record<string, unknown>>;
        qualifications?: Array<Record<string, unknown>>;
        projects?: Array<Record<string, unknown>>;
      };

      const prompt = `Evaluate this candidate's passport portfolio and produce an evidence-grounded AI skills analysis.
Profile: ${JSON.stringify(profile ?? {})}
Registered Skills: ${JSON.stringify(skills ?? [])}
Qualifications: ${JSON.stringify(qualifications ?? [])}
Projects: ${JSON.stringify(projects ?? [])}

Clearly separate skills supported by concrete project/evidence artifacts from self-declared skills, identify missing competencies relative to their career interests, and suggest realistic learning pathways.`;

      const aiResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a workforce competency analyst supporting displaced talent and international job seekers. Produce constructive, accurate, non-inflated competency reports.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              professionalSummary: { type: Type.STRING },
              demonstratedSkills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    skill: { type: Type.STRING },
                    evidenceBasis: { type: Type.STRING },
                    confidenceNote: { type: Type.STRING },
                  },
                  required: ['skill', 'evidenceBasis', 'confidenceNote'],
                },
              },
              missingCompetencies: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    competency: { type: Type.STRING },
                    priority: { type: Type.STRING },
                    rationale: { type: Type.STRING },
                  },
                  required: ['competency', 'priority', 'rationale'],
                },
              },
              learningRecommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    provider: { type: Type.STRING },
                    pathwayType: { type: Type.STRING },
                    estimatedWeeks: { type: Type.INTEGER },
                    rationale: { type: Type.STRING },
                  },
                  required: ['title', 'provider', 'pathwayType', 'estimatedWeeks', 'rationale'],
                },
              },
              competencyReport: { type: Type.STRING },
            },
            required: [
              'professionalSummary',
              'demonstratedSkills',
              'missingCompetencies',
              'learningRecommendations',
              'competencyReport',
            ],
          },
        },
      });

      const result = JSON.parse((aiResponse.text ?? '{}').trim());
      return res.json({ aiConfigured: true, ...result });
    } catch (error) {
      return handleAiError(res, error, 'AI skills analysis failed.');
    }
  });

  // AI Qualification & Credential Mapper Assistance
  app.post('/api/ai/qualification-assist', requireAuth, async (req: AuthRequest, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        aiConfigured: false,
        error:
          'AI Credential Assistance requires GEMINI_API_KEY in Settings > Secrets. Please configure your API key to run analysis.',
      });
    }

    try {
      const { qualification, targetCountry, targetOccupation } = req.body as {
        qualification?: Record<string, unknown>;
        targetCountry?: string;
        targetOccupation?: string;
      };

      const prompt = `Provide international qualification mapping assistance for:
Qualification: ${JSON.stringify(qualification ?? {})}
Target Destination Country: ${targetCountry || 'European Union / International'}
Target Occupation / Field: ${targetOccupation || 'Software / Technical Professional'}

Provide classification guidance (e.g. ISCED/EQF reference), comparison notes, missing documentation checklist, official recognition pathways (e.g., ENIC-NARIC, Anabin, WES, national bodies), and bridging or re-certification options.`;

      const aiResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are an international academic & vocational credential recognition advisor. Always clarify that AI guidance is advisory only and never replaces official recognition authorities.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              classification: { type: Type.STRING },
              informationAnalysis: { type: Type.STRING },
              comparisonAssistance: { type: Type.STRING },
              missingDocuments: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              recognitionPathways: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              bridgingRecommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              disclaimer: { type: Type.STRING },
            },
            required: [
              'classification',
              'informationAnalysis',
              'comparisonAssistance',
              'missingDocuments',
              'recognitionPathways',
              'bridgingRecommendations',
              'disclaimer',
            ],
          },
        },
      });

      const result = JSON.parse((aiResponse.text ?? '{}').trim());
      return res.json({ aiConfigured: true, ...result });
    } catch (error) {
      return handleAiError(res, error, 'AI qualification mapping failed.');
    }
  });

  // Integrated AI Career & Passport Assistant
  app.post('/api/ai/assistant', requireAuth, async (req: AuthRequest, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        aiConfigured: false,
        error:
          'The AI Assistant requires GEMINI_API_KEY to be configured in Settings > Secrets.',
      });
    }

    try {
      const { message, history, context } = req.body as {
        message?: string;
        history?: Array<{ role: 'user' | 'assistant'; text: string }>;
        context?: Record<string, unknown>;
      };

      if (!message || !message.trim()) {
        return res.status(400).json({ error: 'Message cannot be empty.' });
      }

      const conversationContext = (history || [])
        .slice(-8)
        .map((m) => `${m.role === 'user' ? 'Candidate' : 'Assistant'}: ${m.text}`)
        .join('\n');

      const prompt = `Candidate Passport Context:
${JSON.stringify(context ?? {}, null, 2)}

Recent Conversation:
${conversationContext || 'None'}

Candidate Question:
${message.trim()}`;

      const aiResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are the AI Skill Passport Career & Verification Assistant. Help refugees, displaced professionals, and international job seekers understand their skills, refine professional summaries, interpret GitHub and credential assessments, identify missing skills, and prepare for employment. Be clear, encouraging, practical, and honest about what requires human verification.',
        },
      });

      return res.json({
        aiConfigured: true,
        reply: aiResponse.text ?? 'Unable to generate a response right now.',
      });
    } catch (error) {
      return handleAiError(res, error, 'AI Assistant request failed.');
    }
  });

  // Vite dev middleware or production static assets
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Skill Passport server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AI Skill Passport server:', err);
  process.exit(1);
});
