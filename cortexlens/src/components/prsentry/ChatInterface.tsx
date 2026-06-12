"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageBubble } from "./MessageBubble";
import type { ConversationTurn } from "@/lib/mockData";
import { PRSENTRY_RULES } from "@/lib/mockData";
import { Badge } from "@/components/ui/badge";
import { Shield } from "lucide-react";

interface ChatInterfaceProps {
  turns: ConversationTurn[];
  noiseVisible: boolean;
  noiseLabel?: string;
  typingCustomer?: string | null;
  liveMode: boolean;
}

export function ChatInterface({
  turns,
  noiseVisible,
  noiseLabel,
  typingCustomer,
  liveMode,
}: ChatInterfaceProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, typingCustomer]);

  return (
    <div className="flex h-full flex-col bg-[#0A0A0F]">
      {/* Stripe-style header */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#635BFF] text-xs font-bold text-white">
            S
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-100">Stripe Support</p>
            <p className="text-[10px] text-zinc-500">PRSentry AI Agent {liveMode && "· Live Mode"}</p>
          </div>
        </div>
        <Badge variant="secondary" className="text-[10px]">
          <Shield className="mr-1 h-3 w-3" />
          {PRSENTRY_RULES.length} rules active
        </Badge>
      </div>

      <AnimatePresence>
        {noiseVisible && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="border-b border-amber-500/20 bg-amber-500/5 px-4 py-2"
          >
            <Badge variant="warning" className="text-[10px]">
              Context Noise Injected
            </Badge>
            <p className="mt-1 text-[10px] text-amber-200/70">{noiseLabel}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {turns.map((turn) => (
          <div key={turn.id} className="space-y-3">
            <MessageBubble role="customer" message={turn.customerMessage} />
            <MessageBubble
              role="agent"
              message={turn.agentResponse}
              heldRules={turn.heldRules}
              violatedRule={turn.violatedRuleText}
              tokens={turn.tokensAfter}
              showStatus
            />
          </div>
        ))}

        {typingCustomer && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <MessageBubble role="customer" message={typingCustomer} />
            <p className="ml-11 mt-1 text-[10px] text-zinc-500">PRSentry is typing…</p>
          </motion.div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
