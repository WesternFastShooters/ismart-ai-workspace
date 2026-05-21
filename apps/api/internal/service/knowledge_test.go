package service

import (
	"context"
	"testing"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

type stubKnowledgeRepository struct {
	docs []domain.KnowledgeDocEntity
}

func (s *stubKnowledgeRepository) ListKnowledgeDocs(context.Context) ([]domain.KnowledgeDocEntity, error) {
	return s.docs, nil
}

func TestSearchKnowledgeBuildsSummaryAndRetrievalHit(t *testing.T) {
	repo := &stubKnowledgeRepository{
		docs: []domain.KnowledgeDocEntity{
			{
				ID:       "doc_1",
				Title:    "PMO 转岗成长路径",
				Category: "career",
				Content:  "实习生转 PMO 先从会议纪要、周报、风险清单做起。",
				Tags:     []string{"实习生", "PMO"},
				Source:   "ismart 知识库",
			},
		},
	}

	svc := NewKnowledgeService(repo)
	result, err := svc.SearchKnowledge(context.Background(), "我是一个实习生要转为 PMO 我要做什么", "conversation_default")
	if err != nil {
		t.Fatalf("SearchKnowledge returned error: %v", err)
	}

	if result.Summary == "" {
		t.Fatal("expected non-empty summary")
	}
	if len(result.Citations) != 1 {
		t.Fatalf("expected 1 citation, got %d", len(result.Citations))
	}
	if result.RetrievalHit == nil || len(result.RetrievalHit.MatchedDocumentIDs) != 1 {
		t.Fatalf("expected retrieval hit with one doc, got %+v", result.RetrievalHit)
	}
}
