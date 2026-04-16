import React, { useState } from 'react';
import { MessageSquare, X, Send, Bot, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from '@google/genai';
import { cn } from '../lib/utils';

const GEMINI_KEY =
  (import.meta.env.VITE_GEMINI_API_KEY as string) ||
  (typeof process !== 'undefined' ? (process.env as any)?.GEMINI_API_KEY : '') ||
  '';
const geminiClient = GEMINI_KEY ? new GoogleGenAI({ apiKey: GEMINI_KEY }) : null;
const GEMINI_MODEL = 'gemini-2.0-flash';

export default function AIAssistantBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([
    { role: 'assistant', content: 'Hello! I am your SecureSphere AI assistant. How can I help you stay safe today?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    if (!geminiClient) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'AI is not configured. Please set VITE_GEMINI_API_KEY in .env.' }]);
      return;
    }

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const history = messages.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      }));

      const response = await geminiClient.models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          ...history,
          { role: 'user', parts: [{ text: userMsg }] }
        ],
        config: {
          systemInstruction: "You are SecureSphere AI, a helpful assistant dedicated to protecting users from scams and fraud in India. Provide concise, actionable advice. If a user describes a scam, guide them to the 'Report Scam' section or suggest using the specific scanners (QR, Audio, Message).",
        }
      });

      const responseText = response.text;
      setMessages(prev => [...prev, { role: 'assistant', content: responseText || 'I\'m sorry, I could not process that request.' }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again later.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-20 lg:right-24 z-40 w-12 h-12 lg:w-14 lg:h-14 bg-primary-cyan rounded-full flex items-center justify-center text-black shadow-lg hover:scale-110 transition-transform group"
      >
        <Bot className="w-5 h-5 lg:w-6 lg:h-6" />
        <span className="absolute -top-12 right-0 bg-primary-cyan text-black text-[10px] font-bold px-2 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap hidden lg:block">
          AI Assistant
        </span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-20 lg:bottom-24 right-4 lg:right-6 z-50 w-[calc(100vw-32px)] sm:w-[350px] h-[500px] max-h-[calc(100vh-120px)] glass-card flex flex-col shadow-2xl border-primary-cyan/20"
          >
            {/* Header */}
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-primary-cyan/5">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-primary-cyan rounded-lg flex items-center justify-center">
                  <Bot className="w-5 h-5 text-black" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">SecureSphere AI</h3>
                  <div className="flex items-center space-x-1">
                    <div className="w-1.5 h-1.5 bg-success-green rounded-full animate-pulse" />
                    <span className="text-[10px] text-white/40 uppercase tracking-widest">Online</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 text-white/40 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-white/10">
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={cn(
                    "flex",
                    msg.role === 'user' ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] p-2.5 rounded-2xl text-[13px] leading-relaxed",
                      msg.role === 'user'
                        ? "bg-primary-cyan text-black rounded-tr-none"
                        : "bg-white/5 border border-white/10 text-white/80 rounded-tl-none"
                    )}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white/5 border border-white/10 p-3 rounded-2xl rounded-tl-none">
                    <Loader2 className="w-4 h-4 animate-spin text-primary-cyan" />
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-white/10">
              <div className="relative">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask me anything..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-4 pr-10 py-2.5 text-[13px] focus:border-primary-cyan outline-none transition-all"
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || loading}
                  className="absolute right-1.5 top-1 p-2 text-primary-cyan hover:text-white disabled:opacity-50 transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
