import React, { useCallback, useEffect, useRef, useState } from 'react';
import { socketService } from '../../../data/api/socketService';
import { mockDb } from '../../../data/mock/mockDatabase';
import { ArrowDown, CheckCheck, MessageSquare, Send } from 'lucide-react';
import { ChatConversation, ChatMessage, UserEntity } from '../../../domain/types';

interface ChatCenterViewProps {
  conversations: ChatConversation[];
  messages: Record<string, ChatMessage[]>;
  currentUser: UserEntity;
  onSendMessage: (conversationId: string, text: string) => void;
}

/** Altura máxima del textarea antes de empezar a scrollear internamente. */
const MAX_INPUT_HEIGHT = 140;
/** Distancia (px) al fondo en la que consideramos que el usuario "sigue" el chat. */
const BOTTOM_THRESHOLD = 64;

function parseDate(value: string): Date | null {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Hora corta para el hilo de mensajes (el backend envía ISO completo). */
function formatMessageTime(value: string): string {
  const date = parseDate(value);
  if (!date) return '';
  return date.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
}

/** Hora si es hoy, fecha corta si es de otro día. */
function formatConversationTime(value: string): string {
  const date = parseDate(value);
  if (!date) return '';
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return formatMessageTime(value);
  }
  return date.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit' });
}

