"use client"
import { Card, Icon, PageHeader } from "@/components/ui"

export default function Integrations() {
  return <>
    <PageHeader title="Integrations" sub="Connections between this workspace and other systems" />
    <Card o>
      <div className="empty">
        <Icon n="hub" />
        <p>No integrations yet.</p>
        <p className="sub">Inbound and outbound connections will be set up here.</p>
      </div>
    </Card>
  </>
}
