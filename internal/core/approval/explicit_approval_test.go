package approval

import (
	"context"
	"testing"
	"time"

	"nodebridge/internal/core/policy"
)

func TestRequireExplicitApprovalNotBypassedByFullPermissions(t *testing.T) {
	broker := NewBroker(0, 15, nil)
	broker.SetFullPermissions(true)

	ctx, cancel := context.WithTimeout(context.Background(), 200*time.Millisecond)
	defer cancel()

	dec, err := broker.RequestApproval(ctx, Request{
		Tool:                    "antigravity.create_conversation",
		RiskLevel:               policy.RiskL2,
		AllowBatchTTL:           false,
		RequireExplicitApproval: true,
		Summary:                 "test explicit approval",
	})
	if err == nil || dec.Approved {
		t.Fatalf("expected explicit-approval request to block even under fullPermissions, got dec=%+v err=%v", dec, err)
	}
}

func TestSetFullPermissionsPreservesPendingExplicitApproval(t *testing.T) {
	broker := NewBroker(0, 15, nil)
	broker.ConfigureRemote(1, 60, 60)

	// Enqueue one normal L1 request and one RequireExplicitApproval L2 request asynchronously
	out1, err := broker.ExecuteWithApproval(context.Background(), Request{
		IsRemote:      true,
		ClientID:      "c1",
		Tool:          "workspace.write",
		WorkspaceID:   "default",
		RiskLevel:     policy.RiskL1,
		AllowBatchTTL: true,
		Summary:       "normal write",
	}, func() (any, error) { return "ok", nil }, nil)
	if err != nil || !out1.Pending {
		t.Fatalf("expected pending normal request, got out=%+v err=%v", out1, err)
	}

	out2, err := broker.ExecuteWithApproval(context.Background(), Request{
		IsRemote:                true,
		ClientID:                "c1",
		Tool:                    "antigravity.create_conversation",
		RiskLevel:               policy.RiskL2,
		AllowBatchTTL:           false,
		RequireExplicitApproval: true,
		Summary:                 "explicit antigravity",
	}, func() (any, error) { return "ok", nil }, nil)
	if err != nil || !out2.Pending {
		t.Fatalf("expected pending explicit request, got out=%+v err=%v", out2, err)
	}

	autoApproved := broker.SetFullPermissions(true)
	if autoApproved != 1 {
		t.Fatalf("expected exactly 1 auto-approved request, got %d", autoApproved)
	}

	pending := broker.Pending()
	if len(pending) != 1 || pending[0].ID != out2.ApprovalID {
		t.Fatalf("expected explicit approval %s to remain pending, got %+v", out2.ApprovalID, pending)
	}
}
