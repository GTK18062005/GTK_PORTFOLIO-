package com.tharun.chatbot.rag;

import java.util.Map;

public record KnowledgeChunk(
        String id,
        String category,
        String title,
        Map<String, String> metadata,
        String content,
        double[] embedding
) {
    public KnowledgeChunk withEmbedding(double[] nextEmbedding) {
        return new KnowledgeChunk(id, category, title, metadata, content, nextEmbedding);
    }
}

