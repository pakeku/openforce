"use client"

import { useMemo, useState } from "react"
import { phases, statuses, stories, phaseById, statusById } from "../lib/stories"

export default function Board() {
  const [mode, setMode] = useState("waterfall")
  const [phase, setPhase] = useState("all")
  const [query, setQuery] = useState("")
  const [selectedId, setSelectedId] = useState("OF-11")

  const visible = useMemo(() => {
    const text = query.trim().toLowerCase()
    return stories.filter((story) => {
      if (phase !== "all" && String(story.phase) !== phase) return false
      if (!text) return true
      return [story.id, story.title, story.want, story.req].join(" ").toLowerCase().includes(text)
    })
  }, [phase, query])

  const selected = stories.find((story) => story.id === selectedId && visible.includes(story))

  function choose(id) {
    setSelectedId((current) => (current === id ? "" : id))
  }

  return (
    <div className="app">
      <header className="top">
        <div>
          <p className="eyebrow">Openforce</p>
          <h1>Build board</h1>
          <p className="lede">
            User stories for a programmable CRM. Waterfall follows the six phases.
            Kanban groups the same stories by what to build next.
          </p>
        </div>
        <div className="switch" role="group" aria-label="Board">
          <button type="button" aria-pressed={mode === "waterfall"} onClick={() => setMode("waterfall")}>
            Waterfall
          </button>
          <button type="button" aria-pressed={mode === "kanban"} onClick={() => setMode("kanban")}>
            Kanban
          </button>
        </div>
      </header>

      <div className="toolbar">
        <button type="button" className="chip" aria-pressed={phase === "all"} onClick={() => setPhase("all")}>
          All phases
        </button>
        {phases.map((item) => (
          <button
            key={item.id}
            type="button"
            className="chip"
            aria-pressed={phase === String(item.id)}
            onClick={() => setPhase(String(item.id))}
          >
            {item.id}. {item.name}
          </button>
        ))}
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search stories"
          aria-label="Search stories"
        />
      </div>

      <div className={selected ? "layout with-detail" : "layout"}>
        {mode === "waterfall" ? (
          <Waterfall stories={visible} selectedId={selectedId} onSelect={choose} />
        ) : (
          <Kanban stories={visible} selectedId={selectedId} onSelect={choose} />
        )}
        {selected ? <Detail story={selected} onClose={() => setSelectedId("")} /> : null}
      </div>
    </div>
  )
}

function Waterfall({ stories: items, selectedId, onSelect }) {
  return (
    <div>
      {phases.map((item, index) => {
        const group = items.filter((story) => story.phase === item.id)
        if (group.length === 0) return null
        return (
          <section className="stage" key={item.id}>
            <div className="rail" aria-hidden="true">
              <span className="num">{item.id}</span>
              {index < phases.length - 1 ? <span className="stem" /> : null}
            </div>
            <div className="stage-body">
              <div className="stage-head">
                <div>
                  <h2>{item.name}</h2>
                  <p>{item.goal}</p>
                </div>
                <span className="count">{group.length}</span>
              </div>
              <div className="cards">
                {group.map((story) => (
                  <Card key={story.id} story={story} selected={story.id === selectedId} onSelect={onSelect} show="status" />
                ))}
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}

function Kanban({ stories: items, selectedId, onSelect }) {
  return (
    <div className="kanban">
      {statuses.map((status) => {
        const group = items.filter((story) => story.status === status.id)
        return (
          <section className="column" key={status.id} aria-label={status.label}>
            <header>
              <h2>{status.label}</h2>
              <span>{group.length}</span>
            </header>
            <div className="column-cards">
              {group.length === 0 ? <p className="empty">Nothing here.</p> : null}
              {group.map((story) => (
                <Card key={story.id} story={story} selected={story.id === selectedId} onSelect={onSelect} show="phase" />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function Card({ story, selected, onSelect, show }) {
  const status = statusById(story.status)
  const phase = phaseById(story.phase)
  return (
    <button type="button" className={selected ? "card selected" : "card"} onClick={() => onSelect(story.id)}>
      <div className="card-top">
        <span className="id">{story.id}</span>
        {show === "status" ? (
          <span className={`pill ${story.status}`}>{status.label}</span>
        ) : (
          <span className="pill">{phase.id}. {phase.name}</span>
        )}
      </div>
      <h3>{story.title}</h3>
      <p>As {story.as}, I want {story.want}.</p>
    </button>
  )
}

function Detail({ story, onClose }) {
  const status = statusById(story.status)
  const phase = phaseById(story.phase)
  return (
    <aside className="detail">
      <div className="detail-top">
        <span className="id">{story.id} · {story.req}</span>
        <button type="button" className="close" onClick={onClose}>Close</button>
      </div>
      <h2>{story.title}</h2>
      <p className="want">
        As {story.as}, I want {story.want}, so that {story.so}.
      </p>
      <span className={`pill ${story.status}`}>{status.label}</span>
      <span className="pill">{phase.id}. {phase.name}</span>
      <h3>Acceptance</h3>
      <ul>
        {story.acceptance.map((item) => <li key={item}>{item}</li>)}
      </ul>
      {story.note ? <p className="note">{story.note}</p> : null}
    </aside>
  )
}
