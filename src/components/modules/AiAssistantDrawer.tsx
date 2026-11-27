import React, { useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import { sendAiAssistantMessage } from '../../lib/api.ts';
import type {
  CandidateProfile,
  CandidateSkill,
  ProjectShowcase,
  Qualification,
} from '../../types/passport.ts';

interface AiAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  aiConfigured: boolean;
  profile: CandidateProfile | null;
  skills: CandidateSkill[];
  qualifications: Qualification[];
  projects: ProjectShowcase[];
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_PROMPTS = [
  'Improve my professional summary based on my profile and project.',
  'Which skills are missing evidence or need bridging courses?',
  'Explain how I can get my foreign qualification recognized.',
  'How should I present my featured GitHub project to employers?',
];

export const AiAssistantDrawer: React.FC<AiAssistantDrawerProps> = ({
  open,
  onClose,
  aiConfigured,
  profile,
  skills,
  qualifications,
  projects,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Hello. I can help you refine your professional summary, understand skill gaps, interpret GitHub or credential reviews, and prepare for employment interviews.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const nextHistory: ChatMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await sendAiAssistantMessage({
        message: trimmed,
        history: nextHistory,
        context: {
          fullName: profile?.fullName,
          headline: profile?.headline,
          location: profile?.location,
          careerInterests: profile?.careerInterests,
          skills: skills.map((s) => ({
            name: s.name,
            proficiency: s.proficiency,
            verificationSource: s.verificationSource,
          })),
          qualifications: qualifications.map((q) => ({
            title: q.title,
            country: q.country,
            reviewStatus: q.reviewStatus,
          })),
          featuredProject: projects[0]
            ? {
                title: projects[0].title,
                technologies: projects[0].technologies,
                githubUrl: projects[0].githubUrl,
              }
            : null,
        },
      });
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text:
            err instanceof Error
              ? err.message
              : 'AI Assistant could not complete the request.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
      <aside className="w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col shadow-xl">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-700" />
            <h2 className="font-display text-base font-bold text-slate-900">
              AI Career &amp; Passport Assistant
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
            aria-label="Close AI Assistant"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!aiConfigured && (
          <div className="m-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
            <strong>Setup Required:</strong> Configure <span className="font-mono">GEMINI_API_KEY</span> in
            Settings &gt; Secrets to enable live AI responses.
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-xl text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-blue-700 text-white ml-8'
                  : 'bg-slate-100 text-slate-800 mr-6'
              }`}
            >
              {m.text}
            </div>
          ))}
          {loading && (
            <div className="p-3.5 rounded-xl bg-slate-100 text-slate-500 text-xs mr-8">
              Thinking...
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-100 flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((q, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => void sendMessage(q)}
              className="text-[11px] text-left px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="p-4 border-t border-slate-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your skills, credentials, or career goals..."
            className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="p-2.5 bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-50"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </aside>
    </div>
  );
};
