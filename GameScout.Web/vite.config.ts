import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/** Runs the functions in /api during `npm run dev`, the way Vercel does in production. */
function localApi(): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const name = /^\/api\/([a-z]+)(?:\?|$)/.exec(req.url ?? '')?.[1]
        if (!name) return next()
        try {
          const { GET } = await server.ssrLoadModule(`/api/${name}.js`)
          const response: Response = await GET(new Request(`http://localhost${req.url}`))
          res.writeHead(response.status, Object.fromEntries(response.headers))
          res.end(await response.text())
        } catch (error) {
          next(error)
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Makes .env.local available to the functions only. Vite never puts unprefixed names in the browser code.
  const env = loadEnv(mode, process.cwd(), 'ITAD_API_KEY')
  Object.assign(process.env, env)
  return { plugins: [react(), tailwindcss(), localApi()] }
})
