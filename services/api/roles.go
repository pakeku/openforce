package main

import (
	"context"
	"net/http"
	"strings"

	"github.com/jackc/pgx/v5"
)

type roleBody struct {
	Name  string `json:"name"`
	Label string `json:"label"`
}

type grantView struct {
	Object   string `json:"object"`
	CanRead  bool   `json:"can_read"`
	CanWrite bool   `json:"can_write"`
}

type roleView struct {
	Name    string      `json:"name"`
	Label   string      `json:"label"`
	Builtin bool        `json:"builtin"`
	Grants  []grantView `json:"grants"`
}

type memberRoleBody struct {
	Email string `json:"email"`
	Role  string `json:"role"`
}

func (s *server) listRoles(w http.ResponseWriter, r *http.Request) {
	a := actorFrom(r.Context())
	if err := canManageUsers(a); err != nil {
		writeErr(w, err)
		return
	}
	roles, err := s.loadRoles(r.Context(), a.OrgID)
	if err != nil {
		writeErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"roles": roles})
}

func (s *server) createRole(w http.ResponseWriter, r *http.Request) {
	a := actorFrom(r.Context())
	if err := ownerOnly(a); err != nil {
		writeErr(w, err)
		return
	}
	var body roleBody
	if err := readJSON(r, &body); err != nil {
		writeErr(w, err)
		return
	}
	name := strings.TrimSpace(body.Name)
	label := strings.TrimSpace(body.Label)
	if !namePattern.MatchString(name) {
		writeErr(w, apiErr(http.StatusBadRequest, "invalid name"))
		return
	}
	if label == "" {
		writeErr(w, apiErr(http.StatusBadRequest, "label is required"))
		return
	}
	if reservedRole(name) {
		writeErr(w, apiErr(http.StatusBadRequest, "that role cannot be granted"))
		return
	}
	_, err := s.pool.Exec(r.Context(), `
		insert into roles (organization_id, name, label) values ($1, $2, $3)
	`, a.OrgID, name, label)
	if isUnique(err) {
		writeErr(w, apiErr(http.StatusConflict, "role already exists"))
		return
	}
	if err != nil {
		writeErr(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, roleView{Name: name, Label: label, Grants: []grantView{}})
}

func (s *server) deleteRole(w http.ResponseWriter, r *http.Request) {
	a := actorFrom(r.Context())
	if err := ownerOnly(a); err != nil {
		writeErr(w, err)
		return
	}
	name := r.PathValue("name")
	if reservedRole(name) {
		writeErr(w, apiErr(http.StatusBadRequest, "that role cannot be removed"))
		return
	}
	var assigned int
	if err := s.pool.QueryRow(r.Context(), `
		select count(*) from memberships where organization_id = $1 and role = $2
	`, a.OrgID, name).Scan(&assigned); err != nil {
		writeErr(w, err)
		return
	}
	if assigned > 0 {
		writeErr(w, apiErr(http.StatusConflict, "role is assigned"))
		return
	}
	tx, err := s.pool.Begin(r.Context())
	if err != nil {
		writeErr(w, err)
		return
	}
	defer tx.Rollback(r.Context())
	tag, err := tx.Exec(r.Context(), `
		delete from roles where organization_id = $1 and name = $2
	`, a.OrgID, name)
	if err != nil {
		writeErr(w, err)
		return
	}
	if tag.RowsAffected() == 0 {
		writeErr(w, apiErr(http.StatusNotFound, "not found"))
		return
	}
	if _, err = tx.Exec(r.Context(), `
		delete from object_permissions where organization_id = $1 and role = $2
	`, a.OrgID, name); err != nil {
		writeErr(w, err)
		return
	}
	if err = s.committed(r.Context(), tx); err != nil {
		writeErr(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (s *server) patchMember(w http.ResponseWriter, r *http.Request) {
	a := actorFrom(r.Context())
	if err := canManageUsers(a); err != nil {
		writeErr(w, err)
		return
	}
	var body memberRoleBody
	if err := readJSON(r, &body); err != nil {
		writeErr(w, err)
		return
	}
	email := strings.ToLower(strings.TrimSpace(body.Email))
	if email == "" {
		writeErr(w, apiErr(http.StatusBadRequest, "email is required"))
		return
	}
	if err := s.grantable(r.Context(), a.OrgID, body.Role); err != nil {
		writeErr(w, err)
		return
	}
	var current string
	err := s.pool.QueryRow(r.Context(), `
		select m.role
		from memberships m
		join users u on u.id = m.user_id
		where m.organization_id = $1 and u.email = $2
	`, a.OrgID, email).Scan(&current)
	if err == pgx.ErrNoRows {
		writeErr(w, apiErr(http.StatusNotFound, "not found"))
		return
	}
	if err != nil {
		writeErr(w, err)
		return
	}
	if current == "owner" {
		writeErr(w, apiErr(http.StatusBadRequest, "the owner role cannot be changed"))
		return
	}
	if _, err = s.pool.Exec(r.Context(), `
		update memberships m
		set role = $3
		from users u
		where u.id = m.user_id and m.organization_id = $1 and u.email = $2
	`, a.OrgID, email, body.Role); err != nil {
		writeErr(w, err)
		return
	}
	var member memberView
	if err = s.pool.QueryRow(r.Context(), `
		select u.email, u.name, m.role
		from memberships m
		join users u on u.id = m.user_id
		where m.organization_id = $1 and u.email = $2
	`, a.OrgID, email).Scan(&member.Email, &member.Name, &member.Role); err != nil {
		writeErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, member)
}

func reservedRole(name string) bool {
	return name == "owner" || name == "admin" || name == "member" || name == "service"
}

func canManageUsers(a actor) error {
	if a.Role == "owner" || a.Role == "admin" {
		return nil
	}
	return apiErr(http.StatusForbidden, "forbidden")
}

func (s *server) grantable(ctx context.Context, orgID, role string) error {
	if role == "owner" || role == "service" || !namePattern.MatchString(role) {
		return apiErr(http.StatusBadRequest, "that role cannot be granted")
	}
	if role == "member" || role == "admin" {
		return nil
	}
	var exists bool
	err := s.pool.QueryRow(ctx, `
		select true from roles where organization_id = $1 and name = $2
	`, orgID, role).Scan(&exists)
	if err == pgx.ErrNoRows {
		return apiErr(http.StatusBadRequest, "unknown role")
	}
	return err
}

func (s *server) loadRoles(ctx context.Context, orgID string) ([]roleView, error) {
	grants := map[string][]grantView{}
	rows, err := s.pool.Query(ctx, `
		select p.role, o.name, p.can_read, p.can_write
		from object_permissions p
		join object_definitions o on o.id = p.object_id
		where p.organization_id = $1
		order by o.name
	`, orgID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var role, object string
		var grant grantView
		if err := rows.Scan(&role, &object, &grant.CanRead, &grant.CanWrite); err != nil {
			return nil, err
		}
		grant.Object = object
		grants[role] = append(grants[role], grant)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	roles := []roleView{
		{Name: "owner", Label: "Owner", Builtin: true, Grants: []grantView{}},
		{Name: "admin", Label: "Admin", Builtin: true, Grants: grantsOrEmpty(grants["admin"])},
		{Name: "member", Label: "Member", Builtin: true, Grants: grantsOrEmpty(grants["member"])},
	}
	custom, err := s.pool.Query(ctx, `
		select name, label from roles where organization_id = $1 order by label, name
	`, orgID)
	if err != nil {
		return nil, err
	}
	defer custom.Close()
	for custom.Next() {
		var role roleView
		if err := custom.Scan(&role.Name, &role.Label); err != nil {
			return nil, err
		}
		role.Grants = grantsOrEmpty(grants[role.Name])
		roles = append(roles, role)
	}
	if err := custom.Err(); err != nil {
		return nil, err
	}
	return roles, nil
}

func grantsOrEmpty(grants []grantView) []grantView {
	if grants == nil {
		return []grantView{}
	}
	return grants
}