export const ChatCenterView: React.FC<ChatCenterViewProps> = ({
  conversations,
  messages,
  currentUser,
  onSendMessage,
}) => {
  const [selectedConvId, setSelectedConvId] = useState<string>(
    conversations[0]?.id || '',
  );
  const [inputMessage, setInputMessage] = useState('');
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [hasUnreadBelow, setHasUnreadBelow] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);

  const threadRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  /** true = el hilo está pegado al fondo y debe seguir los mensajes nuevos. */
  const stickToBottomRef = useRef(true);
  const lastConvIdRef = useRef('');
  const lastMessageCountRef = useRef(0);

  const activeConv =
    conversations.find((c) => c.id === selectedConvId) || conversations[0];
  const activeMessages = activeConv ? messages[activeConv.id] || [] : [];

  /** ¿El scroll está a menos de BOTTOM_THRESHOLD px del final? */
  const isNearBottom = useCallback(() => {
    const el = threadRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight <= BOTTOM_THRESHOLD;
  }, []);

  const scrollToBottom = useCallback((smooth = true) => {
    const el = threadRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    });
    stickToBottomRef.current = true;
    setIsAtBottom(true);
    setHasUnreadBelow(false);
  }, []);

  const handleThreadScroll = () => {
    const nearBottom = isNearBottom();
    stickToBottomRef.current = nearBottom;
    setIsAtBottom(nearBottom);
    if (nearBottom) setHasUnreadBelow(false);
  };

  // Mantiene una conversación válida seleccionada cuando la lista cambia.
  useEffect(() => {
    if (conversations.length === 0) {
      if (selectedConvId) setSelectedConvId('');
      return;
    }
    if (!conversations.some((c) => c.id === selectedConvId)) {
      setSelectedConvId(conversations[0].id);
    }
  }, [conversations, selectedConvId]);

  // Carga el historial cada vez que se abre una conversación.
  useEffect(() => {
    if (!activeConv) return;
    let cancelled = false;
    setIsLoadingMessages(true);
    void mockDb
      .loadMessages(activeConv.id)
      .finally(() => {
        if (!cancelled) setIsLoadingMessages(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConv?.id]);

  // Se une a la sala de chat de la conversación activa para recibir
  // mensajes en tiempo real tanto del interlocutor como el eco propio.
  useEffect(() => {
    if (activeConv) {
      socketService.joinChat(activeConv.id);
    }
    return () => {
      if (activeConv) socketService.leaveChat(activeConv.id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConv?.id]);

  // Auto-scroll inteligente:
  // - al cambiar de conversación siempre salta al final;
  // - si llega un mensaje y estabas abajo, baja solo;
  // - si estabas leyendo historial, avisa con el botón flotante.
  useEffect(() => {
    const convId = activeConv?.id ?? '';
    const count = activeMessages.length;
    const convChanged = lastConvIdRef.current !== convId;
    const previousCount = lastMessageCountRef.current;

    lastConvIdRef.current = convId;
    lastMessageCountRef.current = count;

    if (!convId) return;

    if (convChanged) {
      stickToBottomRef.current = true;
      setHasUnreadBelow(false);
      // Espera al paint para medir alturas reales del historial cargado.
      requestAnimationFrame(() => scrollToBottom(false));
      return;
    }

    if (count > previousCount) {
      if (stickToBottomRef.current) {
        requestAnimationFrame(() => scrollToBottom(true));
      } else {
        setHasUnreadBelow(true);
      }
    }
  }, [activeConv?.id, activeMessages.length, scrollToBottom]);

  // Auto-resize del campo de mensaje (crece hasta MAX_INPUT_HEIGHT).
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, MAX_INPUT_HEIGHT);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY =
      el.scrollHeight > MAX_INPUT_HEIGHT ? 'auto' : 'hidden';
  }, [inputMessage]);

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = inputMessage.trim();
    if (!text || !activeConv) return;

    stickToBottomRef.current = true;
    onSendMessage(activeConv.id, text);
    setInputMessage('');

    requestAnimationFrame(() => {
      scrollToBottom(true);
      inputRef.current?.focus();
    });
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter envía; Shift+Enter hace salto de línea.
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const otherUser = (conv: ChatConversation) =>
    conv.participantOne.id === currentUser.id
      ? conv.participantTwo
      : conv.participantOne;

  const showScrollButton = !isAtBottom || hasUnreadBelow;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
      }}
    >
      <div style={{ marginBottom: '18px', flexShrink: 0 }}>
        <h2 style={{ margin: 0 }}>Centro de Mensajería y Coordinación IT</h2>
        <p
          style={{
            color: 'var(--text-secondary)',
            fontSize: '13px',
            marginTop: '2px',
            marginBottom: 0,
          }}
        >
          Canal directo y seguro para coordinación de llegadas, cotizaciones y
          reportes de diagnóstico.
        </p>
      </div>

      <div
        className="cyber-card"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(230px, 300px) minmax(0, 1fr)',
          padding: 0,
          marginBottom: 0,
          minHeight: 0,
          flex: 1,
          overflow: 'hidden',
        }}
      >
        {/* Left: Conversations list */}
        <div
          style={{
            borderRight: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            minWidth: 0,
          }}
        >
          <div
            style={{
              padding: '16px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--bg-surface-2)',
              flexShrink: 0,
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '13px' }}>
              Conversaciones Activas
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {conversations.length} canales abiertos
            </div>
          </div>

          <div style={{ overflowY: 'auto', flex: 1, minHeight: 0 }}>
            {conversations.length === 0 && (
              <div
                style={{
                  padding: '24px 16px',
                  textAlign: 'center',
                  color: 'var(--text-muted)',
                  fontSize: '12px',
                }}
              >
                Aún no tienes conversaciones. Se abren cuando una propuesta es
                aceptada.
              </div>
            )}

            {conversations.map((conv) => {
              const person = otherUser(conv);
              const isSelected = conv.id === selectedConvId;

              return (
                <div
                  key={conv.id}
                  style={{
                    padding: '12px 14px',
                    borderBottom: '1px solid var(--border)',
                    background: isSelected ? 'var(--bg-surface-2)' : 'transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    borderLeft: isSelected
                      ? '3px solid var(--primary)'
                      : '3px solid transparent',
                  }}
                  onClick={() => setSelectedConvId(conv.id)}
                >
                  {person.avatar ? (
                    <img
                      src={person.avatar}
                      alt=""
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        background: 'var(--bg-surface-2)',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <MessageSquare size={16} />
                    </div>
                  )}

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        gap: '8px',
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: '13px',
                          color: 'var(--text-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {person.name}
                      </span>
                      <span
                        style={{
                          fontSize: '10px',
                          color: 'var(--text-muted)',
                          fontFamily: 'var(--font-mono)',
                          flexShrink: 0,
                        }}
                      >
                        {formatConversationTime(conv.lastMessageTime)}
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        marginTop: '2px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '11px',
                          color: 'var(--text-secondary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {conv.lastMessage || 'Sin mensajes aún'}
                      </span>
                      {conv.unreadCount > 0 && (
                        <span
                          style={{
                            minWidth: '18px',
                            height: '18px',
                            padding: '0 6px',
                            borderRadius: '9999px',
                            background: 'var(--primary)',
                            color: '#fff',
                            fontSize: '10px',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Message Window */}
        {activeConv ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              height: '100%',
              minHeight: 0,
              minWidth: 0,
              overflow: 'hidden',
            }}
          >
            {/* Chat Header */}
            <div
              style={{
                padding: '14px 20px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--bg-surface-2)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  minWidth: 0,
                }}
              >
                {otherUser(activeConv).avatar ? (
                  <img
                    src={otherUser(activeConv).avatar}
                    alt=""
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      background: 'var(--bg-canvas)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <MessageSquare size={16} />
                  </div>
                )}
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: '14px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {otherUser(activeConv).name}
                  </div>
                  <div
                    style={{
                      fontSize: '11px',
                      color: 'var(--primary)',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    ● CANAL ENCRIPTADO DE SOPORTE
                  </div>
                </div>
              </div>

              <div
                style={{
                  fontSize: '11px',
                  color: 'var(--text-muted)',
                  fontFamily: 'var(--font-mono)',
                  flexShrink: 0,
                }}
              >
                REF: {activeConv.relatedServiceId || 'CONSULTA GENERAL'}
              </div>
            </div>

            {/* Messages Thread + scroll-to-bottom */}
            <div
              style={{
                position: 'relative',
                flex: 1,
                minHeight: 0,
                display: 'flex',
              }}
            >
              <div
                ref={threadRef}
                onScroll={handleThreadScroll}
                style={{
                  flex: 1,
                  minHeight: 0,
                  padding: '20px',
                  overflowY: 'auto',
                  overscrollBehavior: 'contain',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  background: 'var(--bg-canvas)',
                }}
              >
                {isLoadingMessages && activeMessages.length === 0 && (
                  <div
                    style={{
                      margin: 'auto',
                      fontSize: '12px',
                      color: 'var(--text-muted)',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    Cargando mensajes…
                  </div>
                )}

                {!isLoadingMessages && activeMessages.length === 0 && (
                  <div
                    style={{
                      margin: 'auto',
                      textAlign: 'center',
                      maxWidth: '320px',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <MessageSquare
                      size={28}
                      style={{ marginBottom: '8px', opacity: 0.6 }}
                    />
                    <div style={{ fontSize: '13px', fontWeight: 600 }}>
                      Todavía no hay mensajes
                    </div>
                    <div style={{ fontSize: '11.5px', marginTop: '4px' }}>
                      Escribe el primero para coordinar la atención técnica.
                    </div>
                  </div>
                )}

                {activeMessages.map((msg) => {
                  const isMe = msg.senderId === currentUser.id;
                  const text =
                    msg.text ||
                    (msg.attachmentUrl ? '[Archivo adjunto]' : '');

                  return (
                    <div
                      key={msg.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isMe ? 'flex-end' : 'flex-start',
                        flexShrink: 0,
                      }}
                    >
                      <div
                        style={{
                          maxWidth: 'min(72%, 560px)',
                          padding: '10px 14px',
                          borderRadius: '6px',
                          background: isMe
                            ? 'var(--primary)'
                            : 'var(--bg-card)',
                          color: isMe
                            ? 'var(--bg-canvas)'
                            : 'var(--text-primary)',
                          border: isMe ? 'none' : '1px solid var(--border)',
                          fontSize: '13px',
                          lineHeight: 1.45,
                          boxShadow: isMe
                            ? '0 0 10px rgba(19, 236, 19, 0.25)'
                            : 'none',
                          fontWeight: isMe ? 600 : 400,
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {text}
                      </div>
                      <div
                        style={{
                          fontSize: '10px',
                          color: 'var(--text-muted)',
                          marginTop: '4px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        <span>{formatMessageTime(msg.timestamp)}</span>
                        {isMe && (
                          <CheckCheck size={12} color="var(--primary)" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {showScrollButton && (
                <button
                  type="button"
                  onClick={() => scrollToBottom(true)}
                  title="Ir al último mensaje"
                  style={{
                    position: 'absolute',
                    right: '18px',
                    bottom: '16px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: hasUnreadBelow ? '8px 14px' : '8px',
                    borderRadius: '9999px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg-card)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    boxShadow: '0 6px 18px rgba(0, 0, 0, 0.35)',
                  }}
                >
                  <ArrowDown size={15} />
                  {hasUnreadBelow && (
                    <span style={{ fontSize: '11px', fontWeight: 600 }}>
                      Nuevos mensajes
                    </span>
                  )}
                </button>
              )}
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleSend}
              style={{
                padding: '12px 16px',
                borderTop: '1px solid var(--border)',
                background: 'var(--bg-surface-2)',
                display: 'flex',
                alignItems: 'flex-end',
                gap: '10px',
                flexShrink: 0,
              }}
            >
              <textarea
                ref={inputRef}
                rows={1}
                placeholder="Escribe tu mensaje para coordinar la atención técnica… (Enter envía, Shift+Enter salto de línea)"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleInputKeyDown}
                className="form-input"
                style={{
                  flex: 1,
                  minWidth: 0,
                  resize: 'none',
                  minHeight: '44px',
                  maxHeight: `${MAX_INPUT_HEIGHT}px`,
                  lineHeight: 1.5,
                  paddingTop: '11px',
                  paddingBottom: '11px',
                  overflowY: 'hidden',
                }}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!inputMessage.trim()}
                style={{
                  height: '44px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  whiteSpace: 'nowrap',
                  opacity: inputMessage.trim() ? 1 : 0.55,
                  cursor: inputMessage.trim() ? 'pointer' : 'not-allowed',
                }}
              >
                <Send size={15} /> Enviar
              </button>
            </form>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-muted)',
              padding: '24px',
              textAlign: 'center',
            }}
          >
            Selecciona una conversación para comenzar
          </div>
        )}
      </div>
    </div>
  );
};
