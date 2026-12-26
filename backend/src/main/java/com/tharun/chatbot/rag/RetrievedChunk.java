package com.tharun.chatbot.rag;

import java.util.Map;

public record RetrievedChunk(
        String id,
        String category,
        String title,
        double score,
        String matchType,
        Map<String, String> metadata,
        String content
) {}

