package service

import (
	"context"
	"strings"
	"time"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/repository"
)

type KnowledgeService struct {
	repo repository.KnowledgeRepository
	now  func() time.Time
}

func NewKnowledgeService(repo repository.KnowledgeRepository) *KnowledgeService {
	return &KnowledgeService{
		repo: repo,
		now:  time.Now,
	}
}

func (s *KnowledgeService) SearchKnowledge(ctx context.Context, query, conversationID string) (domain.KnowledgeSearchResponse, error) {
	docs, err := s.repo.ListKnowledgeDocs(ctx)
	if err != nil {
		return domain.KnowledgeSearchResponse{}, err
	}

	type scoredDoc struct {
		doc   domain.KnowledgeDocEntity
		score int
	}

	scored := make([]scoredDoc, 0)
	for _, doc := range docs {
		score := 0
		for _, tag := range doc.Tags {
			if strings.Contains(query, tag) {
				score += 2
			}
		}
		if strings.Contains(query, "实习生") && doc.Category == "career" {
			score += 3
		}
		if strings.Contains(query, "领导") && doc.Category == "leadership" {
			score += 3
		}
		if strings.Contains(query, "钱包科技") && doc.Category == "project" {
			score += 2
		}
		if score > 0 {
			scored = append(scored, scoredDoc{doc: doc, score: score})
		}
	}

	for i := 0; i < len(scored); i++ {
		for j := i + 1; j < len(scored); j++ {
			if scored[j].score > scored[i].score {
				scored[i], scored[j] = scored[j], scored[i]
			}
		}
	}

	if len(scored) > 3 {
		scored = scored[:3]
	}

	matched := make([]domain.KnowledgeDocEntity, 0, len(scored))
	for _, item := range scored {
		matched = append(matched, item.doc)
	}

	response := domain.KnowledgeSearchResponse{
		Summary:   summarizeKnowledge(query, matched),
		Citations: make([]domain.Citation, 0, len(matched)),
	}
	for _, doc := range matched {
		snippet := doc.Content
		if len([]rune(snippet)) > 72 {
			snippet = string([]rune(snippet)[:72])
		}
		response.Citations = append(response.Citations, domain.Citation{
			ID:      doc.ID,
			Title:   doc.Title,
			Snippet: snippet,
			Source:  doc.Source,
		})
	}

	if len(matched) > 0 {
		ids := make([]string, 0, len(matched))
		for _, doc := range matched {
			ids = append(ids, doc.ID)
		}
		response.RetrievalHit = &domain.RetrievalHit{
			ID:                 "retrieval_" + conversationID + "_" + strconvI(len(matched)),
			ConversationID:     conversationID,
			Query:              query,
			MatchedDocumentIDs: ids,
			CreatedAt:          s.now().Format(time.RFC3339),
		}
	}

	return response, nil
}

func summarizeKnowledge(input string, docs []domain.KnowledgeDocEntity) string {
	if strings.Contains(input, "实习生") {
		return "先从会议纪要、风险清单、周报和 action item 跟进做起，再逐步接手里程碑推进与跨团队协同。"
	}
	if strings.Contains(input, "领导") && strings.Contains(input, "看法") {
		return "从现有知识条目看，领导更关心交付节奏、跨团队依赖暴露是否及时、风险是否有 owner，以及项目对业务目标的直接影响。"
	}
	if len(docs) == 0 {
		return "当前知识库未检索到足够信息。"
	}
	return docs[0].Content
}

func strconvI(value int) string {
	if value == 0 {
		return "0"
	}
	sign := ""
	if value < 0 {
		sign = "-"
		value = -value
	}
	buf := [20]byte{}
	i := len(buf)
	for value > 0 {
		i--
		buf[i] = byte('0' + value%10)
		value /= 10
	}
	return sign + string(buf[i:])
}
