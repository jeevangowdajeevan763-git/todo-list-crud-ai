# Todo List CRUD

A beginner-friendly full-stack **Todo List CRUD** web application built with **HTML**, **CSS**, **JavaScript**, and **Supabase**, ready to deploy on **Vercel**.

## Features

- **CREATE**: Add new tasks and save them directly to Supabase.
- **READ**: Fetch all saved tasks from Supabase and display them in a responsive table.
- **UPDATE**: Edit task descriptions and toggle status between `Pending` and `Completed`.
- **DELETE**: Remove tasks from Supabase with a confirmation prompt.

## Project Structure

```text
todo-crud/
│
├── index.html
├── style.css
├── script.js
└── README.md
```

## Supabase Table SQL

```sql
create table public.todos (
  id bigint generated always as identity primary key,
  task text not null,
  status text not null default 'Pending',
  created_at timestamp with time zone not null default now()
);
```

## Row Level Security (RLS) SQL

```sql
alter table public.todos enable row level security;

create policy "Allow public read access"
on public.todos for select to anon using (true);

create policy "Allow public insert access"
on public.todos for insert to anon with check (true);

create policy "Allow public update access"
on public.todos for update to anon using (true) with check (true);

create policy "Allow public delete access"
on public.todos for delete to anon using (true);
```

## Configuration

Open `script.js` and replace:

```javascript
const SUPABASE_URL = "YOUR_SUPABASE_URL";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
```

with your Project URL and `anon` public key from **Supabase Dashboard → Project Settings → API**.

## Deployment on Vercel

1. Push the contents of `todo-crud/` to a GitHub repository.
2. Import the repository in [Vercel](https://vercel.com).
3. Leave Framework Preset as **Other** and click **Deploy**.
