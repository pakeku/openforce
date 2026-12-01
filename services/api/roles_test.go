package main

import (
	"context"
	"net/http"
	"testing"
)

func TestCustomRole(t *testing.T) {
	owner := newOwner(t, "Roles", "roles-owner@example.com")
	postObject(t, owner, companyObject())
	acme := postRecord(t, owner, "company", map[string]any{"name": "Acme", "employees": 10, "industry": "SaaS"})
	ctx := context.Background()
	member, err := (&server{pool: testPool}).addMember(ctx, orgOf(t, owner), "Mia", "roles-mia@example.com")
	if err != nil {
		t.Fatal(err)
	}

	rec := apiDo(t, http.MethodPost, "/api/roles", member, map[string]any{"name": "seller", "label": "Seller"})
	requireStatus(t, rec, http.StatusForbidden)

	rec = apiDo(t, http.MethodPut, "/api/meta/objects/company/permissions", owner, map[string]any{
		"role": "seller", "can_read": true, "can_write": false,
	})
	requireStatus(t, rec, http.StatusBadRequest)
	if errorOf(t, rec) != "unknown role" {
		t.Fatalf("body %s", rec.Body.String())
	}

	rec = apiDo(t, http.MethodPost, "/api/roles", owner, map[string]any{"name": "Seller", "label": "Seller"})
	requireStatus(t, rec, http.StatusBadRequest)
	rec = apiDo(t, http.MethodPost, "/api/roles", owner, map[string]any{"name": "member", "label": "Member"})
	requireStatus(t, rec, http.StatusBadRequest)
	if errorOf(t, rec) != "that role cannot be granted" {
		t.Fatalf("body %s", rec.Body.String())
	}
	rec = apiDo(t, http.MethodPost, "/api/roles", owner, map[string]any{"name": "seller", "label": "Seller"})
	requireStatus(t, rec, http.StatusCreated)
	rec = apiDo(t, http.MethodPost, "/api/roles", owner, map[string]any{"name": "seller", "label": "Seller"})
	requireStatus(t, rec, http.StatusConflict)

	rec = apiDo(t, http.MethodGet, "/api/objects/company", member, nil)
	requireStatus(t, rec, http.StatusForbidden)

	rec = apiDo(t, http.MethodPatch, "/api/members", owner, map[string]any{"email": "roles-mia@example.com", "role": "seller"})
	requireStatus(t, rec, http.StatusOK)
	rec = apiDo(t, http.MethodGet, "/api/objects/company", member, nil)
	requireStatus(t, rec, http.StatusForbidden)

	rec = apiDo(t, http.MethodPut, "/api/meta/objects/company/permissions", owner, map[string]any{
		"role": "seller", "can_read": true, "can_write": false,
	})
	requireStatus(t, rec, http.StatusOK)
	listed := listRecords(t, member, "company", "")
	if len(listed) != 1 || listed[0].ID != acme.ID {
		t.Fatalf("seller read %#v", listed)
	}
	rec = apiDo(t, http.MethodPost, "/api/objects/company", member, map[string]any{
		"name": "Other", "employees": 1, "industry": "SaaS",
	})
	requireStatus(t, rec, http.StatusForbidden)

	rec = apiDo(t, http.MethodPut, "/api/meta/objects/company/permissions", owner, map[string]any{
		"role": "seller", "can_read": true, "can_write": true,
	})
	requireStatus(t, rec, http.StatusOK)
	created := postRecord(t, member, "company", map[string]any{
		"name": "Other", "employees": 1, "industry": "SaaS",
	})
	if created.Data["name"] != "Other" {
		t.Fatalf("seller create %#v", created)
	}

	rec = apiDo(t, http.MethodPatch, "/api/members", owner, map[string]any{"email": "roles-owner@example.com", "role": "member"})
	requireStatus(t, rec, http.StatusBadRequest)
	if errorOf(t, rec) != "the owner role cannot be changed" {
		t.Fatalf("body %s", rec.Body.String())
	}

	rec = apiDo(t, http.MethodDelete, "/api/roles/seller", owner, nil)
	requireStatus(t, rec, http.StatusConflict)
	rec = apiDo(t, http.MethodPatch, "/api/members", owner, map[string]any{"email": "roles-mia@example.com", "role": "member"})
	requireStatus(t, rec, http.StatusOK)
	rec = apiDo(t, http.MethodDelete, "/api/roles/seller", owner, nil)
	requireStatus(t, rec, http.StatusNoContent)
	rec = apiDo(t, http.MethodPut, "/api/meta/objects/company/permissions", owner, map[string]any{
		"role": "seller", "can_read": true, "can_write": true,
	})
	requireStatus(t, rec, http.StatusBadRequest)
	if errorOf(t, rec) != "unknown role" {
		t.Fatalf("body %s", rec.Body.String())
	}
}

func TestAdminCanAddUsers(t *testing.T) {
	owner := newOwner(t, "Admins", "admin-owner@example.com")
	ctx := context.Background()
	member, err := (&server{pool: testPool}).addMember(ctx, orgOf(t, owner), "Mia", "admin-mia@example.com")
	if err != nil {
		t.Fatal(err)
	}
	rec := apiDo(t, http.MethodGet, "/api/roles", owner, nil)
	requireStatus(t, rec, http.StatusOK)
	var listed struct {
		Roles []roleView `json:"roles"`
	}
	mustJSON(t, rec, &listed)
	if len(listed.Roles) < 3 || listed.Roles[0].Name != "owner" || listed.Roles[1].Name != "admin" || listed.Roles[2].Name != "member" {
		t.Fatalf("roles %#v", listed.Roles)
	}
	rec = apiDo(t, http.MethodPost, "/api/roles", owner, map[string]any{"name": "admin", "label": "Admin"})
	requireStatus(t, rec, http.StatusBadRequest)
	rec = apiDo(t, http.MethodPost, "/api/members", member, map[string]any{
		"name": "Sam", "email": "admin-sam@example.com", "password": "12345678",
	})
	requireStatus(t, rec, http.StatusForbidden)
	rec = apiDo(t, http.MethodPatch, "/api/members", owner, map[string]any{"email": "admin-mia@example.com", "role": "admin"})
	requireStatus(t, rec, http.StatusOK)
	rec = apiDo(t, http.MethodPost, "/api/members", member, map[string]any{
		"name": "Sam", "email": "admin-sam@example.com", "password": "12345678",
	})
	requireStatus(t, rec, http.StatusCreated)
	rec = apiDo(t, http.MethodPost, "/api/roles", member, map[string]any{"name": "seller", "label": "Seller"})
	requireStatus(t, rec, http.StatusForbidden)
}
