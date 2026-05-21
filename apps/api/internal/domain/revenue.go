package domain

type RevenuePoint struct {
	Month   string `json:"month"`
	Revenue int    `json:"revenue"`
	Target  int    `json:"target"`
}

type RevenueSnapshotEntity struct {
	ID                string   `json:"id"`
	OrgName           string   `json:"orgName"`
	Month             string   `json:"month"`
	Revenue           int      `json:"revenue"`
	Target            int      `json:"target"`
	YoY               float64  `json:"yoy"`
	RelatedProjectIDs []string `json:"relatedProjectIds"`
}

type RevenueSummaryResponse struct {
	OrgName           string         `json:"orgName"`
	Points            []RevenuePoint `json:"points"`
	LatestRevenue     int            `json:"latestRevenue"`
	LatestTarget      int            `json:"latestTarget"`
	YoY               float64        `json:"yoy"`
	RelatedProjectIDs []string       `json:"relatedProjectIds"`
}

type RelatedProjectRow struct {
	ID          string `json:"id"`
	OwnerName   string `json:"ownerName"`
	ProjectName string `json:"projectName"`
	ProjectTime string `json:"projectTime"`
	Status      string `json:"status"`
}
