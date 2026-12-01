# Build board

A small Next.js board for Openforce user stories. The same stories can be read as a waterfall, in phase order, or as a kanban of Now, Next, Later, and Shipped.

The stories live in `lib/stories.js`. The product UI stays in `apps/web`. This folder is the planning surface, not the CRM metadata tree. When the CRM is checked in, it belongs in `examples/crm`.

```text
npm install
npm test
npm run dev
```

Open http://localhost:3000.
