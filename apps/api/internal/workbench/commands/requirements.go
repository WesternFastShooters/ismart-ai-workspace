package commands

import (
	"fmt"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench/catalog"
)

func CompileRequirementUpdate(delta domain.MutationDelta, actorID string) (domain.RequirementUpdateFieldsInput, error) {
	if delta.Entity != catalog.RequirementEntity {
		return domain.RequirementUpdateFieldsInput{}, fmt.Errorf("unsupported delta %s for entity %s", delta.DeltaType, delta.Entity)
	}
	if len(delta.Target.IDs) != 1 {
		return domain.RequirementUpdateFieldsInput{}, fmt.Errorf("phase-1 update_fields expects a single requirement id")
	}
	if delta.Concurrency == nil {
		return domain.RequirementUpdateFieldsInput{}, fmt.Errorf("delta concurrency.targetVersions is required")
	}
	targetID := delta.Target.IDs[0]
	targetVersion, ok := delta.Concurrency.TargetVersions[targetID]
	if !ok {
		return domain.RequirementUpdateFieldsInput{}, fmt.Errorf("missing target version for %s", targetID)
	}

	input := domain.RequirementUpdateFieldsInput{
		ID:            targetID,
		TargetVersion: targetVersion,
		ActorID:       actorID,
	}

	for key, value := range delta.Changes {
		switch key {
		case "title":
			v, ok := value.(string)
			if !ok {
				return domain.RequirementUpdateFieldsInput{}, fmt.Errorf("title must be string")
			}
			input.Title = &v
		case "priority":
			v, ok := value.(string)
			if !ok {
				return domain.RequirementUpdateFieldsInput{}, fmt.Errorf("priority must be string")
			}
			input.Priority = &v
		case "status":
			v, ok := value.(string)
			if !ok {
				return domain.RequirementUpdateFieldsInput{}, fmt.Errorf("status must be string")
			}
			input.Status = &v
		case "plannedStartDate":
			v, ok := value.(string)
			if !ok {
				return domain.RequirementUpdateFieldsInput{}, fmt.Errorf("plannedStartDate must be string")
			}
			input.PlannedStartDate = &v
		case "plannedEndDate":
			v, ok := value.(string)
			if !ok {
				return domain.RequirementUpdateFieldsInput{}, fmt.Errorf("plannedEndDate must be string")
			}
			input.PlannedEndDate = &v
		case "progress":
			switch typed := value.(type) {
			case float64:
				v := int(typed)
				input.Progress = &v
			case int:
				v := typed
				input.Progress = &v
			default:
				return domain.RequirementUpdateFieldsInput{}, fmt.Errorf("progress must be number")
			}
		case "ownerId":
			v, ok := value.(string)
			if !ok {
				return domain.RequirementUpdateFieldsInput{}, fmt.Errorf("ownerId must be string")
			}
			input.OwnerID = &v
		default:
			return domain.RequirementUpdateFieldsInput{}, fmt.Errorf("field %s is not writable", key)
		}
	}

	return input, nil
}
