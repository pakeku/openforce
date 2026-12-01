package main

import (
	"context"

	"github.com/jackc/pgx/v5"
)

// standardObjects are installed with every organization. They are records in
// that org, not a separate kernel table, so the normal object API can change them.
func standardObjects() []objectBody {
	return []objectBody{
		{
			Name:  "accounts",
			Label: "Account",
			Fields: []fieldBody{
				{Name: "name", Type: "text", Required: true},
				{Name: "industry", Type: "enum", Options: []string{"Technology", "Retail", "Pharma", "Finance"}},
				{Name: "status", Type: "enum", Options: []string{"Customer", "Prospect"}},
				{Name: "revenue", Type: "currency"},
				{Name: "owner", Type: "text"},
				{Name: "city", Type: "text"},
			},
		},
		{
			Name:  "contacts",
			Label: "Contact",
			Fields: []fieldBody{
				{Name: "name", Type: "text", Required: true},
				{Name: "account", Type: "relation", To: "accounts"},
				{Name: "title", Type: "text"},
				{Name: "email", Type: "text"},
				{Name: "status", Type: "enum", Options: []string{"Active", "Inactive"}},
			},
		},
		{
			Name:  "opportunities",
			Label: "Opportunity",
			Fields: []fieldBody{
				{Name: "name", Type: "text", Required: true},
				{Name: "account", Type: "relation", To: "accounts"},
				{Name: "stage", Type: "enum", Options: []string{"Prospecting", "Qualification", "Proposal", "Negotiation", "Closed Won"}},
				{Name: "amount", Type: "currency"},
				{Name: "close", Type: "date"},
				{Name: "owner", Type: "text"},
			},
		},
	}
}

func insertStandardObjects(ctx context.Context, tx pgx.Tx, a actor) error {
	for _, body := range standardObjects() {
		if err := insertObjectTx(ctx, tx, a, body, sourceAdmin); err != nil {
			return err
		}
	}
	return nil
}

// ensureStandardObjects adds any missing standard object to organizations that
// were created before those objects existed. An object the org already has,
// even with different fields, is left alone.
func (s *server) ensureStandardObjects(ctx context.Context) error {
	rows, err := s.pool.Query(ctx, `select id::text from organizations order by name`)
	if err != nil {
		return err
	}
	defer rows.Close()
	var orgs []string
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			return err
		}
		orgs = append(orgs, id)
	}
	if err := rows.Err(); err != nil {
		return err
	}
	for _, orgID := range orgs {
		var ownerID string
		err := s.pool.QueryRow(ctx, `
			select user_id::text from memberships
			where organization_id = $1::uuid and role = 'owner'
			order by user_id
			limit 1
		`, orgID).Scan(&ownerID)
		if err == pgx.ErrNoRows {
			continue
		}
		if err != nil {
			return err
		}
		a := actor{UserID: ownerID, OrgID: orgID, Role: "owner"}
		for _, body := range standardObjects() {
			var exists bool
			if err := s.pool.QueryRow(ctx, `
				select exists(
					select 1 from object_definitions
					where organization_id = $1 and name = $2
				)
			`, orgID, body.Name).Scan(&exists); err != nil {
				return err
			}
			if exists {
				continue
			}
			if _, err := s.insertObjectFrom(ctx, a, body, sourceAdmin); err != nil {
				return err
			}
		}
	}
	return nil
}
