import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  RotateCw,
  Search,
  Send,
  User
} from 'lucide-react';
import { apiClient } from '../../services/dichVuApi';
import { useToast } from '../../contexts/ThongBaoContext';
import { PageHeader } from '../../components/admin/shared/AdminShared';

const QUICK_REPLIES = [
  'Xin chào! Đội ngũ PetUp đã tiếp nhận tin nhắn và sẵn sàng hỗ trợ bạn.',
  'Bạn vui lòng cung cấp tên bé hoặc mã đơn hàng để nhân viên kiểm tra nhanh nhé.',
  'Trung tâm PetUp mở cửa đón thăm & nhận nuôi từ 08:30 – 18:00 hằng ngày tại 48 Cao Thắng, Hải Châu, Đà Nẵng.'
];

function formatShortTime(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const now = new Date();
    const sameDay =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();
    return sameDay
      ? d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  } catch {
    return '';
  }
}

export default function QuanLyChatTrucTuyen() {
  const { showToast } = useToast();

  const [rooms, setRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [search, setSearch] = useState('');
  const [replyText, setReplyText] = useState('');
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [sseConnected, setSseConnected] = useState(false);

  const selectedRoomIdRef = useRef(selectedRoomId);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    selectedRoomIdRef.current = selectedRoomId;
  }, [selectedRoomId]);

  const loadRooms = useCallback(async () => {
    setLoadingRooms(true);
    const res = await apiClient.getAllChatRooms();
    if (res.success) {
      const list = res.data || [];
      setRooms(list);
      if (!selectedRoomIdRef.current && list.length > 0) {
        setSelectedRoomId(list[0].id);
      }
    } else {
      showToast('Không thể tải danh sách hội thoại: ' + res.message, 'error');
    }
    setLoadingRooms(false);
  }, [showToast]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  // Load messages when selecting a room
  useEffect(() => {
    if (!selectedRoomId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    setLoadingMsgs(true);
    apiClient
      .getChatMessages(selectedRoomId)
      .then((res) => {
        if (!cancelled && res.success) {
          setMessages(res.data || []);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingMsgs(false);
      });

    // Clear unread counter for staff on backend
    apiClient.markChatRoomRead(selectedRoomId).then((res) => {
      if (!cancelled && res.success && res.data) {
        setRooms((prev) =>
          prev.map((r) => (String(r.id) === String(selectedRoomId) ? res.data : r))
        );
      }
    });

    return () => {
      cancelled = true;
    };
  }, [selectedRoomId]);

  // Auto scroll when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, selectedRoomId]);

  // Subscribe to Staff SSE realtime stream
  useEffect(() => {
    const streamUrl = apiClient.getChatStreamUrl('staff');
    if (!streamUrl) return;

    const eventSource = new EventSource(streamUrl);

    eventSource.addEventListener('connected', () => {
      setSseConnected(true);
    });

    eventSource.addEventListener('message', (event) => {
      try {
        const payload = JSON.parse(event.data);
        const updatedRoom = payload?.room;
        const incomingMsg = payload?.message;

        if (updatedRoom) {
          setRooms((prev) => {
            const others = prev.filter((r) => String(r.id) !== String(updatedRoom.id));
            const normalizedRoom =
              String(updatedRoom.id) === String(selectedRoomIdRef.current)
                ? { ...updatedRoom, chuaDocNhanVien: 0 }
                : updatedRoom;
            return [normalizedRoom, ...others];
          });
        }

        if (incomingMsg && String(incomingMsg.phongChatId) === String(selectedRoomIdRef.current)) {
          setMessages((prev) =>
            prev.some((m) => String(m.id) === String(incomingMsg.id)) ? prev : [...prev, incomingMsg]
          );
          if (incomingMsg.vaiTroGui === 'KHACH_HANG') {
            apiClient.markChatRoomRead(incomingMsg.phongChatId);
          }
        }
      } catch {
        // ignore malformed SSE event
      }
    });

    eventSource.addEventListener('room_update', (event) => {
      try {
        const updatedRoom = JSON.parse(event.data);
        if (updatedRoom) {
          setRooms((prev) =>
            prev.map((r) => (String(r.id) === String(updatedRoom.id) ? updatedRoom : r))
          );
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
  }, []);

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter(
      (r) =>
        (r.tenKhachHang || '').toLowerCase().includes(q) ||
        (r.emailKhachHang || '').toLowerCase().includes(q) ||
        (r.sdtKhachHang || '').toLowerCase().includes(q) ||
        (r.tinNhanCuoi || '').toLowerCase().includes(q)
    );
  }, [rooms, search]);

  const activeRoom = useMemo(
    () => rooms.find((r) => String(r.id) === String(selectedRoomId)) || null,
    [rooms, selectedRoomId]
  );

  const totalUnread = useMemo(
    () => rooms.reduce((sum, r) => sum + (Number(r.chuaDocNhanVien) || 0), 0),
    [rooms]
  );

  const handleSend = async (e) => {
    e?.preventDefault();
    const text = replyText.trim();
    if (!text || !activeRoom?.id || sending) return;

    setSending(true);
    setReplyText('');
    const res = await apiClient.sendChatMessage(activeRoom.id, text);
    setSending(false);

    if (res.success && res.data) {
      setMessages((prev) =>
        prev.some((m) => String(m.id) === String(res.data.id)) ? prev : [...prev, res.data]
      );
    } else {
      setReplyText(text);
      showToast('Không thể gửi tin nhắn: ' + (res.message || 'Lỗi kết nối'), 'error');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Hỗ trợ trực tuyến"
        icon={MessageSquare}
      >
        <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-zinc-200 bg-white text-xs font-medium text-zinc-700">
          <span
            className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-emerald-500' : 'bg-amber-400'}`}
          />
          {sseConnected ? 'Realtime đang hoạt động' : 'Đang kết nối lại...'}
        </span>

        {totalUnread > 0 && (
          <span className="inline-flex items-center h-8 px-2.5 rounded-md bg-zinc-900 text-white text-xs font-medium tabular-nums">
            {totalUnread} chưa đọc
          </span>
        )}

        <button
          type="button"
          onClick={loadRooms}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-100 text-xs font-medium text-zinc-700 transition"
        >
          <RotateCw className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`} />
          <span>Tải lại</span>
        </button>
      </PageHeader>

      <div className="bg-white rounded-xl border border-zinc-200 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[calc(100vh-225px)] min-h-[520px]">
        {/* Cột trái: Danh sách hội thoại */}
        <div className="md:col-span-4 lg:col-span-4 border-b md:border-b-0 md:border-r border-zinc-200 flex flex-col min-h-0">
          <div className="p-3 border-b border-zinc-100">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm khách hàng, SĐT, email..."
                className="w-full h-9 pl-9 pr-3 text-xs border border-zinc-200 rounded-lg bg-white"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-zinc-100">
            {loadingRooms ? (
              <div className="py-12 flex items-center justify-center gap-2 text-xs text-zinc-400">
                <Loader2 className="w-4 h-4 animate-spin" /> Đang tải hội thoại...
              </div>
            ) : filteredRooms.length === 0 ? (
              <div className="py-14 px-6 text-center text-xs text-zinc-400">
                Chưa có cuộc trò chuyện nào từ khách hàng.
              </div>
            ) : (
              filteredRooms.map((r) => {
                const isSelected = String(r.id) === String(selectedRoomId);
                const unread = Number(r.chuaDocNhanVien) || 0;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRoomId(r.id)}
                    className={`w-full text-left px-3.5 py-3 flex items-start gap-3 transition-colors ${
                      isSelected ? 'bg-zinc-100' : 'hover:bg-zinc-50'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-zinc-900 text-white text-xs font-semibold flex items-center justify-center flex-shrink-0">
                      {(r.tenKhachHang || 'K').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-zinc-950 truncate">
                          {r.tenKhachHang || 'Khách hàng'}
                        </span>
                        <span className="text-[11px] text-zinc-400 tabular-nums flex-shrink-0">
                          {formatShortTime(r.thoiGianTinNhanCuoi || r.ngayTao)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p className="text-xs text-zinc-500 truncate m-0">
                          {r.tinNhanCuoi || 'Vừa khởi tạo hội thoại'}
                        </p>
                        {unread > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-zinc-900 text-white text-[10px] font-semibold inline-flex items-center justify-center flex-shrink-0">
                            {unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Cột phải: Nội dung hội thoại */}
        <div className="md:col-span-8 lg:col-span-8 flex flex-col min-h-0 bg-[#fcfcfc]">
          {!activeRoom ? (
            <div className="m-auto text-center px-6 py-12 space-y-2">
              <div className="w-11 h-11 rounded-xl bg-zinc-100 border border-zinc-200 text-zinc-400 flex items-center justify-center mx-auto">
                <MessageSquare className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-zinc-900">Chọn một cuộc trò chuyện</p>
              <p className="text-xs text-zinc-500">
                Tin nhắn mới từ khách hàng sẽ xuất hiện tự động tại đây theo thời gian thực.
              </p>
            </div>
          ) : (
            <>
              {/* Room header */}
              <div className="px-5 py-3.5 bg-white border-b border-zinc-200 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-zinc-900 text-white text-xs font-semibold flex items-center justify-center flex-shrink-0">
                    {(activeRoom.tenKhachHang || 'K').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-zinc-950 truncate">
                      {activeRoom.tenKhachHang || 'Khách hàng'}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-zinc-500 flex-wrap">
                      {activeRoom.sdtKhachHang && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {activeRoom.sdtKhachHang}
                        </span>
                      )}
                      {activeRoom.emailKhachHang && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3 h-3" /> {activeRoom.emailKhachHang}
                        </span>
                      )}
                      {!activeRoom.sdtKhachHang && !activeRoom.emailKhachHang && (
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3 h-3" /> Tài khoản khách hàng
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Message feed */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {loadingMsgs ? (
                  <div className="py-12 flex items-center justify-center gap-2 text-xs text-zinc-400">
                    <Loader2 className="w-4 h-4 animate-spin" /> Đang tải tin nhắn...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-zinc-400">
                    Chưa có tin nhắn nào trong hội thoại này.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isStaff = msg.vaiTroGui === 'NHAN_VIEN';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isStaff ? 'items-end' : 'items-start'}`}
                      >
                        <span className="text-[11px] text-zinc-400 mb-1 px-1">
                          {isStaff ? `${msg.tenNguoiGui || 'Nhân viên'} (PetUp)` : msg.tenNguoiGui || 'Khách hàng'}
                          {' · '}
                          {formatShortTime(msg.ngayTao)}
                        </span>
                        <div
                          className={`max-w-[78%] px-3.5 py-2.5 rounded-xl text-[13px] leading-relaxed whitespace-pre-line break-words ${
                            isStaff
                              ? 'bg-zinc-900 text-white rounded-br-sm'
                              : 'bg-white text-zinc-900 border border-zinc-200 rounded-bl-sm'
                          }`}
                        >
                          {msg.noiDung}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick replies */}
              <div className="px-4 py-2 bg-white border-t border-zinc-100 flex items-center gap-1.5 overflow-x-auto">
                {QUICK_REPLIES.map((qr, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setReplyText(qr)}
                    className="text-[11px] text-zinc-600 hover:text-zinc-950 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-md px-2.5 py-1 whitespace-nowrap transition"
                  >
                    {qr.length > 46 ? qr.substring(0, 46) + '…' : qr}
                  </button>
                ))}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="p-3.5 bg-white border-t border-zinc-200 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Trả lời ${activeRoom.tenKhachHang || 'khách hàng'}...`}
                  disabled={sending}
                  className="flex-1 h-10 px-3.5 text-sm border border-zinc-200 rounded-lg bg-white"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim() || sending}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium disabled:opacity-45 transition"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Gửi</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
