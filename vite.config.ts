import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
// import type { IncomingMessage } from 'http';

// 默认的 API 端点
const DEFAULT_TARGETS = {
  openai: 'https://api.openai.com',
  anthropic: 'https://api.anthropic.com',
  gemini: 'https://generativelanguage.googleapis.com',
} as const;

// // 验证目标 URL 是否安全
// function isUrlSafe(_urlString: string): boolean {
//   // try {
//   //   const url = new URL(urlString);
    
//   //   // 禁止内网地址
//   //   const hostname = url.hostname.toLowerCase();
//   //   if (
//   //     hostname === 'localhost' ||
//   //     hostname === '127.0.0.1' ||
//   //     hostname === '0.0.0.0' ||
//   //     hostname.startsWith('192.168.') ||
//   //     hostname.startsWith('10.') ||
//   //     hostname.startsWith('172.16.') ||
//   //     hostname.startsWith('172.17.') ||
//   //     hostname.startsWith('172.18.') ||
//   //     hostname.startsWith('172.19.') ||
//   //     hostname.startsWith('172.20.') ||
//   //     hostname.startsWith('172.21.') ||
//   //     hostname.startsWith('172.22.') ||
//   //     hostname.startsWith('172.23.') ||
//   //     hostname.startsWith('172.24.') ||
//   //     hostname.startsWith('172.25.') ||
//   //     hostname.startsWith('172.26.') ||
//   //     hostname.startsWith('172.27.') ||
//   //     hostname.startsWith('172.28.') ||
//   //     hostname.startsWith('172.29.') ||
//   //     hostname.startsWith('172.30.') ||
//   //     hostname.startsWith('172.31.') ||
//   //     hostname.startsWith('169.254.') ||
//   //     hostname === '[::1]' ||
//   //     hostname === '::1'
//   //   ) {
//   //     return false;
//   //   }

//   //   // 检查是否在白名单中
//   //   return ALLOWED_DOMAINS.some(domain => hostname === domain || hostname.endsWith('.' + domain));
//   // } catch {
//   //   return false;
//   // }
//   return true
// }

// 从请求头获取目标 URL
// function getTargetFromRequest(req: IncomingMessage): string | null {
//   const targetUrl = req.headers['x-target-url'];
//   if (typeof targetUrl === 'string' && targetUrl) {
//     if (!isUrlSafe(targetUrl)) {
//       console.error('[Proxy] Blocked unsafe URL:', targetUrl);
//       return null;
//     }
//     return targetUrl;
//   }
//   return null;
// }

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'custom-proxy-middleware',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          // 只处理 /api/custom 路径
          if (!req.url?.startsWith('/api/custom')) {
            return next();
          }

          const targetUrl = req.headers['x-target-url'];
          if (!targetUrl || typeof targetUrl !== 'string') {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Missing X-Target-URL header' }));
            return;
          }

          try {
            // 构建完整的目标 URL
            const path = req.url.replace(/^\/api\/custom/, '');
            const fullUrl = targetUrl + path;
            
            console.log('[Custom Proxy] Method:', req.method);
            console.log('[Custom Proxy] Target URL:', fullUrl);

            // 收集请求体
            const chunks: Buffer[] = [];
            req.on('data', (chunk) => chunks.push(chunk));
            req.on('end', async () => {
              const body = Buffer.concat(chunks);
              console.log('[Custom Proxy] Body length:', body.length);

              // 准备 headers
              const headers: Record<string, string> = {};
              Object.keys(req.headers).forEach((key) => {
                if (key !== 'x-target-url' && key !== 'host') {
                  const value = req.headers[key];
                  if (typeof value === 'string') {
                    headers[key] = value;
                  }
                }
              });

              // 发送请求
              const response = await fetch(fullUrl, {
                method: req.method,
                headers,
                body: body.length > 0 ? body : undefined,
              });

              console.log('[Custom Proxy] Response status:', response.status);

              // 转发响应
              res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
              
              if (response.body) {
                const reader = response.body.getReader();
                while (true) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  res.write(value);
                }
              }
              res.end();
            });
          } catch (error) {
            console.error('[Custom Proxy] Error:', error);
            res.writeHead(502, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ 
              error: 'Proxy error', 
              message: error instanceof Error ? error.message : 'Unknown error' 
            }));
          }
        });
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  optimizeDeps: {
    include: ['katex', 'highlight.js'],
  },
  server: {
    port: 3000,
    open: true,
    // 允许所有主机（用于自定义代理）
    allowedHosts: true,
    hmr: {
      overlay: false, // 禁用错误覆盖层，避免 HMR 相关的 404
    },
    proxy: {
      // OpenAI 代理
      '/api/openai': {
        target: DEFAULT_TARGETS.openai,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/openai/, ''),
      },
      // Anthropic 代理
      '/api/anthropic': {
        target: DEFAULT_TARGETS.anthropic,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/anthropic/, ''),
      },
      // Gemini 代理
      '/api/gemini': {
        target: DEFAULT_TARGETS.gemini,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/gemini/, ''),
      },

    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        assetFileNames: (assetInfo) => {
          // 确保字体文件路径正确
          if (assetInfo.name && /\.(woff2?|ttf|otf|eot)$/.test(assetInfo.name)) {
            return 'assets/[name]-[hash][extname]';
          }
          return 'assets/[name]-[hash][extname]';
        },
      },
    },
  },
});
