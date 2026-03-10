# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Content Moderation

This project uses a Hugging Face model (`facebook/roberta-hate-speech-detox`) to moderate community posts via a Supabase Edge Function.

### Setup

1. **Supabase Edge Function**: The logic is located in `supabase/functions/moderate-content/index.ts`.
2. **Environment Secret**: You must set your Hugging Face API key in Supabase Secrets:
   ```bash
   supabase secrets set HUGGINGFACE_API_KEY=your_api_key_here
   ```
3. **Frontend Integration**: The `PostForm.jsx` component calls `src/services/moderation.js` before saving any post to the database.

If the model detects hate speech with a probability higher than 0.8, the post is blocked, and the user receives a warning message.
