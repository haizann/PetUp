package com.example.petup.services.impl;

import com.example.petup.dtos.request.AiChatRequest;
import com.example.petup.dtos.response.AiChatResponse;
import com.example.petup.entities.*;
import com.example.petup.enums.TrangThaiSanPham;
import com.example.petup.enums.TrangThaiThuCung;
import com.example.petup.repositories.*;
import com.example.petup.services.AiChatService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.text.Normalizer;
import java.text.NumberFormat;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiChatServiceImpl implements AiChatService {

    private static final int MAX_TOOL_ROUNDS = 4;
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter DATETIME_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final ThuCungRepository thuCungRepository;
    private final SanPhamRepository sanPhamRepository;
    private final DanhMucSanPhamRepository danhMucSanPhamRepository;
    private final HoSoYTeRepository hoSoYTeRepository;
    private final LichSuTiemChungRepository lichSuTiemChungRepository;
    private final BaiDangNhanNuoiRepository baiDangNhanNuoiRepository;
    private final VacXinRepository vacXinRepository;
    private final DonUngHoRepository donUngHoRepository;
    private final DonHangRepository donHangRepository;
    private final HoSoNhanNuoiRepository hoSoNhanNuoiRepository;
    private final ObjectMapper objectMapper;
    private final PlatformTransactionManager transactionManager;

    @Value("${ai.gemini.api-key:}")
    private String geminiApiKey;

    @Value("${ai.gemini.model:gemini-2.5-flash}")
    private String geminiModel;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    private volatile EndpointCandidate cachedWorkingEndpoint;

    private record GeminiRunResult(String reply, List<String> usedTools, String errorDetail) {
    }

    private record EndpointCandidate(String modelName, String template) {
    }

    private <T> T runInReadOnlyTx(java.util.function.Supplier<T> action) {
        TransactionTemplate tx = new TransactionTemplate(transactionManager);
        tx.setReadOnly(true);
        return tx.execute(status -> action.get());
    }

    @Override
    public AiChatResponse ask(AiChatRequest request, NguoiDung currentUser) {
        String userMessage = request.getMessage() != null ? request.getMessage().trim() : "";
        String diagnostic = null;

        // 1. Ưu tiên gọi Gemini với Function Calling (AI tự phân tích -> gọi DB khi
        // cần, câu ngoài tự trả lời)
        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            GeminiRunResult geminiResult = callGeminiWithTools(userMessage, request.getHistory(), currentUser);
            if (geminiResult != null && geminiResult.reply() != null && !geminiResult.reply().isBlank()) {
                boolean queriedDb = geminiResult.usedTools() != null && !geminiResult.usedTools().isEmpty();
                return AiChatResponse.builder()
                        .reply(geminiResult.reply().trim())
                        .suggestions(buildSuggestions(userMessage))
                        .provider("GEMINI")
                        .mode(queriedDb ? "AI_DB_QUERY" : "AI_GENERAL")
                        .usedTools(queriedDb ? geminiResult.usedTools() : List.of())
                        .timestamp(LocalDateTime.now())
                        .build();
            }
            if (geminiResult != null && geminiResult.errorDetail() != null) {
                diagnostic = geminiResult.errorDetail();
            }
        } else {
            diagnostic = "Chưa cấu hình ai.gemini.api-key trong application.properties";
        }

        // 2. Fallback thông minh dùng dữ liệu thực tế từ CSDL PetUp khi chưa kết nối
        // được Gemini
        String fallbackReply = runInReadOnlyTx(() -> buildSmartDatabaseReply(userMessage));
        return AiChatResponse.builder()
                .reply(fallbackReply)
                .suggestions(buildSuggestions(userMessage))
                .provider("PETUP_SMART")
                .mode("FALLBACK_DB")
                .usedTools(List.of("CSDL PetUp (dự phòng)"))
                .diagnostic(diagnostic)
                .timestamp(LocalDateTime.now())
                .build();
    }

    // =========================================================================
    // GEMINI FUNCTION CALLING ENGINE (Phân tích câu hỏi -> Truy vấn DB hoặc Tự trả
    // lời)
    // =========================================================================

    private GeminiRunResult callGeminiWithTools(
            String userMessage,
            List<AiChatRequest.HistoryItem> history,
            NguoiDung currentUser) {
        List<Map<String, Object>> contents = buildInitialContents(userMessage, history);
        Map<String, Object> systemInstruction = Map.of(
                "parts", List.of(Map.of("text", buildAgentSystemInstruction(currentUser))));
        List<Map<String, Object>> tools = buildToolDeclarations();
        Map<String, Object> toolConfig = Map.of(
                "functionCallingConfig", Map.of("mode", "AUTO"));
        Map<String, Object> generationConfig = Map.of(
                "temperature", 0.65,
                "maxOutputTokens", 2048);

        String trimmedKey = geminiApiKey.trim();
        List<EndpointCandidate> candidates = buildEndpointCandidates(trimmedKey);
        EndpointCandidate activeEndpoint = cachedWorkingEndpoint;
        LinkedHashSet<String> usedTools = new LinkedHashSet<>();
        String primaryError = null;
        String lastError = null;

        for (int round = 0; round < MAX_TOOL_ROUNDS; round++) {
            Map<String, Object> bodyMap = new LinkedHashMap<>();
            bodyMap.put("systemInstruction", systemInstruction);
            bodyMap.put("contents", contents);
            bodyMap.put("tools", tools);
            bodyMap.put("toolConfig", toolConfig);
            bodyMap.put("generationConfig", generationConfig);

            String jsonPayload;
            try {
                jsonPayload = objectMapper.writeValueAsString(bodyMap);
            } catch (Exception ex) {
                log.error("Không thể serialize payload Gemini: {}", ex.getMessage());
                return new GeminiRunResult(null, List.of(), "Lỗi serialize JSON: " + ex.getMessage());
            }

            JsonNode responseRoot = null;
            List<EndpointCandidate> toTry;
            if (activeEndpoint != null) {
                toTry = new ArrayList<>();
                toTry.add(activeEndpoint);
                for (EndpointCandidate c : candidates) {
                    if (!c.equals(activeEndpoint))
                        toTry.add(c);
                }
            } else {
                toTry = candidates;
            }

            for (EndpointCandidate cand : toTry) {
                try {
                    String endpoint = String.format(cand.template(), cand.modelName(), trimmedKey);
                    HttpRequest httpReq = HttpRequest.newBuilder()
                            .uri(URI.create(endpoint))
                            .header("Content-Type", "application/json")
                            .timeout(Duration.ofSeconds(25))
                            .POST(HttpRequest.BodyPublishers.ofString(jsonPayload))
                            .build();
                    HttpResponse<String> httpResp = httpClient.send(httpReq, HttpResponse.BodyHandlers.ofString());

                    int status = httpResp.statusCode();
                    if (status >= 200 && status < 300) {
                        responseRoot = objectMapper.readTree(httpResp.body());
                        activeEndpoint = cand;
                        cachedWorkingEndpoint = cand;
                        break;
                    } else {
                        String reason = extractGoogleErrorMessage(httpResp.body());
                        String errLine = "HTTP " + status + " (" + cand.modelName() + "): " + reason;
                        if (primaryError == null)
                            primaryError = errLine;
                        lastError = errLine;
                        log.warn("Gemini API tạm lỗi [model={}, status={}]: {} -> chuyển sang model dự phòng",
                                cand.modelName(), status, reason);
                    }
                } catch (Exception ex) {
                    String errLine = "Lỗi mạng/kết nối (" + cand.modelName() + "): " + ex.getMessage();
                    if (primaryError == null)
                        primaryError = errLine;
                    lastError = errLine;
                    log.warn("Không thể gọi Gemini API [model={}]: {}", cand.modelName(), ex.getMessage());
                }
            }

            if (responseRoot == null) {
                cachedWorkingEndpoint = null;
                return new GeminiRunResult(null, List.of(), primaryError != null ? primaryError : lastError);
            }

            JsonNode candidateNode = responseRoot.path("candidates").path(0);
            JsonNode contentNode = candidateNode.path("content");
            JsonNode partsNode = contentNode.path("parts");
            if (!partsNode.isArray() || partsNode.isEmpty()) {
                return new GeminiRunResult(null, List.of(), "Gemini trả về nội dung rỗng (finishReason="
                        + candidateNode.path("finishReason").asText("UNKNOWN") + ")");
            }

            // Kiểm tra xem Gemini có yêu cầu gọi DB tool hay không
            List<JsonNode> functionCallParts = new ArrayList<>();
            for (JsonNode part : partsNode) {
                if (part.has("functionCall")) {
                    functionCallParts.add(part.path("functionCall"));
                }
            }

            // Nếu AI KHÔNG gọi tool -> trả lời trực tiếp luôn (câu hỏi ngoài DB hoặc đã đủ
            // dữ liệu sau vòng trước)
            if (functionCallParts.isEmpty()) {
                String finalText = extractAnswerText(partsNode);
                if (finalText != null && !finalText.isBlank()) {
                    return new GeminiRunResult(finalText, new ArrayList<>(usedTools), null);
                }
                return new GeminiRunResult(null, List.of(), "Gemini không trả về văn bản phản hồi");
            }

            // Bảo toàn nguyên vẹn turn model (kể cả thoughtSignature của Gemini 2.5)
            Map<String, Object> modelTurn = objectMapper.convertValue(
                    contentNode, new TypeReference<Map<String, Object>>() {
                    });
            modelTurn.putIfAbsent("role", "model");
            contents.add(modelTurn);

            // Thực thi lần lượt các DB tool mà AI yêu cầu
            List<Map<String, Object>> functionResponseParts = new ArrayList<>();
            for (JsonNode fnCall : functionCallParts) {
                String fnName = fnCall.path("name").asText("");
                JsonNode argsNode = fnCall.path("args");
                log.info("AI Chat gọi DB tool: {} với tham số: {}", fnName, argsNode);

                String toolLabel = getFriendlyToolLabel(fnName);
                if (toolLabel != null) {
                    usedTools.add(toolLabel);
                }

                Map<String, Object> toolOutput = runInReadOnlyTx(() -> executeDbTool(fnName, argsNode, currentUser));
                functionResponseParts.add(Map.of(
                        "functionResponse", Map.of(
                                "name", fnName,
                                "response", Map.of("result", toolOutput))));
            }

            contents.add(Map.of(
                    "role", "user",
                    "parts", functionResponseParts));
        }

        return new GeminiRunResult(null, List.of(), lastError != null ? lastError : "Vượt quá số vòng gọi công cụ AI");
    }

    private String extractGoogleErrorMessage(String responseBody) {
        if (responseBody == null || responseBody.isBlank())
            return "Không có nội dung lỗi";
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            String msg = root.path("error").path("message").asText("");
            if (!msg.isBlank()) {
                return truncate(msg, 180);
            }
            if (root.isArray() && !root.isEmpty()) {
                msg = root.get(0).path("error").path("message").asText("");
                if (!msg.isBlank())
                    return truncate(msg, 180);
            }
        } catch (Exception ignored) {
        }
        return truncate(responseBody, 180);
    }

    private List<EndpointCandidate> buildEndpointCandidates(String trimmedKey) {
        LinkedHashSet<String> modelsToTry = new LinkedHashSet<>();
        if (geminiModel != null && !geminiModel.isBlank()) {
            modelsToTry.add(geminiModel.trim());
        }
        modelsToTry.add("gemini-2.5-flash");
        modelsToTry.add("gemini-2.5-flash-lite");
        modelsToTry.add("gemini-3.5-flash");
        modelsToTry.add("gemini-3.5-flash-lite");

        List<String> templates = trimmedKey.startsWith("AQ.")
                ? List.of(
                        "https://aiplatform.googleapis.com/v1/publishers/google/models/%s:generateContent?key=%s",
                        "https://aiplatform.googleapis.com/v1beta1/publishers/google/models/%s:generateContent?key=%s",
                        "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s")
                : List.of(
                        "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s");

        List<EndpointCandidate> list = new ArrayList<>();
        for (String model : modelsToTry) {
            for (String tpl : templates) {
                list.add(new EndpointCandidate(model, tpl));
            }
        }
        return list;
    }

    private List<Map<String, Object>> buildInitialContents(String userMessage,
            List<AiChatRequest.HistoryItem> history) {
        List<Map<String, Object>> contents = new ArrayList<>();
        String lastRole = null;

        if (history != null && !history.isEmpty()) {
            int start = Math.max(0, history.size() - 8);
            for (int i = start; i < history.size(); i++) {
                AiChatRequest.HistoryItem item = history.get(i);
                if (item == null || item.getContent() == null || item.getContent().isBlank())
                    continue;

                String text = item.getContent().trim();
                String role = "assistant".equalsIgnoreCase(item.getRole()) ? "model" : "user";

                if (contents.isEmpty() && !"user".equals(role))
                    continue;
                if (i == history.size() - 1 && "user".equals(role) && text.equals(userMessage))
                    continue;
                if (role.equals(lastRole))
                    continue;

                contents.add(Map.of(
                        "role", role,
                        "parts", List.of(Map.of("text", text))));
                lastRole = role;
            }
        }

        if ("user".equals(lastRole)) {
            contents.add(Map.of(
                    "role", "model",
                    "parts", List.of(Map.of("text", "Mình đang theo dõi câu hỏi của bạn."))));
        }

        contents.add(Map.of(
                "role", "user",
                "parts", List.of(Map.of("text", userMessage))));
        return contents;
    }

    private String extractAnswerText(JsonNode partsNode) {
        StringBuilder sb = new StringBuilder();
        for (JsonNode part : partsNode) {
            // Bỏ qua phần suy nghĩ nội bộ (thought=true) trên Gemini 2.5
            if (part.path("thought").asBoolean(false)) {
                continue;
            }
            String text = part.path("text").asText("");
            if (!text.isBlank()) {
                if (!sb.isEmpty())
                    sb.append("\n");
                sb.append(text);
            }
        }
        return sb.toString();
    }

    private String buildAgentSystemInstruction(NguoiDung currentUser) {
        String userLine = currentUser != null
                ? "Người dùng hiện ĐÃ ĐĂNG NHẬP với tên \"" + nullSafe(currentUser.getHoTen(), "Khách hàng")
                        + "\" (có thể tra cứu đơn hàng và hồ sơ nhận nuôi của chính họ bằng tool)."
                : "Người dùng hiện là KHÁCH VÃNG LAI (chưa đăng nhập).";

        return """
                Bạn là Trợ lý AI thông minh của Hệ thống Cứu trợ Động vật & Cửa hàng Thú cưng PetUp Đà Nẵng.
                Thông tin cố định của trung tâm:
                - Địa chỉ trạm: Đường Bạch Đằng, Q. Hải Châu, TP. Đà Nẵng
                - Hotline cứu hộ khẩn cấp 24/7: 0905 123 456 | Email: contact@petup.vn | Giờ đón thăm: 08:30 - 18:00 hằng ngày
                - Quy trình nhận nuôi: (1) Chọn bé tại /nhan-nuoi -> (2) Đăng nhập & điền phiếu khảo sát -> (3) Nhân viên xét duyệt & hẹn lịch gặp -> (4) Ký cam kết & đón bé (báo cáo sau nhận nuôi 3 kỳ trong 90 ngày).
                - Quyên góp trực tuyến: Hỗ trợ thanh toán qua thẻ nội địa Ngân hàng NCB tại /quyen-gop; ủng hộ hiện vật mang trực tiếp tới trạm.
                %s

                NGUYÊN TẮC PHÂN TÍCH CÂU HỎI VÀ SỬ DỤNG CÔNG CỤ:
                1. Khi câu hỏi liên quan đến DỮ LIỆU TRONG HỆ THỐNG PETUP (tìm chó/mèo theo loài/cân nặng/giới tính/trạng thái, xem sức khỏe & lịch tiêm phòng của một bé cụ thể, tìm sản phẩm/giá/khuyến mãi/tồn kho/danh mục tại PetUp Shop, số liệu thống kê cứu hộ & quyên góp, danh sách vắc xin, đơn hàng hoặc hồ sơ nhận nuôi của người dùng):
                   -> HÃY PHÂN TÍCH Ý ĐỊNH VÀ GỌI CÔNG CỤ (FUNCTION) TƯƠNG ỨNG để lấy dữ liệu chính xác từ cơ sở dữ liệu rồi mới tổng hợp câu trả lời.
                   -> QUAN TRỌNG KHI GỌI TOOL: Nếu người dùng hỏi chung chung theo mức giá/trạng thái (ví dụ "sản phẩm trên 200k", "sản phẩm dưới 200k", "các bé đang chờ nhận nuôi") thì ĐỂ TRỐNG tham số keyword (KHÔNG điền "sản phẩm" hay "thú cưng" vào keyword).
                   -> KHI ĐỐI CHIẾU GIÁ SẢN PHẨM: Công cụ search_products trả về đầy đủ danh sách sản phẩm đang hiển thị trong PetUp Shop (cả còn hàng và tạm hết hàng). Hãy tự kiểm tra KỸ TỪNG SẢN PHẨM trong mảng products dựa trên giá hiển thị thực tế (giaSauGiamVnd, và ghi chú giaGocVnd nếu đang giảm giá), sau đó LIỆT KÊ ĐẦY ĐỦ TẤT CẢ các sản phẩm thỏa điều kiện của khách, tuyệt đối KHÔNG bỏ sót món nào và KHÔNG tự bịa thêm. Lưu ý: ở Việt Nam khách nói "200" hoặc "200k" khi mua đồ thú cưng thường mang nghĩa 200.000₫ (nếu trong shop có sản phẩm giá < 1.000₫ thì hãy nêu rõ luôn để tránh hiểu nhầm).
                   -> Nếu DB trả về rỗng/không có mục nào khớp, hãy thông báo trung thực là hiện trong hệ thống chưa có mục khớp tiêu chí đó.
                2. Khi câu hỏi NẰM NGOÀI CƠ SỞ DỮ LIỆU PETUP (ví dụ: kinh nghiệm chăm sóc chó mèo, dinh dưỡng, dấu hiệu bệnh thú y, huấn luyện, kiến thức tổng quát, đời sống, học tập, công nghệ, nấu ăn, v.v.):
                   -> KHÔNG cần gọi công cụ DB; hãy tự trả lời trực tiếp bằng kiến thức của bạn một cách chính xác, tự nhiên và hữu ích!
                3. Luôn trả lời bằng tiếng Việt tự nhiên, rõ ràng, dễ đọc (dùng gạch đầu dòng gọn gàng khi liệt kê). Nếu khách cần nhân viên hỗ trợ trực tiếp/khẩn cấp, có thể nhắc chuyển sang tab "Chat trực tiếp".
                """
                .formatted(userLine);
    }

    // =========================================================================
    // KHAI BÁO CÁC CÔNG CỤ TRUY VẤN DATABASE CHO GEMINI
    // =========================================================================

    private List<Map<String, Object>> buildToolDeclarations() {
        List<Map<String, Object>> declarations = new ArrayList<>();

        // 1. search_pets
        declarations.add(Map.of(
                "name", "search_pets",
                "description",
                "Tìm kiếm danh sách thú cưng trong cơ sở dữ liệu PetUp theo loài, tên, giới tính, cân nặng hoặc trạng thái.",
                "parameters", Map.of(
                        "type", "OBJECT",
                        "properties", Map.of(
                                "keyword",
                                Map.of("type", "STRING", "description", "Từ khóa tìm theo tên, loài hoặc mô tả bé"),
                                "loai", Map.of("type", "STRING", "description", "Loài thú cưng, ví dụ: Chó, Mèo"),
                                "gioiTinh", Map.of("type", "STRING", "description", "Giới tính: Đực hoặc Cái"),
                                "trangThai",
                                Map.of("type", "STRING", "description",
                                        "Trạng thái: DANG_CHO_NHAN_NUOI (mặc định khi tìm nhận nuôi), DANG_DIEU_TRI, CHO_KHAM, DA_DUOC_NHAN_NUOI, hoặc ALL để tìm tất cả"),
                                "minWeightKg", Map.of("type", "NUMBER", "description", "Cân nặng tối thiểu (kg)"),
                                "maxWeightKg", Map.of("type", "NUMBER", "description", "Cân nặng tối đa (kg)"),
                                "limit", Map.of("type", "NUMBER", "description",
                                        "Số kết quả tối đa (mặc định 10, tối đa 20)")))));

        // 2. get_pet_details
        declarations.add(Map.of(
                "name", "get_pet_details",
                "description",
                "Tra cứu hồ sơ chi tiết của một bé thú cưng cụ thể theo tên, gồm thông tin cơ bản, hồ sơ y tế mới nhất, lịch sử tiêm phòng vắc xin và bài đăng nhận nuôi.",
                "parameters", Map.of(
                        "type", "OBJECT",
                        "properties", Map.of(
                                "petName", Map.of("type", "STRING", "description", "Tên của bé thú cưng cần tra cứu")),
                        "required", List.of("petName"))));

        // 3. search_products
        declarations.add(Map.of(
                "name", "search_products",
                "description",
                "Tìm kiếm tất cả sản phẩm hiển thị tại PetUp Shop theo từ khóa cụ thể, danh mục, khoảng giá (VNĐ) hoặc sắp xếp theo giá/khuyến mãi.",
                "parameters", Map.of(
                        "type", "OBJECT",
                        "properties", Map.of(
                                "keyword",
                                Map.of("type", "STRING", "description",
                                        "Từ khóa CỤ THỂ về tên/loại sản phẩm (vd: 'sữa tắm', 'pate', 'royal canin'). ĐỂ TRỐNG nếu khách hỏi chung chung như 'sản phẩm dưới 200k' hoặc 'tất cả sản phẩm'."),
                                "category",
                                Map.of("type", "STRING", "description",
                                        "Tên danh mục sản phẩm cụ thể, ví dụ: Thức ăn, Y tế, Phụ kiện (để trống nếu tìm mọi danh mục)"),
                                "minPrice",
                                Map.of("type", "NUMBER", "description",
                                        "Giá tối thiểu tính bằng VNĐ (ví dụ 100k = 100000)"),
                                "maxPrice",
                                Map.of("type", "NUMBER", "description",
                                        "Giá tối đa tính bằng VNĐ (ví dụ 200k = 200000)"),
                                "onlyInStock",
                                Map.of("type", "BOOLEAN", "description",
                                        "Chỉ lấy sản phẩm còn hàng (mặc định false để hiển thị đầy đủ như trang Cửa hàng; chỉ đặt true nếu khách yêu cầu 'chỉ lấy hàng còn sẵn')"),
                                "sortBy",
                                Map.of("type", "STRING", "description",
                                        "Cách sắp xếp: price_asc (giá tăng dần), price_desc (giá giảm dần), discount_desc (giảm giá nhiều nhất)"),
                                "limit", Map.of("type", "NUMBER", "description",
                                        "Số sản phẩm tối đa (mặc định 20, tối đa 50)")))));

        // 4. list_product_categories (không có tham số -> bỏ field parameters để tương
        // thích tuyệt đối với Gemini API)
        declarations.add(Map.of(
                "name", "list_product_categories",
                "description",
                "Liệt kê tất cả danh mục sản phẩm tại PetUp Shop kèm số lượng sản phẩm đang bán trong mỗi danh mục."));

        // 5. get_center_statistics
        declarations.add(Map.of(
                "name", "get_center_statistics",
                "description",
                "Lấy số liệu thống kê thực tế trực tiếp từ cơ sở dữ liệu PetUp: số bé đang chờ nhận nuôi, đang điều trị, đã có chủ, các loài hiện có, tổng số sản phẩm, tổng số lượt và số tiền quyên góp đã xác nhận."));

        // 6. list_vaccines
        declarations.add(Map.of(
                "name", "list_vaccines",
                "description",
                "Tra cứu danh mục các loại vắc xin thú y đang có trong cơ sở dữ liệu PetUp (tên, công dụng, cách dùng, lưu ý).",
                "parameters", Map.of(
                        "type", "OBJECT",
                        "properties", Map.of(
                                "keyword", Map.of("type", "STRING", "description",
                                        "Từ khóa lọc tên hoặc công dụng vắc xin (tùy chọn)")))));

        // 6b. list_pet_vaccinations
        declarations.add(Map.of(
                "name", "list_pet_vaccinations",
                "description",
                "Tra cứu lịch sử tiêm phòng vắc xin của các bé thú cưng trong hệ thống PetUp (trả về danh sách từng bé cùng các mũi vắc xin đã tiêm và ngày tiêm). Dùng công cụ này khi khách hỏi 'các bé đã tiêm những gì', 'thú cưng đã tiêm phòng chưa', hoặc hỏi lịch sử tiêm của nhiều bé.",
                "parameters", Map.of(
                        "type", "OBJECT",
                        "properties", Map.of(
                                "petName", Map.of("type", "STRING", "description",
                                        "Tên bé thú cưng cần lọc (để trống nếu hỏi chung tất cả các bé)")))));

        // 7. get_my_orders
        declarations.add(Map.of(
                "name", "get_my_orders",
                "description",
                "Tra cứu danh sách đơn hàng gần đây của người dùng đang đăng nhập (trạng thái đơn, thanh toán, tổng tiền, ngày đặt)."));

        // 8. get_my_adoptions
        declarations.add(Map.of(
                "name", "get_my_adoptions",
                "description",
                "Tra cứu danh sách hồ sơ đăng ký nhận nuôi thú cưng của người dùng đang đăng nhập (tên bé, trạng thái xét duyệt, ngày gửi, ghi chú)."));

        return List.of(Map.of("functionDeclarations", declarations));
    }

    private String getFriendlyToolLabel(String fnName) {
        return switch (fnName) {
            case "search_pets" -> "Tra cứu Thú cưng";
            case "get_pet_details" -> "Hồ sơ Y tế & Tiêm chủng";
            case "search_products" -> "Tra cứu Sản phẩm";
            case "list_product_categories" -> "Danh mục Sản phẩm";
            case "get_center_statistics" -> "Thống kê Trung tâm";
            case "list_vaccines" -> "Danh mục Vắc xin";
            case "list_pet_vaccinations" -> "Lịch sử Tiêm chủng";
            case "get_my_orders" -> "Đơn hàng của bạn";
            case "get_my_adoptions" -> "Hồ sơ Nhận nuôi của bạn";
            default -> null;
        };
    }

    // =========================================================================
    // THỰC THI TRUY VẤN DATABASE TỪ FUNCTION CALL CỦA AI
    // =========================================================================

    private Map<String, Object> executeDbTool(String fnName, JsonNode args, NguoiDung currentUser) {
        try {
            return switch (fnName) {
                case "search_pets" -> toolSearchPets(args);
                case "get_pet_details" -> toolGetPetDetails(args);
                case "search_products" -> toolSearchProducts(args);
                case "list_product_categories" -> toolListProductCategories();
                case "get_center_statistics" -> toolGetCenterStatistics();
                case "list_vaccines" -> toolListVaccines(args);
                case "list_pet_vaccinations" -> toolListPetVaccinations(args);
                case "get_my_orders" -> toolGetMyOrders(currentUser);
                case "get_my_adoptions" -> toolGetMyAdoptions(currentUser);
                default -> Map.of("error", "Công cụ không tồn tại: " + fnName);
            };
        } catch (Exception ex) {
            log.warn("Lỗi khi thực thi DB tool {}: {}", fnName, ex.getMessage());
            return Map.of("error", "Không thể truy vấn dữ liệu lúc này: " + ex.getMessage());
        }
    }

    private Map<String, Object> toolSearchPets(JsonNode args) {
        String keyword = stripGenericKeywords(normalizeVietnamese(getStringArg(args, "keyword")),
                "thu cung", "dong vat", "tat ca", "nhan nuoi", "tim chu", "pet", "pets", "all", "cac be", "be nao",
                "con nao");
        String loai = stripGenericKeywords(normalizeVietnamese(getStringArg(args, "loai")),
                "thu cung", "dong vat", "tat ca", "pet", "pets", "all");
        String gioiTinh = normalizeVietnamese(getStringArg(args, "gioiTinh"));
        String trangThaiRaw = getStringArg(args, "trangThai");
        Double minWeight = getDoubleArg(args, "minWeightKg");
        Double maxWeight = getDoubleArg(args, "maxWeightKg");
        int limit = Math.min(50, Math.max(1, getIntArg(args, "limit", 20)));

        TrangThaiThuCung filterStatus = null;
        if (trangThaiRaw != null && !trangThaiRaw.isBlank() && !"ALL".equalsIgnoreCase(trangThaiRaw.trim())) {
            try {
                filterStatus = TrangThaiThuCung.valueOf(trangThaiRaw.trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException ignored) {
                // Nếu AI gửi chuỗi lạ thì tìm tất cả trạng thái trừ DA_MAT
            }
        }

        final TrangThaiThuCung finalStatus = filterStatus;
        List<ThuCung> adoptableWithActivePost = thuCungRepository.findDangTimChuCoBaiDangHienThi();
        Set<UUID> adoptableWithPostIds = adoptableWithActivePost.stream()
                .map(ThuCung::getId)
                .collect(Collectors.toSet());

        List<ThuCung> allPets = (finalStatus == TrangThaiThuCung.DANG_CHO_NHAN_NUOI)
                ? adoptableWithActivePost
                : thuCungRepository.findByNgayXoaIsNull();

        List<ThuCung> matched = allPets.stream()
                .filter(p -> p.getTrangThai() != TrangThaiThuCung.DA_MAT)
                .filter(p -> finalStatus == null || p.getTrangThai() == finalStatus)
                .filter(p -> loai.isEmpty() || normalizeVietnamese(p.getLoai()).contains(loai))
                .filter(p -> gioiTinh.isEmpty() || normalizeVietnamese(p.getGioiTinh()).contains(gioiTinh))
                .filter(p -> {
                    if (keyword.isEmpty())
                        return true;
                    String combined = normalizeVietnamese(
                            nullSafe(p.getTenThuCung(), "") + " "
                                    + nullSafe(p.getLoai(), "") + " "
                                    + nullSafe(p.getMoTa(), "") + " "
                                    + nullSafe(p.getDiaChiCuuHo(), ""));
                    return combined.contains(keyword);
                })
                .filter(p -> {
                    if (minWeight == null && maxWeight == null)
                        return true;
                    if (p.getCanNang() == null)
                        return false;
                    double w = p.getCanNang().doubleValue();
                    if (minWeight != null && w < minWeight)
                        return false;
                    if (maxWeight != null && w > maxWeight)
                        return false;
                    return true;
                })
                .sorted(Comparator.comparing(
                        (ThuCung p) -> adoptableWithPostIds.contains(p.getId()) ? 0 : 1)
                        .thenComparing(p -> nullSafe(p.getTenThuCung(), "")))
                .collect(Collectors.toList());

        List<Map<String, Object>> items = matched.stream().limit(limit).map(p -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("tenThuCung", nullSafe(p.getTenThuCung(), "Chưa đặt tên"));
            m.put("loai", nullSafe(p.getLoai(), "Chưa rõ"));
            m.put("gioiTinh", nullSafe(p.getGioiTinh(), "Chưa rõ"));
            m.put("nhomTuoi", p.getNhomTuoi() != null ? p.getNhomTuoi().name() : "Chưa rõ");
            m.put("canNangKg", p.getCanNang());
            m.put("trangThai", translatePetStatus(p.getTrangThai()));
            m.put("dangTimChuCoBaiDangHienThi", adoptableWithPostIds.contains(p.getId()));
            m.put("moTa", truncate(p.getMoTa(), 180));
            m.put("ngayTiepNhan", p.getNgayTiepNhan() != null ? p.getNgayTiepNhan().format(DATE_FMT) : null);
            return m;
        }).collect(Collectors.toList());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalMatched", matched.size());
        result.put("returnedCount", items.size());
        result.put("pets", items);
        return result;
    }

    private Map<String, Object> toolGetPetDetails(JsonNode args) {
        String petNameNorm = normalizeVietnamese(getStringArg(args, "petName"));
        if (petNameNorm.isEmpty()) {
            return Map.of("found", false, "message", "Thiếu tên thú cưng cần tra cứu.");
        }

        List<ThuCung> matched = thuCungRepository.findByNgayXoaIsNull().stream()
                .filter(p -> normalizeVietnamese(p.getTenThuCung()).contains(petNameNorm))
                .limit(3)
                .collect(Collectors.toList());

        if (matched.isEmpty()) {
            return Map.of("found", false, "message", "Không tìm thấy thú cưng nào có tên khớp với '"
                    + getStringArg(args, "petName") + "' trong cơ sở dữ liệu.");
        }

        List<Map<String, Object>> profiles = new ArrayList<>();
        for (ThuCung pet : matched) {
            Map<String, Object> info = new LinkedHashMap<>();
            info.put("tenThuCung", pet.getTenThuCung());
            info.put("loai", nullSafe(pet.getLoai(), "Chưa rõ"));
            info.put("gioiTinh", nullSafe(pet.getGioiTinh(), "Chưa rõ"));
            info.put("nhomTuoi", pet.getNhomTuoi() != null ? pet.getNhomTuoi().name() : "Chưa rõ");
            info.put("canNangKg", pet.getCanNang());
            info.put("trangThai", translatePetStatus(pet.getTrangThai()));
            info.put("diaChiCuuHo", nullSafe(pet.getDiaChiCuuHo(), "Đà Nẵng"));
            info.put("ngayTiepNhan", pet.getNgayTiepNhan() != null ? pet.getNgayTiepNhan().format(DATE_FMT) : null);
            info.put("moTa", truncate(pet.getMoTa(), 260));

            // Hồ sơ y tế mới nhất
            hoSoYTeRepository.findTopByThuCungIdOrderByNgayKiemTraDesc(pet.getId()).ifPresent(hs -> {
                Map<String, Object> med = new LinkedHashMap<>();
                med.put("ngayKiemTra", hs.getNgayKiemTra() != null ? hs.getNgayKiemTra().format(DATE_FMT) : null);
                med.put("tinhTrangSucKhoe", nullSafe(hs.getTinhTrangSucKhoe(), "Chưa cập nhật"));
                med.put("benhLy", nullSafe(hs.getBenhLy(), "Không có"));
                med.put("ketLuan", hs.getKetLuan() != null ? hs.getKetLuan().name() : null);
                med.put("duDieuKienNhanNuoi", hs.getDuDieuKienNhanNuoi());
                med.put("ghiChu", truncate(hs.getGhiChu(), 160));
                info.put("hoSoYTeMoiNhat", med);
            });

            // Lịch sử tiêm chủng
            List<Map<String, Object>> vaccines = lichSuTiemChungRepository.findByThuCungId(pet.getId()).stream()
                    .map(ls -> {
                        Map<String, Object> v = new LinkedHashMap<>();
                        v.put("tenVacXin", ls.getVacXin() != null ? ls.getVacXin().getTenVacXin() : "Vắc xin");
                        v.put("ngayTiem", ls.getNgayTiem() != null ? ls.getNgayTiem().format(DATE_FMT) : null);
                        v.put("ghiChu", truncate(ls.getGhiChu(), 120));
                        return v;
                    })
                    .collect(Collectors.toList());
            info.put("lichSuTiemChung", vaccines);

            // Bài đăng nhận nuôi mới nhất
            List<BaiDangNhanNuoi> posts = baiDangNhanNuoiRepository
                    .findByThuCungIdAndNgayXoaIsNullOrderByNgayDangDesc(pet.getId());
            if (!posts.isEmpty()) {
                BaiDangNhanNuoi latest = posts.get(0);
                info.put("baiDangNhanNuoi", Map.of(
                        "tieuDe", nullSafe(latest.getTieuDe(), ""),
                        "dangHienThi", Boolean.TRUE.equals(latest.getTrangThai()),
                        "noiDung", truncate(latest.getNoiDung(), 220)));
            }
            profiles.add(info);
        }

        return Map.of("found", true, "count", profiles.size(), "profiles", profiles);
    }

    private Map<String, Object> toolSearchProducts(JsonNode args) {
        String rawKeyword = normalizeVietnamese(getStringArg(args, "keyword"));
        String keyword = stripGenericKeywords(rawKeyword,
                "san pham", "cua hang", "petup shop", "petup", "shop", "tat ca", "moi", "hang hoa",
                "product", "products", "all", "gia re", "duoi", "tren");
        String rawCategory = normalizeVietnamese(getStringArg(args, "category"));
        String category = stripGenericKeywords(rawCategory, "tat ca", "san pham", "cua hang", "all");

        Double minPrice = normalizeVndArg(getDoubleArg(args, "minPrice"));
        Double maxPrice = normalizeVndArg(getDoubleArg(args, "maxPrice"));
        boolean onlyInStock = args != null && args.has("onlyInStock") && args.path("onlyInStock").asBoolean(false);
        String sortBy = getStringArg(args, "sortBy");
        int limit = Math.min(50, Math.max(1, getIntArg(args, "limit", 20)));

        // Đồng bộ đúng logic hiển thị trang Cửa hàng công khai
        // (SanPhamServiceImpl.searchPublic):
        // lấy toàn bộ sản phẩm chưa xóa và không ở trạng thái NGUNG_BAN (bao gồm cả
        // DANG_BAN lẫn HET_HANG)
        List<SanPham> visibleShopProducts = sanPhamRepository.findByNgayXoaIsNull().stream()
                .filter(sp -> sp.getTrangThai() != TrangThaiSanPham.NGUNG_BAN)
                .collect(Collectors.toList());

        List<SanPham> matched;
        boolean returnedFullShopCatalog = false;

        if (visibleShopProducts.size() <= 40) {
            // Cửa hàng <= 40 sản phẩm: trả toàn bộ danh sách thực tế đang hiển thị bán
            // trong shop
            // để Gemini tự đối chiếu chính xác theo giá gốc / giá sau giảm / tồn kho, tránh
            // lọc sót do AI truyền sai keyword hoặc onlyInStock
            matched = new ArrayList<>(visibleShopProducts);
            returnedFullShopCatalog = true;
        } else {
            matched = visibleShopProducts.stream()
                    .filter(sp -> !onlyInStock || (sp.getTrangThai() == TrangThaiSanPham.DANG_BAN
                            && sp.getSoLuongTon() != null && sp.getSoLuongTon() > 0))
                    .filter(sp -> {
                        if (category.isEmpty())
                            return true;
                        String catName = sp.getDanhMuc() != null ? normalizeVietnamese(sp.getDanhMuc().getTenDanhMuc())
                                : "";
                        return catName.contains(category);
                    })
                    .filter(sp -> {
                        if (keyword.isEmpty())
                            return true;
                        String catName = sp.getDanhMuc() != null ? nullSafe(sp.getDanhMuc().getTenDanhMuc(), "") : "";
                        String combined = normalizeVietnamese(
                                nullSafe(sp.getTenSanPham(), "") + " "
                                        + nullSafe(sp.getThuongHieu(), "") + " "
                                        + nullSafe(sp.getMoTa(), "") + " "
                                        + catName);
                        if (combined.contains(keyword))
                            return true;
                        String[] tokens = keyword.split("\\s+");
                        int hit = 0;
                        for (String tk : tokens) {
                            if (tk.length() >= 2 && combined.contains(tk))
                                hit++;
                        }
                        return tokens.length > 0 && hit >= Math.max(1, tokens.length - 1);
                    })
                    .filter(sp -> {
                        BigDecimal finalPrice = computeFinalPrice(sp);
                        double price = finalPrice.doubleValue();
                        if (minPrice != null && price < minPrice)
                            return false;
                        if (maxPrice != null && price > maxPrice)
                            return false;
                        return true;
                    })
                    .collect(Collectors.toList());
        }

        if ("price_asc".equalsIgnoreCase(sortBy)) {
            matched.sort(Comparator.comparing(this::computeFinalPrice));
        } else if ("price_desc".equalsIgnoreCase(sortBy)) {
            matched.sort(Comparator.comparing(this::computeFinalPrice).reversed());
        } else if ("discount_desc".equalsIgnoreCase(sortBy)) {
            matched.sort(Comparator.comparing(
                    (SanPham sp) -> sp.getPhanTramGiam() != null ? sp.getPhanTramGiam() : BigDecimal.ZERO).reversed());
        } else {
            matched.sort(Comparator.comparing(this::computeFinalPrice));
        }

        log.info(
                "DB tool search_products -> totalVisibleInShop={}, returnedFullCatalog={}, keyword='{}', minPrice={}, maxPrice={}, returned={}",
                visibleShopProducts.size(), returnedFullShopCatalog, rawKeyword, minPrice, maxPrice,
                Math.min(matched.size(), Math.max(limit, 40)));

        int effectiveLimit = returnedFullShopCatalog ? visibleShopProducts.size() : limit;
        List<Map<String, Object>> items = matched.stream().limit(effectiveLimit).map(sp -> {
            BigDecimal finalPrice = computeFinalPrice(sp);
            boolean inStock = sp.getTrangThai() == TrangThaiSanPham.DANG_BAN
                    && sp.getSoLuongTon() != null && sp.getSoLuongTon() > 0;
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("tenSanPham", sp.getTenSanPham());
            m.put("danhMuc", sp.getDanhMuc() != null ? sp.getDanhMuc().getTenDanhMuc() : "Khác");
            m.put("thuongHieu", nullSafe(sp.getThuongHieu(), "Chưa rõ"));
            m.put("giaGocVnd", sp.getGiaBan());
            m.put("phanTramGiam", sp.getPhanTramGiam());
            m.put("giaSauGiamVnd", finalPrice);
            m.put("giaHienThi", formatVnd(finalPrice));
            m.put("soLuongTon", sp.getSoLuongTon() != null ? sp.getSoLuongTon() : 0);
            m.put("trangThai", sp.getTrangThai() != null ? sp.getTrangThai().name() : "DANG_BAN");
            m.put("tinhTrangKho", inStock ? "Còn hàng" : "Hết hàng");
            m.put("donViTinh", nullSafe(sp.getDonViTinh(), "Sản phẩm"));
            m.put("moTa", truncate(sp.getMoTa(), 140));
            return m;
        }).collect(Collectors.toList());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalVisibleInShop", visibleShopProducts.size());
        result.put("returnedCount", items.size());
        result.put("isFullShopCatalog", returnedFullShopCatalog);
        if (returnedFullShopCatalog) {
            result.put("instruction",
                    "Đây là TOÀN BỘ sản phẩm đang hiển thị trong PetUp Shop. Hãy tự lọc đúng theo điều kiện giá/tên/danh mục khách hỏi dựa trên giaSauGiamVnd (và nêu giaGocVnd nếu có giảm giá) và liệt kê ĐẦY ĐỦ tất cả sản phẩm thỏa mãn, không bỏ sót.");
        }
        result.put("products", items);
        return result;
    }

    private Map<String, Object> toolListProductCategories() {
        List<DanhMucSanPham> categories = danhMucSanPhamRepository.findByTrangThai(true);
        List<SanPham> visibleProducts = sanPhamRepository.findByNgayXoaIsNull().stream()
                .filter(sp -> sp.getTrangThai() != TrangThaiSanPham.NGUNG_BAN)
                .collect(Collectors.toList());

        Map<UUID, Long> countByCat = visibleProducts.stream()
                .filter(sp -> sp.getDanhMuc() != null && sp.getDanhMuc().getId() != null)
                .collect(Collectors.groupingBy(sp -> sp.getDanhMuc().getId(), Collectors.counting()));

        List<Map<String, Object>> items = categories.stream().map(cat -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("tenDanhMuc", cat.getTenDanhMuc());
            m.put("moTa", truncate(cat.getMoTa(), 140));
            m.put("soSanPham", countByCat.getOrDefault(cat.getId(), 0L));
            return m;
        }).collect(Collectors.toList());

        return Map.of("totalCategories", items.size(), "categories", items);
    }

    private Map<String, Object> toolGetCenterStatistics() {
        long adoptable = thuCungRepository.countDangTimChuCoBaiDangHienThi();
        long caring = thuCungRepository.countByTrangThaiInAndNgayXoaIsNull(
                List.of(TrangThaiThuCung.DANG_DIEU_TRI, TrangThaiThuCung.CHO_KHAM, TrangThaiThuCung.CHO_KHAM_LAI));
        long adopted = thuCungRepository.countByTrangThaiAndNgayXoaIsNull(TrangThaiThuCung.DA_DUOC_NHAN_NUOI);
        long totalPets = thuCungRepository.findByNgayXoaIsNull().size();
        List<String> species = thuCungRepository.findDistinctLoai();

        List<SanPham> visibleProducts = sanPhamRepository.findByNgayXoaIsNull().stream()
                .filter(sp -> sp.getTrangThai() != TrangThaiSanPham.NGUNG_BAN)
                .collect(Collectors.toList());
        long inStockProducts = visibleProducts.stream()
                .filter(sp -> sp.getTrangThai() == TrangThaiSanPham.DANG_BAN
                        && sp.getSoLuongTon() != null && sp.getSoLuongTon() > 0)
                .count();

        List<DonUngHo> allDonations = donUngHoRepository.findAll();
        BigDecimal totalDonationMoney = allDonations.stream()
                .map(DonUngHo::getSoTien)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("soBeDangChoNhanNuoi", adoptable);
        stats.put("soBeDangChamSocYTe", caring);
        stats.put("soBeDaCoMaiAm", adopted);
        stats.put("tongSoThuCungTrongHeThong", totalPets);
        stats.put("cacLoaiHienCo", species);
        stats.put("tongSanPhamHienThiCuaHang", visibleProducts.size());
        stats.put("soSanPhamConHang", inStockProducts);
        stats.put("soLuotQuyenGop", allDonations.size());
        stats.put("tongTienQuyenGop", formatVnd(totalDonationMoney));
        return stats;
    }

    private Map<String, Object> toolListVaccines(JsonNode args) {
        String keyword = normalizeVietnamese(getStringArg(args, "keyword"));
        List<Map<String, Object>> items = vacXinRepository.findAll().stream()
                .filter(v -> {
                    if (keyword.isEmpty())
                        return true;
                    String text = normalizeVietnamese(
                            nullSafe(v.getTenVacXin(), "") + " " + nullSafe(v.getCongDung(), ""));
                    return text.contains(keyword);
                })
                .limit(15)
                .map(v -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("tenVacXin", v.getTenVacXin());
                    m.put("congDung", truncate(v.getCongDung(), 180));
                    m.put("cachSuDung", truncate(v.getCachSuDung(), 140));
                    m.put("luuY", truncate(v.getLuuY(), 140));
                    return m;
                })
                .collect(Collectors.toList());

        return Map.of("count", items.size(), "vaccines", items);
    }

    private Map<String, Object> toolListPetVaccinations(JsonNode args) {
        String petNameFilter = normalizeVietnamese(getStringArg(args, "petName"));
        List<LichSuTiemChung> allRecords = lichSuTiemChungRepository.findAll();

        Map<UUID, List<LichSuTiemChung>> groupedByPet = new LinkedHashMap<>();
        allRecords.stream()
                .filter(ls -> ls.getThuCung() != null && ls.getThuCung().getNgayXoa() == null)
                .filter(ls -> petNameFilter.isEmpty()
                        || normalizeVietnamese(ls.getThuCung().getTenThuCung()).contains(petNameFilter))
                .sorted(Comparator.comparing(
                        LichSuTiemChung::getNgayTiem, Comparator.nullsLast(Comparator.reverseOrder())))
                .forEach(ls -> groupedByPet
                        .computeIfAbsent(ls.getThuCung().getId(), k -> new ArrayList<>())
                        .add(ls));

        List<Map<String, Object>> petList = new ArrayList<>();
        for (List<LichSuTiemChung> records : groupedByPet.values()) {
            if (records.isEmpty())
                continue;
            ThuCung pet = records.get(0).getThuCung();
            Map<String, Object> entry = new LinkedHashMap<>();
            entry.put("tenThuCung", nullSafe(pet.getTenThuCung(), "Chưa đặt tên"));
            entry.put("loai", nullSafe(pet.getLoai(), "Thú cưng"));
            entry.put("trangThai", translatePetStatus(pet.getTrangThai()));
            List<Map<String, Object>> shots = records.stream().map(ls -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("tenVacXin",
                        ls.getVacXin() != null ? nullSafe(ls.getVacXin().getTenVacXin(), "Vắc xin") : "Vắc xin");
                m.put("ngayTiem", ls.getNgayTiem() != null ? ls.getNgayTiem().format(DATE_FMT) : "Chưa ghi nhận");
                if (ls.getGhiChu() != null && !ls.getGhiChu().isBlank()) {
                    m.put("ghiChu", truncate(ls.getGhiChu(), 120));
                }
                return m;
            }).collect(Collectors.toList());
            entry.put("cacMuiDaTiem", shots);
            petList.add(entry);
            if (petList.size() >= 25)
                break;
        }

        return Map.of(
                "totalPetsWithVaccinations", petList.size(),
                "totalVaccinationRecords", allRecords.size(),
                "vaccinationsByPet", petList);
    }

    private Map<String, Object> toolGetMyOrders(NguoiDung currentUser) {
        if (currentUser == null) {
            return Map.of(
                    "authenticated", false,
                    "message",
                    "Người dùng chưa đăng nhập. Hãy mời họ đăng nhập tại /dang-nhap để tra cứu đơn hàng cá nhân.");
        }
        List<DonHang> orders = donHangRepository.findByNguoiDungIdOrderByNgayDatDesc(currentUser.getId());
        List<Map<String, Object>> items = orders.stream().limit(5).map(dh -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("maDonNgan", dh.getId().toString().substring(0, 8).toUpperCase(Locale.ROOT));
            m.put("ngayDat", dh.getNgayDat() != null ? dh.getNgayDat().format(DATETIME_FMT) : null);
            m.put("tongTien", formatVnd(dh.getTongTien()));
            m.put("trangThaiDon", dh.getTrangThai() != null ? dh.getTrangThai().name() : null);
            m.put("trangThaiThanhToan", dh.getTrangThaiThanhToan() != null ? dh.getTrangThaiThanhToan().name() : null);
            m.put("phuongThucThanhToan",
                    dh.getPhuongThucThanhToan() != null ? dh.getPhuongThucThanhToan().name() : null);
            m.put("phuongThucNhan", dh.getPhuongThucNhan() != null ? dh.getPhuongThucNhan().name() : null);
            m.put("diaChiGiaoHang", nullSafe(dh.getDiaChiGiaoHang(), "Nhận tại trung tâm"));
            return m;
        }).collect(Collectors.toList());

        return Map.of(
                "authenticated", true,
                "totalOrders", orders.size(),
                "recentOrders", items);
    }

    private Map<String, Object> toolGetMyAdoptions(NguoiDung currentUser) {
        if (currentUser == null) {
            return Map.of(
                    "authenticated", false,
                    "message",
                    "Người dùng chưa đăng nhập. Hãy mời họ đăng nhập tại /dang-nhap để kiểm tra hồ sơ nhận nuôi cá nhân.");
        }
        List<HoSoNhanNuoi> list = hoSoNhanNuoiRepository.findByNguoiDungId(currentUser.getId());
        list.sort(Comparator.comparing(
                HoSoNhanNuoi::getNgayGui, Comparator.nullsLast(Comparator.reverseOrder())));

        List<Map<String, Object>> items = list.stream().limit(6).map(hs -> {
            ThuCung tc = hs.getBaiDang() != null ? hs.getBaiDang().getThuCung() : null;
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("tenThuCung", tc != null ? tc.getTenThuCung() : "Chưa rõ");
            m.put("loai", tc != null ? nullSafe(tc.getLoai(), "") : "");
            m.put("trangThai", hs.getTrangThai() != null ? hs.getTrangThai().name() : null);
            m.put("ngayGui", hs.getNgayGui() != null ? hs.getNgayGui().format(DATETIME_FMT) : null);
            m.put("ngayDuyet", hs.getNgayDuyet() != null ? hs.getNgayDuyet().format(DATETIME_FMT) : null);
            m.put("lyDoHuy", truncate(hs.getLyDoHuy(), 160));
            return m;
        }).collect(Collectors.toList());

        return Map.of(
                "authenticated", true,
                "totalApplications", list.size(),
                "applications", items);
    }

    // =========================================================================
    // FALLBACK THÔNG MINH KHI GEMINI CHƯA KẾT NỐI ĐƯỢC
    // =========================================================================

    private String buildSmartDatabaseReply(String rawMessage) {
        List<ThuCung> adoptablePets = thuCungRepository.findDangTimChuCoBaiDangHienThi();
        long caringCount = thuCungRepository.countByTrangThaiInAndNgayXoaIsNull(
                List.of(TrangThaiThuCung.DANG_DIEU_TRI, TrangThaiThuCung.CHO_KHAM, TrangThaiThuCung.CHO_KHAM_LAI));
        long adoptedCount = thuCungRepository.countByTrangThaiAndNgayXoaIsNull(TrangThaiThuCung.DA_DUOC_NHAN_NUOI);
        List<SanPham> activeProducts = sanPhamRepository.findByNgayXoaIsNull().stream()
                .filter(p -> p.getTrangThai() == TrangThaiSanPham.DANG_BAN
                        && p.getSoLuongTon() != null && p.getSoLuongTon() > 0)
                .collect(Collectors.toList());

        String norm = normalizeVietnamese(rawMessage);

        if (norm.matches("^(xin chao|chao|hello|hi|hey|alo|petup).*") && norm.length() < 32) {
            return String.format(
                    "Xin chào bạn! Mình là Trợ lý AI của PetUp Đà Nẵng.\n\n"
                            + "Hiện trung tâm đang có %d bé sẵn sàng tìm chủ, %d bé đang được chăm sóc y tế và %d sản phẩm gây quỹ tại cửa hàng.\n"
                            + "Bạn cần tư vấn nhận nuôi, tìm sản phẩm hay hỗ trợ quyên góp?",
                    adoptablePets.size(), caringCount, activeProducts.size());
        }

        if (containsAny(norm, "tiem", "vac xin", "vacxin", "vaccine", "mui tiem", "tiem phong", "tiem chung")) {
            List<LichSuTiemChung> records = lichSuTiemChungRepository.findAll().stream()
                    .filter(ls -> ls.getThuCung() != null && ls.getThuCung().getNgayXoa() == null)
                    .sorted(Comparator.comparing(
                            LichSuTiemChung::getNgayTiem, Comparator.nullsLast(Comparator.reverseOrder())))
                    .collect(Collectors.toList());

            if (records.isEmpty()) {
                List<VacXin> vaccines = vacXinRepository.findAll();
                if (vaccines.isEmpty()) {
                    return "Hiện hệ thống chưa ghi nhận lịch sử tiêm chủng của các bé. Bạn vui lòng liên hệ trực tiếp trạm qua tab \"Chat trực tiếp\" để được hỗ trợ chi tiết nhé!";
                }
                StringBuilder sb = new StringBuilder(
                        "Hiện hệ thống chưa có bản ghi mũi tiêm cụ thể, danh mục vắc xin đang sử dụng tại PetUp gồm:\n");
                vaccines.stream().limit(8)
                        .forEach(v -> sb.append("• ").append(nullSafe(v.getTenVacXin(), "Vắc xin")).append("\n"));
                return sb.toString().trim();
            }

            Map<UUID, List<LichSuTiemChung>> byPet = new LinkedHashMap<>();
            for (LichSuTiemChung ls : records) {
                byPet.computeIfAbsent(ls.getThuCung().getId(), k -> new ArrayList<>()).add(ls);
            }

            StringBuilder sb = new StringBuilder("Thông tin lịch sử tiêm phòng của các bé tại PetUp:\n");
            byPet.values().stream().limit(12).forEach(list -> {
                ThuCung pet = list.get(0).getThuCung();
                String shotsSummary = list.stream()
                        .map(ls -> {
                            String vName = ls.getVacXin() != null ? nullSafe(ls.getVacXin().getTenVacXin(), "Vắc xin")
                                    : "Vắc xin";
                            return ls.getNgayTiem() != null ? vName + " (" + ls.getNgayTiem().format(DATE_FMT) + ")"
                                    : vName;
                        })
                        .collect(Collectors.joining(", "));
                sb.append("• **").append(nullSafe(pet.getTenThuCung(), "Thú cưng")).append("** (")
                        .append(nullSafe(pet.getLoai(), "Thú cưng")).append("): ")
                        .append(shotsSummary).append("\n");
            });
            sb.append("\nBạn có thể hỏi tên một bé cụ thể để xem chi tiết hồ sơ sức khỏe và các mũi tiêm của bé nhé!");
            return sb.toString();
        }

        if (containsAny(norm, "quy trinh", "thu tuc", "dieu kien", "cach nhan nuoi", "dang ky nhan nuoi",
                "phi nhan nuoi")) {
            return "Quy trình nhận nuôi thú cưng tại PetUp gồm 4 bước minh bạch:\n"
                    + "1. Chọn bé phù hợp tại mục Nhận nuôi (/nhan-nuoi) và xem hồ sơ sức khỏe.\n"
                    + "2. Đăng nhập tài khoản và điền phiếu khảo sát nhận nuôi.\n"
                    + "3. Đội ngũ cứu trợ xét duyệt hồ sơ và hẹn lịch gặp gỡ làm quen tại trạm.\n"
                    + "4. Ký cam kết trách nhiệm, đón bé về nhà và gửi báo cáo tình hình 3 kỳ trong 90 ngày đầu.";
        }

        if (containsAny(norm, "nhan nuoi", "thu cung", "tim chu", "cho ", "meo", "be nao", "con cho", "con meo", "cun",
                "boss")) {
            boolean wantCat = containsAny(norm, "meo", "cat");
            boolean wantDog = containsAny(norm, "cho", "cun", "dog");

            List<ThuCung> matched = adoptablePets.stream().filter(p -> {
                String loaiNorm = normalizeVietnamese(p.getLoai());
                if (wantCat && !wantDog)
                    return loaiNorm.contains("meo");
                if (wantDog && !wantCat)
                    return loaiNorm.contains("cho");
                return true;
            }).collect(Collectors.toList());

            if (matched.isEmpty()) {
                return String.format(
                        "Hiện tại chưa có bé phù hợp đúng tiêu chí bạn tìm (tổng cộng có %d bé đang chờ nhận nuôi và %d bé đang được chăm sóc y tế tại trạm).",
                        adoptablePets.size(), caringCount);
            }

            StringBuilder sb = new StringBuilder();
            sb.append(String.format("Hiện PetUp có %d bé đang sẵn sàng đón mái ấm:\n", matched.size()));
            matched.stream().limit(5).forEach(p -> {
                sb.append("• ").append(p.getTenThuCung())
                        .append(" — ").append(nullSafe(p.getLoai(), "Thú cưng"))
                        .append(", ").append(nullSafe(p.getGioiTinh(), "Chưa rõ"));
                if (p.getCanNang() != null)
                    sb.append(", ").append(p.getCanNang()).append(" kg");
                sb.append("\n");
            });
            sb.append("\nBạn có thể vào mục Nhận nuôi (/nhan-nuoi) để xem ảnh và đăng ký gặp mặt nhé!");
            return sb.toString();
        }

        if (containsAny(norm, "san pham", "cua hang", "shop", "thuc an", "hat", "pate", "sua tam", "phu kien",
                "do choi", "mua ", "gia ")) {
            if (activeProducts.isEmpty()) {
                return "Hiện tại cửa hàng đang cập nhật thêm sản phẩm mới. Bạn vui lòng quay lại mục Cửa hàng (/cua-hang) sau ít phút nhé!";
            }
            StringBuilder sb = new StringBuilder("Một số sản phẩm đang có sẵn tại PetUp Shop:\n");
            activeProducts.stream().limit(5).forEach(sp -> sb.append("• ")
                    .append(sp.getTenSanPham())
                    .append(" — ").append(formatVnd(computeFinalPrice(sp)))
                    .append(" (Còn ").append(sp.getSoLuongTon()).append(")\n"));
            sb.append("\nBạn có thể vào mục Cửa hàng (/cua-hang) để xem đầy đủ sản phẩm và đặt mua.");
            return sb.toString();
        }

        if (containsAny(norm, "quyen gop", "ung ho", "donate", "tu thien", "ngan hang", "ncb", "chuyen khoan")) {
            return "Bạn có thể ủng hộ các bé cứu hộ tại trang Quyên góp (/quyen-gop) qua thẻ nội địa Ngân hàng NCB hoặc mang trực tiếp thức ăn/thuốc tới trạm Đường Bạch Đằng, Q. Hải Châu, TP. Đà Nẵng (08:30 – 18:00).";
        }

        if (containsAny(norm, "cuu ho", "khan cap", "dia chi", "o dau", "gio mo cua", "hotline", "lien he")) {
            return "Thông tin liên hệ PetUp Đà Nẵng:\n• Hotline cứu hộ 24/7: 0905 123 456\n• Địa chỉ: Đường Bạch Đằng, Q. Hải Châu, TP. Đà Nẵng\n• Giờ đón thăm: 08:30 – 18:00 hằng ngày.";
        }

        return String.format(
                "Hiện kết nối Gemini AI đang tạm gián đoạn nên mình đang trả lời bằng dữ liệu cơ bản từ CSDL PetUp (%d bé đang chờ nhận nuôi, %d bé đã có mái ấm, %d sản phẩm tại cửa hàng).\n"
                        + "Bạn có thể hỏi về các bé đang chờ nhận nuôi, sản phẩm PetUp Shop, quy trình nhận nuôi hoặc chuyển sang tab \"Chat trực tiếp\" để gặp nhân viên nhé!",
                adoptablePets.size(), adoptedCount, activeProducts.size());
    }

    // =========================================================================
    // HELPERS
    // =========================================================================

    private List<String> buildSuggestions(String lastMessage) {
        String norm = normalizeVietnamese(lastMessage);
        if (containsAny(norm, "nhan nuoi", "cho", "meo")) {
            return List.of("Thống kê thú cưng hiện tại", "Tìm sản phẩm thức ăn dưới 200k",
                    "Cách chăm sóc mèo con mới nhận nuôi");
        }
        if (containsAny(norm, "san pham", "thuc an", "shop", "mua")) {
            return List.of("Có bé mèo nào đang tìm chủ?", "Các danh mục sản phẩm hiện có", "Kiểm tra đơn hàng của tôi");
        }
        return List.of("Có bé chó/mèo nào đang chờ nhận nuôi?", "Gợi ý sản phẩm tại PetUp Shop",
                "Thống kê cứu hộ & quyên góp", "Mèo con 2 tháng tuổi nên ăn gì?");
    }

    private String translatePetStatus(TrangThaiThuCung status) {
        if (status == null)
            return "Chưa rõ";
        return switch (status) {
            case CHO_KHAM -> "Chờ khám sức khỏe";
            case CHO_KHAM_LAI -> "Chờ khám lại";
            case DANG_DIEU_TRI -> "Đang điều trị y tế";
            case DANG_CHO_DANG_BAI -> "Đang chờ đăng bài nhận nuôi";
            case DANG_CHO_NHAN_NUOI -> "Đang chờ nhận nuôi";
            case DA_DUOC_NHAN_NUOI -> "Đã được nhận nuôi";
            case TAM_NGUNG_NHAN_NUOI -> "Tạm ngưng nhận nuôi";
            case DA_MAT -> "Đã mất";
        };
    }

    private String getStringArg(JsonNode args, String field) {
        if (args == null || !args.has(field) || args.get(field).isNull())
            return "";
        return args.get(field).asText("").trim();
    }

    private Double getDoubleArg(JsonNode args, String field) {
        if (args == null || !args.has(field) || args.get(field).isNull())
            return null;
        JsonNode node = args.get(field);
        if (node.isNumber())
            return node.asDouble();
        try {
            String text = node.asText("").trim();
            return text.isEmpty() ? null : Double.parseDouble(text);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private int getIntArg(JsonNode args, String field, int defaultVal) {
        Double d = getDoubleArg(args, field);
        return d != null ? d.intValue() : defaultVal;
    }

    private BigDecimal computeFinalPrice(SanPham sp) {
        BigDecimal base = sp.getGiaBan() != null ? sp.getGiaBan() : BigDecimal.ZERO;
        BigDecimal pct = sp.getPhanTramGiam() != null ? sp.getPhanTramGiam() : BigDecimal.ZERO;
        if (pct.compareTo(BigDecimal.ZERO) > 0) {
            return base.multiply(BigDecimal.valueOf(100).subtract(pct))
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
        }
        return base;
    }

    private String formatVnd(BigDecimal amount) {
        if (amount == null)
            return "0₫";
        NumberFormat nf = NumberFormat.getInstance(new Locale("vi", "VN"));
        return nf.format(amount.longValue()) + "₫";
    }

    private String truncate(String s, int maxLen) {
        if (s == null || s.isBlank())
            return "";
        String clean = s.trim().replaceAll("\\s+", " ");
        return clean.length() <= maxLen ? clean : clean.substring(0, maxLen) + "...";
    }

    private String nullSafe(String s, String fallback) {
        return (s != null && !s.isBlank()) ? s.trim() : fallback;
    }

    private boolean containsAny(String source, String... keywords) {
        for (String kw : keywords) {
            if (source.contains(kw))
                return true;
        }
        return false;
    }

    private Double normalizeVndArg(Double value) {
        if (value == null)
            return null;
        if (value > 0 && value < 1000) {
            return value * 1000.0;
        }
        return value;
    }

    private String stripGenericKeywords(String normalized, String... genericPhrases) {
        if (normalized == null || normalized.isBlank())
            return "";
        String cleaned = " " + normalized.replaceAll("[^a-z0-9\\s]", " ") + " ";
        for (String phrase : genericPhrases) {
            cleaned = cleaned.replace(" " + phrase + " ", " ");
        }
        cleaned = cleaned.trim().replaceAll("\\s+", " ");
        // Nếu chỉ còn 1 ký tự vô nghĩa thì coi như rỗng
        return cleaned.length() <= 1 ? "" : cleaned;
    }

    private String normalizeVietnamese(String input) {
        if (input == null)
            return "";
        String decomposed = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replace('đ', 'd')
                .replace('Đ', 'D');
        return decomposed.toLowerCase(Locale.ROOT).trim();
    }
}
