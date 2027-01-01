package com.kta.erp.service.transport;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class TransportBillExtractionService {

    private final ObjectMapper objectMapper;

    @Value("${GEMINI_API_KEY:}")
    private String geminiApiKey;

    private static final String GEMINI_ENDPOINT =
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=";

    public Map<String, Object> extractBillDetails(byte[] fileBytes, String mimeType) {
        if (geminiApiKey == null || geminiApiKey.isBlank()) {
            return null;
        }

        try {
            String base64Data = Base64.getEncoder().encodeToString(fileBytes);
            String prompt = """
                    Extract the transport bill / bilty / LR / consignment note details from this document (which may be rotated or handwritten).
                    Return ONLY valid JSON with these exact keys (use "" for unknown strings and 0 for unknown numbers):
                    {
                      "billNumber": "CN / GR / LR / Bilty / Bill number (NOT GSTIN or phone number)",
                      "billDate": "YYYY-MM-DD",
                      "transporterName": "Transport / Logistics company name",
                      "vehicleNumber": "Vehicle registration number if present",
                      "freightCharges": 0,
                      "loadingCharges": 0,
                      "unloadingCharges": 0,
                      "otherCharges": 0,
                      "gstAmount": 0,
                      "items": [
                        { "itemName": "Item description", "quantity": 1, "unit": "Pcs", "rate": 0, "amount": 0 }
                      ]
                    }
                    """;

            Map<String, Object> inlineData = Map.of(
                    "mime_type", mimeType,
                    "data", base64Data
            );
            Map<String, Object> content = Map.of(
                    "parts", List.of(
                            Map.of("text", prompt),
                            Map.of("inline_data", inlineData)
                    )
            );
            Map<String, Object> body = Map.of(
                    "contents", List.of(content),
                    "generationConfig", Map.of(
                            "responseMimeType", "application/json",
                            "temperature", 0.1
                    )
            );

            String requestJson = objectMapper.writeValueAsString(body);
            HttpClient client = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(15))
                    .build();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(GEMINI_ENDPOINT + geminiApiKey.trim()))
                    .timeout(Duration.ofSeconds(45))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.warn("Gemini extraction returned status {}: {}", response.statusCode(), response.body());
                return null;
            }

            JsonNode root = objectMapper.readTree(response.body());
            String rawText = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
            if (rawText.isBlank()) {
                return null;
            }

            String cleaned = rawText.replaceAll("^```json\\s*", "").replaceAll("```$", "").trim();
            @SuppressWarnings("unchecked")
            Map<String, Object> parsed = objectMapper.readValue(cleaned, Map.class);
            return parsed;
        } catch (Exception ex) {
            log.warn("Transport bill AI extraction failed, falling back to client OCR: {}", ex.getMessage());
            return null;
        }
    }
}
