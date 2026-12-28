# nolia_health_investigation


# Run locally

```bash
cd app
npm run install
npm run dev
```

# [Gh-pages](https://dev.to/rohantgeorge/deploy-your-project-to-github-pages-using-gh-pages-1dlh)


1. Manual deploy from cmd
```bash
npm run build
npm run deploy
```

1. Correct assets paths in index.html file by adding https://randomscience.github.io/nolia_health_investigation/. 

2. Finally  `vite.config.ts` needs additional base link

``` ts
// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    pageFetchPlugin(),
  ],
  base: '/nolia_health_investigation/',
})

```
