"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useSession } from "next-auth/react";
import { MessageCircle, X, Send, Loader2, Bot, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface ChatMessage {
  id: string;
  role: string;
  content: string;
  createdAt?: string;
}

function renderMarkdown(text: string): string {
  let html = text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br>")
    .replace(/• /g, "&#8226; ");

  // Make platform routes clickable
  html = html.replace(
    /\*\*(\/[\w-]+(?:\/[\w-]+)?)\*\*/g,
    '<a href="$1" class="text-blue-600 underline font-medium">$1</a>'
  );

  // Also match plain /routes
  html = html.replace(
    /(?<!="|href=")(\/(?:dashboard|trabajadores|contratos|liquidaciones|cotizaciones|asistencia|vacaciones|finiquitos|ley-karin|compliance|documentos|configuracion|planes)(?:\/[\w-]*)?)/g,
    '<a href="$1" class="text-blue-600 underline">$1</a>'
  );

  return html;
}

export function ChatWidget() {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [consultasUsadas, setConsultasUsadas] = useState(0);
  const [limite, setLimite] = useState(10);
  const [proactiveShown, setProactiveShown] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const role = session?.user?.role;
  const isManagement =
    role === "OWNER" || role === "ADMIN" || role === "SUPER_ADMIN" || role === "SUPERVISOR";

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);

  // Load history when opening
  useEffect(() => {
    if (!open || !isManagement) return;

    const loadHistory = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/chat");
        const json = await res.json();
        if (json.success) {
          setMessages(json.data.mensajes);
          setConsultasUsadas(json.data.consultasUsadas);
          setLimite(json.data.limite);

          // Proactive message on first open
          if (!proactiveShown) {
            setProactiveShown(true);
            try {
              const dashRes = await fetch("/api/dashboard");
              const dashJson = await dashRes.json();
              if (dashJson.success && dashJson.data.alertas.length > 0) {
                const alertas = dashJson.data.alertas;
                const nombre = session?.user?.nombre?.split(" ")[0] || "usuario";
                const urgentes = alertas.filter(
                  (a: { level: string }) => a.level === "urgente"
                );
                const importantes = alertas.filter(
                  (a: { level: string }) => a.level === "importante"
                );

                let msg = `Hola ${nombre}. `;
                if (urgentes.length > 0) {
                  msg += `⚠️ Tienes **${urgentes.length} asunto${urgentes.length > 1 ? "s" : ""} urgente${urgentes.length > 1 ? "s" : ""}**:\n`;
                  urgentes.forEach(
                    (a: { title: string }) => (msg += `• ${a.title}\n`)
                  );
                }
                if (importantes.length > 0) {
                  if (urgentes.length > 0) {
                    msg += `\nAdemás, ${importantes.length} pendiente${importantes.length > 1 ? "s" : ""}:\n`;
                  } else {
                    msg += `Tienes **${importantes.length} pendiente${importantes.length > 1 ? "s" : ""}**:\n`;
                  }
                  importantes.forEach(
                    (a: { title: string }) => (msg += `• ${a.title}\n`)
                  );
                }
                msg += "\n¿Necesitas ayuda con alguno de estos temas?";

                // Only add proactive if no recent messages
                if (json.data.mensajes.length === 0) {
                  setMessages((prev) => [
                    ...prev,
                    {
                      id: "proactive",
                      role: "ASSISTANT",
                      content: msg,
                    },
                  ]);
                }
              }
            } catch {
              // silent
            }
          }
        }
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, [open, isManagement, proactiveShown, session?.user?.nombre]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  const sendMessage = async () => {
    const msg = input.trim();
    if (!msg || sending) return;

    setInput("");
    const userMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: "USER",
      content: msg,
    };
    setMessages((prev) => [...prev, userMsg]);
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mensaje: msg }),
      });

      const json = await res.json();

      if (res.status === 429) {
        setMessages((prev) => [
          ...prev,
          {
            id: `limit-${Date.now()}`,
            role: "ASSISTANT",
            content: `Has usado tus ${limite} consultas de hoy. **Mejora tu plan** para obtener más consultas diarias. Ve a **/planes** para ver las opciones.`,
          },
        ]);
        return;
      }

      if (!json.success) {
        setMessages((prev) => [
          ...prev,
          {
            id: `error-${Date.now()}`,
            role: "ASSISTANT",
            content: "Hubo un error procesando tu consulta. Intenta de nuevo.",
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `resp-${Date.now()}`,
          role: "ASSISTANT",
          content: json.data.respuesta,
        },
      ]);
      setConsultasUsadas(json.data.consultasUsadas);
      setLimite(json.data.limite);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: "ASSISTANT",
          content: "Error de conexión. Intenta de nuevo.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  if (!isManagement) return null;

  return (
    <>
      {/* Floating button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#1F4E79] text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#163a5c]"
          aria-label="Abrir asistente IA"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div
          className={cn(
            "fixed z-50 flex flex-col bg-white shadow-2xl",
            // Mobile: full screen
            "inset-0 sm:inset-auto",
            // Desktop: floating panel
            "sm:bottom-6 sm:right-6 sm:h-[500px] sm:w-96 sm:rounded-2xl"
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between rounded-t-2xl bg-[#1F4E79] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              <span className="font-medium">Asistente PymeLaboral</span>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="rounded-full p-1 hover:bg-white/20"
              aria-label="Cerrar chat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 py-3 space-y-3"
          >
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-[#1F4E79]" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-gray-400">
                <Bot className="mb-2 h-10 w-10" />
                <p className="text-sm">
                  Pregúntame sobre contratos, liquidaciones, vacaciones, o
                  cualquier tema laboral chileno.
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex",
                    msg.role === "USER" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm",
                      msg.role === "USER"
                        ? "bg-[#1F4E79] text-white rounded-br-md"
                        : "bg-gray-100 text-gray-800 rounded-bl-md"
                    )}
                  >
                    {msg.role === "USER" ? (
                      <p>{msg.content}</p>
                    ) : (
                      <div
                        dangerouslySetInnerHTML={{
                          __html: renderMarkdown(msg.content),
                        }}
                      />
                    )}
                  </div>
                </div>
              ))
            )}

            {sending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl bg-gray-100 px-3.5 py-2.5 text-sm text-gray-500 rounded-bl-md">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Escribiendo...
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="border-t px-3 py-2">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Escribe tu consulta laboral..."
                className="flex-1 rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm outline-none focus:border-[#1F4E79] focus:ring-1 focus:ring-[#1F4E79]"
                maxLength={2000}
                disabled={sending}
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim() || sending}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1F4E79] text-white transition-opacity disabled:opacity-40"
                aria-label="Enviar mensaje"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-gray-400">
              <span>
                {consultasUsadas}/{limite} consultas hoy
              </span>
              {consultasUsadas >= limite * 0.8 && (
                <Link
                  href="/planes"
                  className="flex items-center gap-0.5 text-[#1F4E79] hover:underline"
                  onClick={() => setOpen(false)}
                >
                  Mejorar plan <ArrowUpRight className="h-3 w-3" />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
