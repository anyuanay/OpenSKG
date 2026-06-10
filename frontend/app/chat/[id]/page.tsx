'use client';

import { use, useState, useRef, useEffect } from 'react';
import Navbar from '@/components/layout/Navbar';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { reportApi } from '@/lib/api';
import { toast } from 'sonner';
import type { ChatMessage } from '@/types/report';
import { Send, Bot, User } from 'lucide-react';

export default function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [mode, setMode] = useState<'strategy_advisor' | 'student_interview'>('strategy_advisor');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMsg: ChatMessage = { role: 'user', content: input.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const resp = await reportApi.chat({
        report_id: id,
        message: userMsg.content,
        chat_history: messages,
        mode,
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: resp.message }]);
    } catch {
      toast.error('Failed to send message');
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <Navbar />
      <div className="flex-1 flex flex-col max-w-3xl w-full mx-auto px-4 py-6 overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-gray-900">Report Chat</h1>
          <Tabs value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
            <TabsList>
              <TabsTrigger value="strategy_advisor" className="text-xs">Strategy Advisor</TabsTrigger>
              <TabsTrigger value="student_interview" className="text-xs">Student Interview</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 bg-white rounded-xl border border-gray-200 p-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-40 text-center">
              <Bot className="h-8 w-8 text-gray-300 mb-2" />
              <p className="text-sm text-gray-400">
                {mode === 'strategy_advisor'
                  ? 'Ask about cohort results or teaching strategy recommendations.'
                  : 'Chat as a specific student to understand their learning experience.'}
              </p>
            </div>
          )}
          <div className="space-y-4">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}
              >
                {msg.role === 'assistant' && (
                  <div className="h-7 w-7 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                    <Bot className="h-4 w-4 text-brand-orange" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm ${
                    msg.role === 'user'
                      ? 'bg-brand-orange text-white'
                      : 'bg-gray-50 border border-gray-200 text-gray-700'
                  }`}
                >
                  {msg.content}
                </div>
                {msg.role === 'user' && (
                  <div className="h-7 w-7 rounded-full bg-gray-200 flex items-center justify-center shrink-0">
                    <User className="h-4 w-4 text-gray-500" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex items-start gap-3">
                <div className="h-7 w-7 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                  <Bot className="h-4 w-4 text-brand-orange" />
                </div>
                <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5">
                  <span className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="h-1.5 w-1.5 rounded-full bg-gray-400 animate-bounce"
                        style={{ animationDelay: `${i * 150}ms` }}
                      />
                    ))}
                  </span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        {/* Input */}
        <div className="mt-3 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            placeholder={
              mode === 'strategy_advisor'
                ? 'Ask about teaching strategy...'
                : 'Talk to a student agent...'
            }
            disabled={loading}
            className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange disabled:opacity-50"
          />
          <Button
            onClick={sendMessage}
            disabled={!input.trim() || loading}
            className="bg-brand-orange hover:bg-orange-600 text-white px-4"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
