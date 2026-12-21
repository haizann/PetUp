import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Headphones,
  Loader2,
  LogIn,
  MessageCircle,
  Send,
  Sparkles,
  X
} from 'lucide-react';
import { apiClient } from '../../services/dichVuApi';
import './ChatWidget.css';

const INITIAL_AI_MESSAGES = [
  {
    id: 'ai-welcome',
    role: 'assistant',
    content:
      'Xin chào! Mình là Trợ lý AI của PetUp Đà Nẵng.\nBạn có thể hỏi bất cứ điều gì — mình sẽ tự phân tích để tra cứu dữ liệu thực tế từ hệ thống PetUp (thú cưng, hồ sơ y tế, sản phẩm, đơn hàng...) hoặc tự giải đáp các câu hỏi kiến thức chăm sóc bên ngoài!',
    time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  }
];

const DEFAULT_SUGGESTIONS = [
  'Có bé chó/mèo nào đang chờ nhận nuôi?',
  'Tìm sản phẩm thức ăn tại PetUp Shop',
  'Thống kê cứu hộ & quyên góp',
  'Mèo con 2 tháng tuổi nên ăn gì?'
];

function renderFormattedText(text) {
  if (!text) return null;
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function formatTime(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export default function ChatWidget({ currentUser, onOpenAuth }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('ai'); // 'ai' | 'live'

  // AI state
  const [aiMessages, setAiMessages] = useState(INITIAL_AI_MESSAGES);
  const [aiSuggestions, setAiSuggestions] = useState(DEFAULT_SUGGESTIONS);
  const [aiProvider, setAiProvider] = useState('');
  const [aiInput, setAiInput] = useState('');
  const [aiSending, setAiSending] = useState(false);

  // Realtime Live Chat state
  const [room, setRoom] = useState(null);
  const [liveMessages, setLiveMessages] = useState([]);
  const [liveInput, setLiveInput] = useState('');
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveSending, setLiveSending] = useState(false);
  const [sseConnected, setSseConnected] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const messagesEndRef = useRef(null);
  const openRef = useRef(open);
  const modeRef = useRef(mode);

  useEffect(() => {
    openRef.current = open;
    modeRef.current = mode;
  }, [open, mode]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, mode, aiMessages, liveMessages, aiSending]);

  // Reset AI conversation history when login state / user changes so AI doesn't reuse stale guest context
  const userIdRef = useRef(currentUser?.id || currentUser?.nguoiDungId || null);
  useEffect(() => {
    const nextUserId = currentUser?.id || currentUser?.nguoiDungId || null;
    if (userIdRef.current !== nextUserId) {
      userIdRef.current = nextUserId;
      setAiMessages(INITIAL_AI_MESSAGES);
      setAiSuggestions(DEFAULT_SUGGESTIONS);
    }
  }, [currentUser]);

  // Load customer chat room + history whenever user logs in
  useEffect(() => {
    if (!currentUser) {
      setRoom(null);
      setLiveMessages([]);
      setUnreadCount(0);
      setSseConnected(false);
      return;
    }

    let cancelled = false;
    setLiveLoading(true);
    apiClient
      .getMyChatRoom()
      .then(async (res) => {
        if (cancelled || !res.success || !res.data) return;
        const myRoom = res.data;
        setRoom(myRoom);
        setUnreadCount(Number(myRoom.chuaDocKhachHang) || 0);
        const msgRes = await apiClient.getChatMessages(myRoom.id);
        if (!cancelled && msgRes.success) {
          setLiveMessages(msgRes.data || []);
        }
      })
      .finally(() => {
        if (!cancelled) setLiveLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  // Subscribe to SSE realtime stream for the customer's room
  useEffect(() => {
    if (!currentUser || !room?.id) return;
    const streamUrl = apiClient.getChatStreamUrl('room', room.id);
    if (!streamUrl) return;

    const eventSource = new EventSource(streamUrl);

    eventSource.addEventListener('connected', () => {
      setSseConnected(true);
    });

    eventSource.addEventListener('message', (event) => {
      try {
        const payload = JSON.parse(event.data);
        const incoming = payload?.message;
        const updatedRoom = payload?.room;
        if (incoming) {
          setLiveMessages((prev) =>
            prev.some((m) => String(m.id) === String(incoming.id)) ? prev : [...prev, incoming]
          );
          if (incoming.vaiTroGui === 'NHAN_VIEN') {
            if (openRef.current && modeRef.current === 'live') {
              apiClient.markChatRoomRead(room.id);
              setUnreadCount(0);
            } else if (updatedRoom) {
              setUnreadCount(Number(updatedRoom.chuaDocKhachHang) || 1);
            } else {
              setUnreadCount((c) => c + 1);
            }
          }
        }
        if (updatedRoom) {
          setRoom(updatedRoom);
        }
      } catch {
        // ignore malformed SSE event
      }
    });

    eventSource.addEventListener('room_update', (event) => {
      try {
        const updatedRoom = JSON.parse(event.data);
        if (updatedRoom) {
          setRoom(updatedRoom);
          setUnreadCount(Number(updatedRoom.chuaDocKhachHang) || 0);
        }
      } catch {
        // ignore
      }
    });

    eventSource.onerror = () => {
      setSseConnected(false);
    };

    return () => {
      eventSource.close();
      setSseConnected(false);
    };
  }, [currentUser, room?.id]);

  // Mark as read when customer opens Live Chat tab
  useEffect(() => {
    if (open && mode === 'live' && currentUser && room?.id && unreadCount > 0) {
      setUnreadCount(0);
      apiClient.markChatRoomRead(room.id);
    }
  }, [open, mode, currentUser, room?.id, unreadCount]);

  const handleSendAi = async (customText) => {
    const text = (customText ?? aiInput).trim();
    if (!text || aiSending) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    };
    const previousHistory = aiMessages
      .filter((m) => m.id !== 'ai-welcome')
      .slice(-8)
      .map((m) => ({
        role: m.role,
        content: m.content
      }));

    setAiMessages((prev) => [...prev, userMsg]);
    setAiInput('');
    setAiSending(true);

    const res = await apiClient.askAiChat(text, previousHistory);
    setAiSending(false);

    if (res.success && res.data) {
      if (res.data.provider) setAiProvider(res.data.provider);
      setAiMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.data.reply,
          aiMode: res.data.mode || '',
          usedTools: Array.isArray(res.data.usedTools) ? res.data.usedTools : [],
          diagnostic: res.data.diagnostic || '',
          time: formatTime(res.data.timestamp) || new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      if (Array.isArray(res.data.suggestions) && res.data.suggestions.length > 0) {
        setAiSuggestions(res.data.suggestions);
      }
    } else {
      setAiMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            'Trợ lý AI hiện chưa kết nối được tới máy chủ. Bạn vui lòng kiểm tra Backend hoặc chuyển sang tab "Chat trực tiếp" sau ít phút nhé!',
          time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  };

  const handleSendLive = async (e) => {
    e.preventDefault();
    const text = liveInput.trim();
    if (!text || !room?.id || liveSending) return;

    setLiveSending(true);
    setLiveInput('');
    const res = await apiClient.sendChatMessage(room.id, text);
    setLiveSending(false);

    if (res.success && res.data) {
      setLiveMessages((prev) =>
        prev.some((m) => String(m.id) === String(res.data.id)) ? prev : [...prev, res.data]
      );
    } else {
      setLiveInput(text);
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          className="petup-chat-launcher"
          onClick={() => setOpen(true)}
          aria-label="Mở hộp chat hỗ trợ PetUp"
        >
          <span className="petup-chat-launcher-dot">
            <MessageCircle size={16} />
          </span>
          <span>Hỗ trợ &amp; AI</span>
          {unreadCount > 0 && (
            <span className="petup-chat-unread-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
          )}
        </button>
      )}

      {open && (
        <section className="petup-chat-panel" aria-label="Hỗ trợ trực tuyến PetUp">
          <header className="petup-chat-header">
            <div className="petup-chat-header-info">
              <div className="petup-chat-avatar">
                {mode === 'ai' ? <Bot size={19} /> : <Headphones size={18} />}
              </div>
              <div>
                <h3 className="petup-chat-title">
                  {mode === 'ai' ? 'Trợ lý AI PetUp' : 'Hỗ trợ trực tiếp PetUp'}
                </h3>
                <span className="petup-chat-status">
                  <span
                    className={`petup-chat-live-dot ${mode === 'live' && currentUser && !sseConnected ? 'is-offline' : ''
                      }`}
                  />
                  {mode === 'ai'
                    ? aiProvider === 'GEMINI'
                      ? 'Gemini AI · Phản hồi trực tiếp'
                      : 'Trợ lý AI · Phản hồi tức thì 24/7'
                    : currentUser
                      ? sseConnected
                        ? 'Kết nối realtime'
                        : 'Đang kết nối...'
                      : 'Cần đăng nhập'}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="petup-chat-close"
              onClick={() => setOpen(false)}
              aria-label="Đóng hộp chat"
            >
              <X size={16} />
            </button>
          </header>

          <div className="petup-chat-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'ai'}
              className={`petup-chat-tab ${mode === 'ai' ? 'is-active' : ''}`}
              onClick={() => setMode('ai')}
            >
              <Sparkles size={14} /> Trợ lý AI
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'live'}
              className={`petup-chat-tab ${mode === 'live' ? 'is-active' : ''}`}
              onClick={() => setMode('live')}
            >
              <Headphones size={14} /> Chat trực tiếp
              {unreadCount > 0 && <span className="petup-chat-tab-count">{unreadCount}</span>}
            </button>
          </div>

          {mode === 'ai' ? (
            <>
              <div className="petup-chat-messages">
                {aiMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`petup-chat-msg ${msg.role === 'user' ? 'petup-chat-msg--mine' : 'petup-chat-msg--other'
                      }`}
                  >
                    <span className="petup-chat-sender">
                      {msg.role === 'user' ? 'Bạn' : 'Trợ lý AI PetUp'}
                    </span>
                    <div className="petup-chat-bubble">{renderFormattedText(msg.content)}</div>
                    {msg.time && <span className="petup-chat-time">{msg.time}</span>}
                  </div>
                ))}

                {aiSending && (
                  <div className="petup-chat-msg petup-chat-msg--other">
                    <span className="petup-chat-sender">Trợ lý AI PetUp</span>
                    <div className="petup-chat-bubble inline-flex items-center gap-2 text-slate-500">
                      <Loader2 size={14} className="animate-spin" /> Đang suy nghĩ...
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="petup-chat-suggestions">
                {aiSuggestions.slice(0, 3).map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="petup-chat-chip"
                    onClick={() => handleSendAi(q)}
                  >
                    {q}
                  </button>
                ))}
                <button
                  type="button"
                  className="petup-chat-chip petup-chat-chip--staff"
                  onClick={() => setMode('live')}
                >
                  Chat với nhân viên
                </button>
              </div>

              <form
                className="petup-chat-composer"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendAi();
                }}
              >
                <input
                  type="text"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="Hỏi AI về thú cưng, cửa hàng, nhận nuôi..."
                  disabled={aiSending}
                />
                <button
                  type="submit"
                  className="petup-chat-send"
                  disabled={!aiInput.trim() || aiSending}
                  aria-label="Gửi câu hỏi AI"
                >
                  <Send size={16} />
                </button>
              </form>
            </>
          ) : !currentUser ? (
            <div className="petup-chat-auth-gate">
              <div className="petup-chat-auth-icon">
                <LogIn size={24} />
              </div>
              <h4>Đăng nhập để chat trực tiếp</h4>
              <p>
                Đăng nhập tài khoản PetUp để trò chuyện realtime với nhân viên cứu trợ, theo dõi lịch sử trao đổi và nhận tư vấn hồ sơ nhận nuôi.
              </p>
              <button
                type="button"
                className="petup-chat-login-btn"
                onClick={() => {
                  setOpen(false);
                  onOpenAuth?.('login');
                }}
              >
                Đăng nhập ngay
              </button>
            </div>
          ) : (
            <>
              <div className="petup-chat-messages">
                {liveLoading ? (
                  <div className="m-auto flex items-center gap-2 text-xs text-slate-500">
                    <Loader2 size={15} className="animate-spin" /> Đang tải hội thoại...
                  </div>
                ) : liveMessages.length === 0 ? (
                  <div className="petup-chat-msg petup-chat-msg--other">
                    <span className="petup-chat-sender">Đội ngũ PetUp</span>
                    <div className="petup-chat-bubble">
                      Xin chào {currentUser.hoTen || currentUser.tenDangNhap}! Hãy gửi tin nhắn cho chúng mình — nhân viên PetUp sẽ phản hồi trực tiếp ngay khi online.
                    </div>
                  </div>
                ) : (
                  liveMessages.map((msg) => {
                    const isMine = msg.vaiTroGui === 'KHACH_HANG';
                    return (
                      <div
                        key={msg.id}
                        className={`petup-chat-msg ${isMine ? 'petup-chat-msg--mine' : 'petup-chat-msg--other'
                          }`}
                      >
                        <span className="petup-chat-sender">
                          {isMine ? 'Bạn' : `${msg.tenNguoiGui || 'Nhân viên PetUp'} (PetUp)`}
                        </span>
                        <div className="petup-chat-bubble">{msg.noiDung}</div>
                        <span className="petup-chat-time">{formatTime(msg.ngayTao)}</span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form className="petup-chat-composer" onSubmit={handleSendLive}>
                <input
                  type="text"
                  value={liveInput}
                  onChange={(e) => setLiveInput(e.target.value)}
                  placeholder="Nhập tin nhắn gửi nhân viên PetUp..."
                  disabled={liveSending || !room?.id}
                />
                <button
                  type="submit"
                  className="petup-chat-send"
                  disabled={!liveInput.trim() || liveSending || !room?.id}
                  aria-label="Gửi tin nhắn trực tiếp"
                >
                  {liveSending ? <Loader2 size={15} className="animate-spin" /> : <Send size={16} />}
                </button>
              </form>
            </>
          )}
        </section>
      )}
    </>
  );
}
