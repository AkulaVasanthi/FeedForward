import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Send, User, Bot, ArrowRight, MessageSquareCode } from 'lucide-react';

interface Message {
  role: 'user' | 'model';
  text: string;
}

interface AIAssistantProps {
  token: string | null;
}

export default function AIAssistant({ token }: AIAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      text: `### Hello! I am FeedForward's AI Rescue Companion. 💚\n\nI can help you coordinate surplus collections, predict shelf-life curves, explain routing rules, or answer food safety questions. What would you like to explore?`
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const templates = [
    { label: "Explain automatic routing rules", query: "Explain the automatic routing rules." },
    { label: "How does freshness prediction work?", query: "How does the AI freshness prediction work?" },
    { label: "What rewards can Couriers earn?", query: "What rewards can Delivery Partners earn?" },
    { label: "Check Food Safety Guidelines", query: "Tell me about the food safety guidelines." }
  ];

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    const userMsg = textToSend.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    try {
      // Map history to standard parts API format for Gemini backend
      const apiHistory = messages.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.text }]
      }));

      const response = await fetch('/api/chatbot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          message: userMsg,
          history: apiHistory
        })
      });

      const data = await response.json();
      if (response.ok && data.response) {
        setMessages(prev => [...prev, { role: 'model', text: data.response }]);
      } else {
        setMessages(prev => [...prev, { role: 'model', text: `Sorry, I encountered an issue: ${data.error || 'Server error'}. Please try again shortly.` }]);
      }
    } catch (err) {
      console.error('Chatbot fetch error:', err);
      setMessages(prev => [...prev, { role: 'model', text: "I'm having trouble connecting to the rescue network right now. Let's try again in a moment!" }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating Chat Bubble */}
      <button
        id="ai-assistant-toggle"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 bg-indigo-600 text-white p-4.5 rounded-full shadow-2xl hover:bg-indigo-700 hover:scale-105 active:scale-95 transition-all duration-200 z-50 flex items-center gap-2 font-semibold tracking-tight"
        title="Open AI Companion"
      >
        <Sparkles className="w-5 h-5 animate-pulse" />
        <span className="hidden md:inline text-sm pr-1">Rescue AI</span>
      </button>

      {/* Slide-out Sidebar Panel */}
      {isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-50 transition-all duration-300 flex justify-end">
          {/* Backdrop Click */}
          <div className="flex-grow" onClick={() => setIsOpen(false)} />

          <div className="w-full max-w-lg bg-white/70 backdrop-blur-xl h-full shadow-2xl flex flex-col relative border-l border-white/40 animate-slide-in">
            {/* Header */}
            <div className="p-4.5 border-b border-white/40 flex items-center justify-between bg-slate-950 text-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <Sparkles className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-semibold text-base leading-none">FeedForward AI</h3>
                  <p className="text-xs text-slate-400 mt-1">Active Rescue Co-pilot</p>
                </div>
              </div>
              <button
                id="close-ai-assistant"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Conversation Window */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-transparent">
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-sm font-semibold shadow-xs ${
                    msg.role === 'user' ? 'bg-slate-100 text-slate-700' : 'bg-indigo-600 text-white'
                  }`}>
                    {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>
                  
                  <div className={`p-3.5 rounded-2xl shadow-sm border ${
                    msg.role === 'user'
                      ? 'bg-slate-900 text-white border-slate-800 rounded-tr-none'
                      : 'bg-white/90 backdrop-blur-sm text-slate-800 border-white/60 rounded-tl-none'
                  }`}>
                    {/* Render basic markdown text style */}
                    <div className="text-sm leading-relaxed whitespace-pre-wrap select-text">
                      {msg.text.split('\n\n').map((paragraph, index) => {
                        if (paragraph.startsWith('###')) {
                          return <h4 key={index} className="font-bold text-indigo-600 text-sm mb-1 mt-2">{paragraph.replace('###', '').trim()}</h4>;
                        }
                        if (paragraph.startsWith('-')) {
                          return (
                            <ul key={index} className="list-disc pl-4 space-y-1 my-2">
                              {paragraph.split('\n').map((li, liIdx) => (
                                <li key={liIdx} className="text-xs">{li.replace('-', '').trim()}</li>
                              ))}
                            </ul>
                          );
                        }
                        return <p key={index} className="mb-2 text-xs md:text-sm">{paragraph}</p>;
                      })}
                    </div>
                  </div>
                </div>
              ))}
              
              {isLoading && (
                <div className="flex gap-3 max-w-[85%]">
                  <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 animate-spin" />
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white/90 backdrop-blur-sm text-slate-400 border border-white/60 text-xs italic flex items-center gap-2 shadow-xs">
                    <span className="flex space-x-1">
                      <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"></span>
                      <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-100"></span>
                      <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-200"></span>
                    </span>
                    AI is analyzing safety guidelines...
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Templates Panel */}
            {messages.length === 1 && (
              <div className="p-4 border-t border-white/40 bg-white/40 backdrop-blur-md space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Suggested Prompts</p>
                <div className="grid grid-cols-1 gap-1.5">
                  {templates.map((tpl, idx) => (
                    <button
                      key={idx}
                      id={`prompt-template-${idx}`}
                      onClick={() => handleSend(tpl.query)}
                      className="text-left text-xs p-2.5 rounded-xl border border-white/60 hover:border-indigo-500/30 hover:bg-indigo-50/20 text-slate-600 hover:text-indigo-700 transition-all flex items-center justify-between group cursor-pointer"
                    >
                      <span>{tpl.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-indigo-600" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Send Message Input */}
            <div className="p-4 border-t border-white/40 bg-white/40 backdrop-blur-md rounded-b-[28px]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend(input);
                }}
                className="flex gap-2"
              >
                <input
                  id="ai-chat-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask FeedForward AI anything..."
                  className="flex-1 text-sm border border-white/60 bg-white/60 rounded-xl px-4 py-2.5 focus:outline-none focus:border-indigo-600 transition-colors"
                />
                <button
                  id="send-ai-chat"
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="bg-indigo-600 text-white p-2.5 rounded-xl hover:bg-indigo-700 disabled:opacity-40 disabled:hover:bg-indigo-600 transition-colors cursor-pointer flex items-center justify-center shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
              <p className="text-[10px] text-center text-slate-400 mt-2 flex items-center justify-center gap-1">
                <MessageSquareCode className="w-3 h-3 text-indigo-500" />
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
