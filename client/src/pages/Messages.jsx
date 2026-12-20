import React, { useState, useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { MessageSquare, Send, ExternalLink, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  useConversations,
  useConversationMessages,
  useSendMessage
} from "../hooks/useChats";
import LoadingState from "../components/LoadingState";
import EmptyState from "../components/EmptyState";
import ErrorMessage from "../components/ErrorMessage";

const QUICK_REPLIES = [
  "Hi! Is this item still available?",
  "Can you share exact chest / length measurements?",
  "Are there any minor flaws or signs of wear?",
  "Would you consider a slight bundle discount?"
];

export default function Messages() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialConvId = searchParams.get("c") || "";

  const [selectedId, setSelectedId] = useState(initialConvId);
  const [draft, setDraft] = useState("");
  const messagesEndRef = useRef(null);

  const { data: listData, isLoading, isError, error, refetch } = useConversations(true);
  const conversations = listData?.conversations || [];

  // Automatically select first conversation if none chosen
  useEffect(() => {
    if (initialConvId) {
      setSelectedId(initialConvId);
    } else if (!selectedId && conversations.length > 0) {
      setSelectedId(conversations[0].id);
    }
  }, [initialConvId, conversations, selectedId]);

  const { data: threadData, isLoading: loadingThread } = useConversationMessages(selectedId);
  const sendMessageMutation = useSendMessage();

  const activeConversation = threadData?.conversation || null;
  const messages = threadData?.messages || [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, selectedId]);

  const handleSelectConversation = (convId) => {
    setSelectedId(convId);
    setSearchParams({ c: convId });
  };

  const handleSend = async (textOverride) => {
    const clean = (textOverride ?? draft).trim();
    if (!clean || !selectedId) return;

    if (!textOverride) {
      setDraft("");
    }
    try {
      await sendMessageMutation.mutateAsync({
        conversationId: selectedId,
        text: clean
      });
    } catch {
      // Restore draft if sending failed
      if (!textOverride) setDraft(clean);
    }
  };

  if (isLoading) {
    return <LoadingState message="Opening your messages..." />;
  }

  if (isError) {
    return (
      <div className="container" style={{ paddingTop: "3rem" }}>
        <ErrorMessage
          message={error?.message || "Failed to load messages."}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: "2.25rem", paddingBottom: "4rem" }}>
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "2rem", fontWeight: 700 }}>
          Messages & Seller Inquiries
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.92rem" }}>
          Ask sellers about garment measurements, fabric condition, or bundle availability.
        </p>
      </div>

      {conversations.length === 0 ? (
        <EmptyState
          title="No Conversations Yet"
          message="Open any garment or book listing and click 'Chat with Seller' to ask questions directly."
          actionText="Browse Marketplace"
          actionLink="/"
          icon={MessageSquare}
        />
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "320px 1fr",
            minHeight: "560px",
            background: "var(--bg-card)",
            border: "1px solid var(--border-color)",
            borderRadius: "var(--radius-lg)",
            overflow: "hidden",
            boxShadow: "var(--shadow-sm)"
          }}
        >
          {/* Left Sidebar: Conversations List */}
          <div
            style={{
              borderRight: "1px solid var(--border-color)",
              background: "var(--bg-secondary)",
              overflowY: "auto"
            }}
          >
            <div
              style={{
                padding: "1rem 1.25rem",
                borderBottom: "1px solid var(--border-color)",
                fontWeight: 700,
                fontSize: "0.88rem",
                textTransform: "uppercase",
                color: "var(--text-muted)"
              }}
            >
              Active Threads ({conversations.length})
            </div>

            {conversations.map((conv) => {
              const isActive = conv.id === selectedId;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => handleSelectConversation(conv.id)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: "1rem 1.25rem",
                    border: "none",
                    borderBottom: "1px solid var(--border-color)",
                    background: isActive ? "var(--bg-card)" : "transparent",
                    borderLeft: isActive
                      ? "4px solid var(--color-primary)"
                      : "4px solid transparent",
                    cursor: "pointer"
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "0.25rem"
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--text-main)" }}>
                      {conv.partnerName}
                    </span>
                    {conv.myUnread > 0 && (
                      <span
                        style={{
                          background: "var(--color-primary)",
                          color: "#fff",
                          borderRadius: "999px",
                          padding: "0.1rem 0.5rem",
                          fontSize: "0.72rem",
                          fontWeight: 700
                        }}
                      >
                        {conv.myUnread}
                      </span>
                    )}
                  </div>

                  {conv.productContext?.title && (
                    <div
                      style={{
                        fontSize: "0.76rem",
                        color: "var(--color-primary)",
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        marginBottom: "0.2rem"
                      }}
                    >
                      Re: {conv.productContext.title}
                    </div>
                  )}

                  <div
                    style={{
                      fontSize: "0.8rem",
                      color: "var(--text-muted)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis"
                    }}
                  >
                    {conv.lastMessageText || "Tap to send a message..."}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Pane: Active Chat Thread */}
          <div style={{ display: "flex", flexDirection: "column", height: "580px" }}>
            {/* Chat Header + Pinned Product Context */}
            <div
              style={{
                padding: "1rem 1.5rem",
                borderBottom: "1px solid var(--border-color)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.75rem",
                background: "var(--bg-card)"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "50%",
                    background: "var(--color-primary-light)",
                    color: "var(--color-primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <User size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "1rem" }}>
                    {activeConversation?.partnerName || "Conversation"}
                  </div>
                  <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                    {activeConversation?.partnerRole || "Community Member"}
                  </div>
                </div>
              </div>

              {activeConversation?.productContext?.productId && (
                <Link
                  to={`/products/${activeConversation.productContext.productId}`}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.6rem",
                    background: "var(--bg-secondary)",
                    padding: "0.45rem 0.85rem",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--border-color)",
                    fontSize: "0.82rem"
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)" }}>
                      {activeConversation.productContext.title}
                    </div>
                    {activeConversation.productContext.price && (
                      <div style={{ color: "var(--color-primary)", fontWeight: 700, fontSize: "0.76rem" }}>
                        Rs. {Number(activeConversation.productContext.price).toLocaleString()}
                      </div>
                    )}
                  </div>
                  <ExternalLink size={14} color="var(--color-primary)" />
                </Link>
              )}
            </div>

            {/* Messages Feed */}
            <div
              style={{
                flex: 1,
                overflowY: "auto",
                padding: "1.25rem 1.5rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.85rem",
                background: "#faf9f6"
              }}
            >
              {loadingThread ? (
                <div style={{ color: "var(--text-muted)", textAlign: "center", marginTop: "2rem" }}>
                  Loading conversation...
                </div>
              ) : messages.length === 0 ? (
                <div style={{ textAlign: "center", marginTop: "2.5rem", color: "var(--text-muted)" }}>
                  <p style={{ marginBottom: "1rem", fontSize: "0.92rem" }}>
                    Start the conversation below or tap a quick question:
                  </p>
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", justifyContent: "center" }}>
                    {QUICK_REPLIES.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => handleSend(q)}
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: "0.78rem" }}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderId === (user?.id || user?._id);
                  return (
                    <div
                      key={msg.id}
                      style={{
                        alignSelf: isMine ? "flex-end" : "flex-start",
                        maxWidth: "74%"
                      }}
                    >
                      <div
                        style={{
                          background: isMine ? "var(--color-primary)" : "#ffffff",
                          color: isMine ? "#ffffff" : "var(--text-main)",
                          border: isMine ? "none" : "1px solid var(--border-color)",
                          padding: "0.75rem 1rem",
                          borderRadius: "14px",
                          borderBottomRightRadius: isMine ? "3px" : "14px",
                          borderBottomLeftRadius: isMine ? "14px" : "3px",
                          fontSize: "0.92rem",
                          lineHeight: 1.5
                        }}
                      >
                        {msg.text}
                      </div>
                      <div
                        style={{
                          fontSize: "0.7rem",
                          color: "var(--text-muted)",
                          marginTop: "0.2rem",
                          textAlign: isMine ? "right" : "left"
                        }}
                      >
                        {isMine ? "You" : msg.senderName} &bull;{" "}
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Reply Chips + Composer */}
            <div
              style={{
                borderTop: "1px solid var(--border-color)",
                padding: "0.85rem 1.25rem",
                background: "var(--bg-card)"
              }}
            >
              {messages.length > 0 && (
                <div
                  style={{
                    display: "flex",
                    gap: "0.4rem",
                    overflowX: "auto",
                    marginBottom: "0.65rem",
                    paddingBottom: "2px"
                  }}
                >
                  {QUICK_REPLIES.slice(0, 3).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setDraft(q)}
                      style={{
                        whiteSpace: "nowrap",
                        fontSize: "0.73rem",
                        padding: "0.2rem 0.6rem",
                        borderRadius: "999px",
                        border: "1px solid var(--border-color)",
                        background: "var(--bg-secondary)",
                        color: "var(--text-muted)",
                        cursor: "pointer"
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                style={{ display: "flex", gap: "0.65rem" }}
              >
                <input
                  type="text"
                  className="form-input"
                  placeholder="Write a message to the seller..."
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sendMessageMutation.isPending}
                  className="btn btn-primary"
                  style={{ padding: "0 1.25rem" }}
                >
                  <Send size={16} /> Send
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
