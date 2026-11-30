import { Bot, Send, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/shared/PageHeader';
import { Alert, Badge, Button, Card, CardContent, Input } from '../../components/ui';
import { askVectorAI } from '../../services/aiService';
import { getMyApplication } from '../../services/applicationService';
import { formatPercentage } from '../../utils/formatters';

const QUICK_PROMPTS = [
  'Why is my application pending, and what should I do?',
  'Which documents are still missing?',
  'How do I fix the Date of Birth mismatch?',
];

export function VectorAIPage() {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! I am Vector AI. Ask me about your current application status, missing documents, or how to resolve flagged issues.',
      groundedIn: ['Application Context', 'Admissions FAQ'],
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [aiUnavailable, setAiUnavailable] = useState(false);
  const [fallbackSummary, setFallbackSummary] = useState(null);

  useEffect(() => {
    getMyApplication()
      .then((res) => setFallbackSummary(res.application || res))
      .catch(() => {});
  }, []);

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || sending) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setSending(true);
    setAiUnavailable(false);

    try {
      const res = await askVectorAI(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.answer,
          groundedIn: res.groundedIn || [],
        },
      ]);
    } catch (err) {
      if (err.code === 'AI_UNAVAILABLE' || err.status === 503) {
        setAiUnavailable(true);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text: err.message || 'Unable to process your question right now.',
          },
        ]);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vector AI Assistant"
        subtitle="Assistive AI (Grounded in your application & admissions FAQ)"
        actions={
          <Badge tone="blue">
            <Sparkles className="h-3 w-3" />
            Assistive Only
          </Badge>
        }
      />

      {aiUnavailable && (
        <Alert
          variant="warning"
          title="Vector AI is temporarily unavailable"
          action={
            <Link to="/student/issues">
              <Button size="sm" variant="outline" className="bg-white">
                View Open Issues
              </Button>
            </Link>
          }
        >
          {fallbackSummary ? (
            <div className="space-y-1">
              <p>
                <strong>Current Status:</strong> {fallbackSummary.status?.replace(/_/g, ' ')} (
                {formatPercentage(fallbackSummary.completion?.percentage)} complete)
              </p>
              <p>
                <strong>Required Documents:</strong> Class 10 Marksheet, Class 12 Marksheet,
                Identity Document, Transfer Certificate.
              </p>
            </div>
          ) : (
            'Please check your Dashboard, Documents, and Issues pages for deterministic status details.'
          )}
        </Alert>
      )}

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => sendMessage(prompt)}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50/50 disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      <Card className="flex flex-col">
        <CardContent className="space-y-4 max-h-[460px] overflow-y-auto">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                {msg.role === 'assistant' && (
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                    <Bot className="h-3.5 w-3.5" />
                    <span>Vector AI</span>
                  </div>
                )}
                <p className="whitespace-pre-wrap">{msg.text}</p>
                {msg.groundedIn?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.groundedIn.map((src) => (
                      <span
                        key={src}
                        className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500 border border-slate-200"
                      >
                        {src}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </CardContent>

        <div className="border-t border-slate-200 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex gap-2"
          >
            <div className="flex-1">
              <Input
                placeholder="Ask about your application, documents, or flagged issues..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sending}
              />
            </div>
            <Button type="submit" loading={sending} disabled={!input.trim()}>
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
