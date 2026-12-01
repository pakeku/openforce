package main

import (
	"net/http"
	"sort"
	"strings"
	"testing"
)

func TestStandardObjectsComeWithTheOrganization(t *testing.T) {
	token := newOwner(t, "Standard", "standard-owner@example.com")
	if listObjectNames(t, token) != withStandard() {
		t.Fatalf("objects %s", listObjectNames(t, token))
	}

	rec := apiDo(t, http.MethodGet, "/api/meta/objects/accounts", token, nil)
	requireStatus(t, rec, http.StatusOK)
	var account objectView
	mustJSON(t, rec, &account)
	name := findField(t, account.Fields, "name")
	if name.Type != "text" || !name.Required || name.Position != 0 {
		t.Fatalf("name %#v", name)
	}
	industry := findField(t, account.Fields, "industry")
	if industry.Type != "enum" || strings.Join(industry.Options, ",") != "Technology,Retail,Pharma,Finance" {
		t.Fatalf("industry %#v", industry)
	}
	if findField(t, account.Fields, "revenue").Type != "currency" || findField(t, account.Fields, "owner").Type != "text" {
		t.Fatalf("fields %#v", account.Fields)
	}

	rec = apiDo(t, http.MethodGet, "/api/meta/objects/contacts", token, nil)
	requireStatus(t, rec, http.StatusOK)
	var contact objectView
	mustJSON(t, rec, &contact)
	lookup := findField(t, contact.Fields, "account")
	if lookup.Type != "relation" || lookup.To != "accounts" {
		t.Fatalf("account lookup %#v", lookup)
	}

	rec = apiDo(t, http.MethodGet, "/api/meta/objects/opportunities", token, nil)
	requireStatus(t, rec, http.StatusOK)
	var opportunity objectView
	mustJSON(t, rec, &opportunity)
	stage := findField(t, opportunity.Fields, "stage")
	if stage.Type != "enum" || strings.Join(stage.Options, ",") != "Prospecting,Qualification,Proposal,Negotiation,Closed Won" {
		t.Fatalf("stage %#v", stage)
	}
	if findField(t, opportunity.Fields, "account").To != "accounts" {
		t.Fatalf("opportunity account %#v", findField(t, opportunity.Fields, "account"))
	}

	created := postRecord(t, token, "accounts", map[string]any{
		"name": "Acme", "industry": "Technology", "status": "Customer", "revenue": 1200000, "owner": "ada@example.com", "city": "Boston",
	})
	linked := postRecord(t, token, "contacts", map[string]any{
		"name": "Ada Lovelace", "account": created.ID, "title": "CTO", "email": "ada@example.com", "status": "Active",
	})
	if linked.Data["account"] != created.ID {
		t.Fatalf("contact %#v", linked.Data)
	}

	other := newOwner(t, "Standard Other", "standard-other@example.com")
	rec = apiDo(t, http.MethodGet, "/api/objects/accounts/"+created.ID, other, nil)
	requireStatus(t, rec, http.StatusNotFound)
	if listObjectNames(t, other) != withStandard() {
		t.Fatalf("other org %s", listObjectNames(t, other))
	}

	rec = apiDo(t, http.MethodPost, "/api/meta/objects", token, map[string]any{
		"name": "accounts", "label": "Account",
		"fields": []map[string]any{{"name": "name", "type": "text", "required": true}},
	})
	requireStatus(t, rec, http.StatusConflict)

	createdEvents := eventsNamed(listEvents(t, token, "name=object.created"), "object.created")
	if len(createdEvents) != len(standardObjects()) {
		t.Fatalf("object.created %d", len(createdEvents))
	}
	for _, event := range createdEvents {
		if event.Source != sourceAdmin {
			t.Fatalf("source %s %+v", event.Source, event.Payload)
		}
	}
}

func hasObject(objects []objectView, id, name string) bool {
	for _, object := range objects {
		if object.Name == name && (id == "" || object.ID == id) {
			return true
		}
	}
	return false
}

func objectCreated(t *testing.T, events []eventView, name string) eventView {
	t.Helper()
	for _, event := range events {
		if event.Payload["name"] == name {
			return event
		}
	}
	t.Fatalf("missing object.created %s", name)
	return eventView{}
}

func withStandard(extra ...string) string {
	names := make([]string, 0, len(standardObjects())+len(extra))
	for _, object := range standardObjects() {
		names = append(names, object.Name)
	}
	names = append(names, extra...)
	sort.Strings(names)
	return strings.Join(names, ",")
}
