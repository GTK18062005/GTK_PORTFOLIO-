package com.tharun.chatbot.model;

import com.tharun.chatbot.rag.RetrievedChunk;

import java.util.List;

public record ChatResponse(
        String reply,
        String source,
        String ragMode,
        boolean unanswered,
        List<RetrievedChunk> retrievedChunks,
        List<String> suggestions,
        String timestamp,
        String sessionId
) {}
