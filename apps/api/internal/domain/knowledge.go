package domain

type KnowledgeDocEntity struct {
	ID       string   `json:"id"`
	Title    string   `json:"title"`
	Category string   `json:"category"`
	Content  string   `json:"content"`
	Tags     []string `json:"tags"`
	Source   string   `json:"source"`
}

type Citation struct {
	ID      string `json:"id"`
	Title   string `json:"title"`
	Snippet string `json:"snippet"`
	Source  string `json:"source"`
}

type RetrievalHit struct {
	ID                 string   `json:"id"`
	ConversationID     string   `json:"conversationId"`
	Query              string   `json:"query"`
	MatchedDocumentIDs []string `json:"matchedDocumentIds"`
	CreatedAt          string   `json:"createdAt"`
}

type KnowledgeSearchResponse struct {
	Summary      string        `json:"summary"`
	Citations    []Citation    `json:"citations"`
	RetrievalHit *RetrievalHit `json:"retrievalHit,omitempty"`
}
