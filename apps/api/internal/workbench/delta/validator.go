package delta

import (
	"fmt"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench/catalog"
)

func Validate(delta domain.MutationDelta) error {
	if delta.Entity != catalog.RequirementEntity {
		return fmt.Errorf("unsupported delta %s for entity %s", delta.DeltaType, delta.Entity)
	}
	if delta.Context.Topic != catalog.RequirementTopic {
		return fmt.Errorf("unsupported delta topic %s", delta.Context.Topic)
	}
	switch delta.DeltaType {
	case catalog.UpdateFieldsDelta:
		if delta.Context.RendererType != catalog.DataGridRenderer || delta.Context.DataShape != catalog.RequirementDataShape {
			return fmt.Errorf("unsupported delta renderer/dataShape")
		}
	case catalog.MoveScheduleDelta:
		if delta.Context.RendererType != catalog.GanttRenderer || delta.Context.DataShape != catalog.RequirementScheduleData {
			return fmt.Errorf("unsupported delta renderer/dataShape")
		}
	case catalog.TransitionStatusDelta:
		if delta.Context.RendererType != catalog.KanbanRenderer || delta.Context.DataShape != catalog.RequirementBoardData {
			return fmt.Errorf("unsupported delta renderer/dataShape")
		}
	default:
		return fmt.Errorf("unsupported delta %s for entity %s", delta.DeltaType, delta.Entity)
	}
	if len(delta.Target.IDs) == 0 {
		return fmt.Errorf("delta target ids are required")
	}
	if delta.Concurrency == nil || len(delta.Concurrency.TargetVersions) == 0 {
		return fmt.Errorf("delta targetVersions are required")
	}
	if delta.Concurrency.Policy != "reject_on_conflict" {
		return fmt.Errorf("unsupported concurrency policy %s", delta.Concurrency.Policy)
	}
	if len(delta.Changes) == 0 {
		return fmt.Errorf("delta changes are required")
	}
	return nil
}
