'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Send, Bot, User, Loader2, Home, Bus, Utensils, Wallet } from 'lucide-react';
import { AIAssistantMessage, AISuggestionItem } from '@/lib/types/ai-assistant';
import AISuggestionCard from './AISuggestionCard';

export interface TripAIAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  tripId?: string;
  tripTitle?: string;
  destination?: string;
  onAddToItinerary?: (suggestion: AISuggestionItem) => void;
  onAddToExpense?: (suggestion: AISuggestionItem) => void;
}

const QUICK_PROMPTS = [
  { label: 'Homestay view đẹp', prompt: 'Gợi ý homestay view đẹp', icon: Home },
  { label: 'Vé & nhà xe', prompt: 'Tìm nhà xe & vé xe', icon: Bus },
  { label: 'Quán ăn ngon', prompt: 'Quán ăn & đặc sản ngon', icon: Utensils },
  { label: 'Dự toán chi phí', prompt: 'Dự toán chi phí chuyến đi', icon: Wallet },
];

let globalAiMessageCounter = 0;
function createAiMessageId(prefix: string): string {
  globalAiMessageCounter += 1;
  return `${prefix}-${globalAiMessageCounter}`;
}

export default function TripAIAssistantDrawer({
  isOpen,
  onClose,
  tripId,
  tripTitle,
  destination,
  onAddToItinerary,
  onAddToExpense,
}: TripAIAssistantDrawerProps) {
  const [messages, setMessages] = useState<AIAssistantMessage[]>(() => [
    {
      id: 'welcome-msg',
      role: 'assistant',
      content: `Xin chào! Tôi là Trợ lý du lịch Smart Trip. Tôi có thể giúp bạn tìm homestay, tra cứu nhà xe, gợi ý quán ngon hoặc dự toán chi phí cho chuyến đi ${
        destination ? `tại **${destination}**` : ''
      }. Bạn đang quan tâm điều gì?`,
      timestamp: '2026-10-31T00:00:00.000Z',
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading) return;

    const userMessageId = createAiMessageId('user');
    const userMsg: AIAssistantMessage = {
      id: userMessageId,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsLoading(true);

    try {
      const endpoint = tripId ? `/api/trips/${tripId}/ai-assistant` : '/api/ai/assistant';
      const payload = tripId ? { message: text } : { message: text, destination };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error('Không thể kết nối với trợ lý AI.');
      }

      const resData = await res.json();
      const assistantMsg: AIAssistantMessage = {
        id: createAiMessageId('ai'),
        role: 'assistant',
        content: resData.data.answer,
        suggestions: resData.data.suggestions,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: createAiMessageId('ai-err'),
          role: 'assistant',
          content: 'Rất tiếc, đã có sự cố xảy ra khi kết nối trợ lý AI. Bạn hãy thử lại câu hỏi nhé!',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[420px] flex-col bg-white dark:bg-[#0B1120] shadow-2xl transition-all duration-300 border-l border-slate-200 dark:border-slate-800">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-[#0369A1] dark:bg-[#0369A1] px-4 py-3.5 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-white backdrop-blur-xs">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold tracking-wide">Trợ lý du lịch Smart Trip</h3>
            <p className="text-[11px] text-white/90 truncate max-w-[240px]">
              {destination ? `Điểm đến: ${destination}` : tripTitle || 'Đang sẵn sàng'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/10 hover:text-white cursor-pointer"
          aria-label="Đóng bảng trợ lý"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Quick Prompts */}
      <div className="flex gap-1.5 overflow-x-auto border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-2.5 scrollbar-none">
        {QUICK_PROMPTS.map((item, idx) => {
          const IconComponent = item.icon;
          return (
            <button
              key={idx}
              type="button"
              disabled={isLoading}
              onClick={() => handleSendMessage(item.prompt)}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#0284C7] hover:bg-[#E0F2FE] dark:hover:bg-slate-700 transition disabled:opacity-50 cursor-pointer shadow-2xs"
            >
              <IconComponent className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#184E77] text-white">
                <Bot className="h-4 w-4" />
              </div>
            )}

            <div className={`max-w-[85%] space-y-2.5`}>
              <div
                className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#184E77] dark:bg-[#0369A1] text-white rounded-tr-none'
                    : 'bg-[#F4F9EC] dark:bg-[#141C2E] text-neutral-800 dark:text-slate-100 border border-[#DDEBD0] dark:border-[#24314A] rounded-tl-none whitespace-pre-wrap'
                }`}
              >
                {msg.content}
              </div>

              {/* Render suggestions if any */}
              {msg.suggestions && msg.suggestions.length > 0 && (
                <div className="space-y-2 pt-1">
                  {msg.suggestions.map((suggestion) => (
                    <AISuggestionCard
                      key={suggestion.id}
                      suggestion={suggestion}
                      onAddToItinerary={onAddToItinerary}
                      onAddToExpense={onAddToExpense}
                    />
                  ))}
                </div>
              )}
            </div>

            {msg.role === 'user' && (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#047857] dark:bg-[#059669] text-white">
                <User className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-slate-400 italic">
            <Loader2 className="h-4 w-4 animate-spin text-[#184E77] dark:text-sky-400" />
            Smart Trip AI đang suy nghĩ câu trả lời...
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-3"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Hỏi về homestay, nhà xe, ăn uống..."
            disabled={isLoading}
            className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-[#0369A1] dark:focus:border-[#38BDF8] focus:bg-white dark:focus:bg-[#111827] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || isLoading}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0369A1] hover:bg-[#075985] dark:bg-[#0369A1] dark:hover:bg-[#0284C7] text-white transition disabled:opacity-40 cursor-pointer shadow-xs"
            aria-label="Gửi tin nhắn"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
