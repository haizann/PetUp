package com.example.petup.services.impl;

import com.example.petup.dtos.response.ChatMessageResponse;
import com.example.petup.dtos.response.ChatRoomResponse;
import com.example.petup.entities.NguoiDung;
import com.example.petup.entities.PhongChat;
import com.example.petup.entities.TinNhanChat;
import com.example.petup.enums.VaiTro;
import com.example.petup.exceptions.AccessDeniedException;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.PhongChatRepository;
import com.example.petup.repositories.TinNhanChatRepository;
import com.example.petup.services.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ChatServiceImpl implements ChatService {

    private final PhongChatRepository phongChatRepository;
    private final TinNhanChatRepository tinNhanChatRepository;
    private final ChatRealtimeHub realtimeHub;

    @Override
    public boolean isStaffUser(NguoiDung user) {
        if (user == null || user.getVaiTro() == null) {
            return false;
        }
        VaiTro role = user.getVaiTro();
        return role == VaiTro.ADMIN
                || role == VaiTro.QUAN_LY
                || role == VaiTro.NHAN_VIEN_CUU_TRO
                || role == VaiTro.NHAN_VIEN_CUA_HANG
                || role == VaiTro.BAC_SI_THU_Y;
    }

    @Override
    @Transactional(readOnly = true)
    public boolean canAccessRoom(UUID roomId, NguoiDung user) {
        if (user == null || roomId == null) {
            return false;
        }
        if (isStaffUser(user)) {
            return true;
        }
        return phongChatRepository.findById(roomId)
                .map(room -> room.getKhachHang() != null && user.getId().equals(room.getKhachHang().getId()))
                .orElse(false);
    }

    @Override
    @Transactional
    public ChatRoomResponse getOrCreateCustomerRoom(NguoiDung customer) {
        if (customer == null) {
            throw new BadRequestException("Vui lòng đăng nhập để sử dụng chat trực tuyến");
        }
        PhongChat room = phongChatRepository.findByKhachHangId(customer.getId())
                .orElseGet(() -> {
                    LocalDateTime now = LocalDateTime.now();
                    PhongChat created = PhongChat.builder()
                            .khachHang(customer)
                            .trangThai("DANG_MO")
                            .chuaDocNhanVien(0)
                            .chuaDocKhachHang(0)
                            .ngayTao(now)
                            .ngayCapNhat(now)
                            .build();
                    return phongChatRepository.save(created);
                });
        return toRoomResponse(room);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ChatRoomResponse> getAllRoomsForStaff() {
        return phongChatRepository.findAllByOrderByThoiGianTinNhanCuoiDescNgayTaoDesc()
                .stream()
                .map(this::toRoomResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ChatMessageResponse> getMessages(UUID roomId, NguoiDung requester) {
        PhongChat room = findRoomAndVerifyAccess(roomId, requester);
        return tinNhanChatRepository.findByPhongChatIdOrderByNgayTaoAsc(room.getId())
                .stream()
                .map(this::toMessageResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public ChatMessageResponse sendMessage(UUID roomId, NguoiDung sender, String content) {
        if (content == null || content.trim().isEmpty()) {
            throw new BadRequestException("Nội dung tin nhắn không được để trống");
        }
        PhongChat room = findRoomAndVerifyAccess(roomId, sender);
        String trimmed = content.trim();
        boolean fromStaff = isStaffUser(sender);
        LocalDateTime now = LocalDateTime.now();

        String senderDisplayName = (sender.getHoTen() != null && !sender.getHoTen().isBlank())
                ? sender.getHoTen().trim()
                : (sender.getTenDangNhap() != null ? sender.getTenDangNhap() : "Người dùng");

        TinNhanChat savedMsg = tinNhanChatRepository.save(
                TinNhanChat.builder()
                        .phongChat(room)
                        .nguoiGui(sender)
                        .vaiTroGui(fromStaff ? "NHAN_VIEN" : "KHACH_HANG")
                        .tenNguoiGui(senderDisplayName)
                        .noiDung(trimmed)
                        .daDoc(false)
                        .ngayTao(now)
                        .build()
        );

        room.setTinNhanCuoi(trimmed.length() > 480 ? trimmed.substring(0, 480) : trimmed);
        room.setThoiGianTinNhanCuoi(now);
        room.setNgayCapNhat(now);
        if (fromStaff) {
            room.setChuaDocKhachHang((room.getChuaDocKhachHang() != null ? room.getChuaDocKhachHang() : 0) + 1);
            room.setChuaDocNhanVien(0);
        } else {
            room.setChuaDocNhanVien((room.getChuaDocNhanVien() != null ? room.getChuaDocNhanVien() : 0) + 1);
            room.setChuaDocKhachHang(0);
        }
        PhongChat savedRoom = phongChatRepository.save(room);

        ChatRoomResponse roomResp = toRoomResponse(savedRoom);
        ChatMessageResponse msgResp = toMessageResponse(savedMsg);
        realtimeHub.broadcastMessage(roomResp, msgResp);
        return msgResp;
    }

    @Override
    @Transactional
    public ChatRoomResponse markAsRead(UUID roomId, NguoiDung reader) {
        PhongChat room = findRoomAndVerifyAccess(roomId, reader);
        boolean staff = isStaffUser(reader);
        boolean changed = false;

        if (staff && room.getChuaDocNhanVien() != null && room.getChuaDocNhanVien() > 0) {
            room.setChuaDocNhanVien(0);
            changed = true;
        } else if (!staff && room.getChuaDocKhachHang() != null && room.getChuaDocKhachHang() > 0) {
            room.setChuaDocKhachHang(0);
            changed = true;
        }

        if (changed) {
            room.setNgayCapNhat(LocalDateTime.now());
            room = phongChatRepository.save(room);
            ChatRoomResponse resp = toRoomResponse(room);
            realtimeHub.broadcastRoomUpdate(resp);
            return resp;
        }
        return toRoomResponse(room);
    }

    private PhongChat findRoomAndVerifyAccess(UUID roomId, NguoiDung user) {
        PhongChat room = phongChatRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("PhongChat", "id", roomId));
        if (!isStaffUser(user)
                && (room.getKhachHang() == null || !room.getKhachHang().getId().equals(user.getId()))) {
            throw new AccessDeniedException("Bạn không có quyền truy cập phòng chat này");
        }
        return room;
    }

    private ChatRoomResponse toRoomResponse(PhongChat room) {
        NguoiDung kh = room.getKhachHang();
        return ChatRoomResponse.builder()
                .id(room.getId())
                .khachHangId(kh != null ? kh.getId() : null)
                .tenKhachHang(kh != null ? (kh.getHoTen() != null ? kh.getHoTen() : kh.getTenDangNhap()) : "Khách hàng")
                .emailKhachHang(kh != null ? kh.getEmail() : null)
                .sdtKhachHang(kh != null ? kh.getSoDienThoai() : null)
                .anhDaiDienKhachHang(kh != null ? kh.getAnhDaiDien() : null)
                .trangThai(room.getTrangThai())
                .tinNhanCuoi(room.getTinNhanCuoi())
                .thoiGianTinNhanCuoi(room.getThoiGianTinNhanCuoi())
                .chuaDocNhanVien(room.getChuaDocNhanVien() != null ? room.getChuaDocNhanVien() : 0)
                .chuaDocKhachHang(room.getChuaDocKhachHang() != null ? room.getChuaDocKhachHang() : 0)
                .ngayTao(room.getNgayTao())
                .build();
    }

    private ChatMessageResponse toMessageResponse(TinNhanChat msg) {
        return ChatMessageResponse.builder()
                .id(msg.getId())
                .phongChatId(msg.getPhongChat() != null ? msg.getPhongChat().getId() : null)
                .nguoiGuiId(msg.getNguoiGui() != null ? msg.getNguoiGui().getId() : null)
                .vaiTroGui(msg.getVaiTroGui())
                .tenNguoiGui(msg.getTenNguoiGui())
                .noiDung(msg.getNoiDung())
                .daDoc(Boolean.TRUE.equals(msg.getDaDoc()))
                .ngayTao(msg.getNgayTao())
                .build();
    }
}
